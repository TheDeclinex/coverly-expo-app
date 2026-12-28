import type { AccessCapabilities } from "./access-capabilities.ts";
import type { PurchaseRecovery } from "./purchase-recovery.ts";
import { AccessError } from "./access-client.ts";

export type VerificationState =
  | "loading"
  | "verified"
  | "unverified"
  | "reconciling"
  | "unavailable"
  | "auth_required"
  | "revoked";
export type RecoveryResult = {
  ok: boolean;
  cancelled?: boolean;
  pending?: boolean;
  outcome:
    | "cancelled"
    | "failed"
    | "confirmed"
    | "pending"
    | "nothing_found"
    | "owner_restored"
    | "legacy_restored"
    | "account_changed"
    | "auth_required"
    | "busy";
  message: string;
};
export interface EntitlementState {
  access: AccessCapabilities | null;
  verification: VerificationState;
  refreshing: boolean;
  purchasing: boolean;
  pending: "purchase" | "restore" | null;
  interrupted: boolean;
  error: string | null;
}
type StoreResult =
  | { ok: true }
  | { ok: false; cancelled?: boolean; uncertain?: boolean; error: string };
type Dependencies = {
  read: (id: string) => Promise<AccessCapabilities>;
  reconcile: (id: string) => Promise<AccessCapabilities>;
  recovery: PurchaseRecovery;
  isCurrent: () => boolean;
  changed: (access: AccessCapabilities) => void;
  now?: () => number;
};
export function purchaseEligible(
  access: AccessCapabilities | null,
  verification: VerificationState | "pending",
) {
  return !!access && access.accessClass === "free" && access.effectivePlan === "free" &&
    access.ownsCoverly === false && access.overrideType === "none" &&
    ((verification === "verified" && access.ownershipStatus === "none" &&
      access.ownershipVerification === "not_owned") ||
     (verification === "revoked" && access.ownershipStatus === "revoked" &&
      access.ownershipVerification === "revoked"));
}

const blockedPurchase = (): RecoveryResult => ({
  ok: false,
  outcome: "failed",
  message: "We couldn’t confirm that a purchase is needed. Verify your access or restore purchases.",
});
const eligible = (a: AccessCapabilities | null) =>
  !!a &&
  (a.ownsCoverly ||
    a.accessClass === "legacy_plus" ||
    a.accessClass === "legacy_family");
const changedAccount = (): RecoveryResult => ({
  ok: false,
  outcome: "account_changed",
  message:
    "Your account changed. Refresh access in the account you used for the purchase.",
});

// One instance per session identity, including A -> B -> A. No persisted grants.
export class EntitlementController {
  readonly userId: string;
  private deps: Dependencies;
  private listeners = new Set<() => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private automatic: Promise<void> | null = null;
  private lastAutomatic = -Infinity;
  private recoveryChecked = false;
  private fingerprint: string | null = null;
  private state: EntitlementState = {
    access: null,
    verification: "loading",
    refreshing: false,
    purchasing: false,
    pending: null,
    interrupted: false,
    error: null,
  };
  constructor(userId: string, deps: Dependencies) {
    this.userId = userId;
    this.deps = deps;
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private update(patch: Partial<EntitlementState>) {
    if (!this.deps.isCurrent()) return;
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }
  async refresh(reconcile = false): Promise<void> {
    const run = async () => {
      if (!this.deps.isCurrent()) return;
      this.update({
        refreshing: true,
        ...(reconcile ? { verification: "reconciling" as const } : {}),
      });
      try {
        const access = await (reconcile
          ? this.deps.reconcile(this.userId)
          : this.deps.read(this.userId));
        if (!this.deps.isCurrent()) return;
        if (!this.recoveryChecked) {
          const pending = await this.deps.recovery.pending().catch(() => null);
          if (!this.deps.isCurrent()) return;
          if (pending === true) this.update({ pending: "purchase", interrupted: true });
          this.recoveryChecked = pending !== null;
        }
        // A Free response can lag a real store charge. Only verified ownership
        // clears an uncertain purchase, including after a cold start.
        if (access.ownsCoverly && this.state.pending === "purchase") {
          await this.deps.recovery.clear().catch(() => { this.recoveryChecked = false; });
          if (!this.deps.isCurrent()) return;
          this.update({ pending: null, interrupted: false });
        }
        this.update({
          access,
          error: null,
          verification:
            access.ownershipVerification === "unverified" ? "unverified" :
            !this.recoveryChecked && access.accessClass === "free" ? "unavailable" :
            access.ownershipVerification === "revoked" ? "revoked" : "verified",
        });
        this.deps.changed(access);
      } catch (error) {
        const code =
          error instanceof AccessError
            ? error.code
            : "VERIFICATION_UNAVAILABLE";
        const auth = code === "AUTH_REQUIRED" || code === "ACCOUNT_CHANGED";
        this.update({
          verification: auth ? "auth_required" : "unavailable",
          error: code,
          ...(auth ? { access: null } : {}),
        });
      } finally {
        this.update({ refreshing: false });
      }
    };
    // A cheap read started before a transaction cannot overwrite its settlement.
    const task = this.queue.then(run, run);
    this.queue = task;
    await task;
  }
  automaticRefresh(materialChange = false): Promise<void> {
    if (this.automatic) return this.automatic;
    const now = (this.deps.now ?? Date.now)();
    if (!materialChange && now - this.lastAutomatic < 300_000)
      return Promise.resolve();
    this.lastAutomatic = now;
    this.automatic = this.refresh(true).finally(() => {
      this.automatic = null;
    });
    return this.automatic;
  }
  customerInfoChanged(info: {
    entitlements?: { active?: Record<string, unknown> };
  }): void {
    // Ignore request timestamps and ordering. No configured owned entitlement is needed.
    const active = info.entitlements?.active ?? {};
    const next = JSON.stringify(
      Object.keys(active)
        .sort()
        .map((key) => [key, active[key]]),
    );
    const changed = this.fingerprint !== null && next !== this.fingerprint;
    this.fingerprint = next;
    if (changed) void this.automaticRefresh(true);
  }
  private result(kind: "purchase" | "restore"): RecoveryResult {
    if (!this.deps.isCurrent()) return changedAccount();
    const completedPurchase = kind === "purchase" && !this.state.interrupted;
    if (this.state.verification === "auth_required")
      return {
        ok: completedPurchase,
        pending: true,
        outcome: "auth_required",
        message:
          completedPurchase
            ? "Purchase successful. Sign in to the same Coverly account to confirm access. Do not purchase again."
            : "Sign in to the same Coverly account to verify access before buying again.",
      };
    if (
      this.state.verification === "unavailable" ||
      this.state.verification === "unverified" ||
      (this.state.pending === "purchase" && !this.state.access?.ownsCoverly)
    )
      return {
        ok: completedPurchase,
        pending: true,
        outcome: "pending",
        message:
          this.state.interrupted
            ? "A previous purchase still needs verification. Retry or restore purchases. Contact support if this continues."
            : kind === "purchase"
            ? "Purchase successful — confirming access. Retry verification or restore purchases later. Do not purchase again."
            : "Access verification is temporarily unavailable. Retry or restore purchases.",
      };
    if (eligible(this.state.access))
      return {
        ok: true,
        outcome:
          kind === "purchase"
            ? "confirmed"
            : this.state.access?.ownsCoverly
              ? "owner_restored"
              : "legacy_restored",
        message:
          kind === "purchase"
            ? "Purchase successful. Your access is confirmed."
            : this.state.access?.ownsCoverly
              ? "Coverly ownership restored."
              : "Legacy subscription restored.",
      };
    return {
      ok: false,
      outcome: "nothing_found",
      message: "No eligible Coverly purchase was found for this account.",
    };
  }
  private busy(): RecoveryResult {
    return { ok: false, outcome: "busy", message: "A purchase or restore is already processing." };
  }
  async retry(): Promise<RecoveryResult> {
    if (!this.deps.isCurrent()) return changedAccount();
    if (this.state.purchasing) return this.busy();
    this.update({ purchasing: true });
    try {
      const kind = this.state.pending ?? "restore";
      await this.refresh(true);
      const result = this.result(kind);
      if (!result.pending) this.update({ pending: null });
      return result;
    } finally {
      this.update({ purchasing: false });
    }
  }
  // Recheck inside the SDK identity queue, immediately before the native call.
  canPurchase = () =>
    this.deps.isCurrent() && !!this.userId && this.recoveryChecked &&
    !this.state.refreshing && !this.state.pending &&
    purchaseEligible(this.state.access, this.state.verification);

  async transact(
    kind: "purchase" | "restore",
    store: () => Promise<StoreResult>,
  ): Promise<RecoveryResult> {
    if (!this.deps.isCurrent() || !this.userId) return changedAccount();
    if (this.state.purchasing) return this.busy();
    if (kind === "purchase" && this.state.pending) return this.retry();
    if (kind === "purchase" && !this.canPurchase()) return blockedPurchase();
    this.update({ purchasing: true, error: null });
    let armed = false;
    try {
      if (kind === "purchase") {
        // A stale Free screen is never permission to open the store.
        await this.refresh(true);
        if (!this.deps.isCurrent()) return changedAccount();
        if (!this.canPurchase()) return blockedPurchase();
        armed = await this.deps.recovery.arm();
        if (!armed) {
          this.update({ pending: "purchase", interrupted: true });
          return blockedPurchase();
        }
        if (!this.canPurchase()) {
          await this.deps.recovery.clear();
          return this.deps.isCurrent() ? blockedPurchase() : changedAccount();
        }
      }
      const transaction = await store();
      if (!transaction.ok && armed && !transaction.uncertain) {
        await this.deps.recovery.clear();
        armed = false;
      }
      if (!this.deps.isCurrent()) return changedAccount();
      if (!transaction.ok) {
        if (armed) this.update({ pending: "purchase", interrupted: true });
        return {
          ok: false,
          pending: armed,
          cancelled: transaction.cancelled,
          outcome: armed ? "pending" : transaction.cancelled ? "cancelled" : "failed",
          message: transaction.error,
        };
      }
      // An explicit Restore can recover a pending purchase. It must not erase
      // the purchase fence when RevenueCat still reports Free.
      if (!this.state.pending) this.update({ pending: kind });
      await this.refresh(true);
      const result = this.result(kind);
      if (!result.pending) this.update({ pending: null });
      return result;
    } catch {
      if (!this.deps.isCurrent()) return changedAccount();
      if (armed) {
        this.update({ pending: "purchase", interrupted: true });
        return { ok: false, pending: true, outcome: "pending",
          message: "We couldn’t confirm the store result. Retry verification or restore purchases." };
      }
      return blockedPurchase();
    } finally {
      this.update({ purchasing: false });
    }
  }
}
