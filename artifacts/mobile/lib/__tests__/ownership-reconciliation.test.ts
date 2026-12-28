import assert from "node:assert/strict";
import test from "node:test";
import {
  parseAccessCapabilities,
  accessPlanLabel,
} from "../access-capabilities.ts";
import { createAccessClient, AccessError } from "../access-client.ts";
import { purchaseRecovery, type PurchaseRecovery } from "../purchase-recovery.ts";
import { EntitlementController } from "../entitlement-controller.ts";
import { normaliseUsageAllowance } from "../usage-allowances-model.ts";
import { normalizeLimitError } from "../limit-errors.ts";

function wire(kind = "free") {
  const owner = kind === "owner",
    legacy = kind.startsWith("legacy_");
  const plan = owner
    ? "coverly_owned"
    : kind === "legacy_family"
      ? "coverly_family"
      : kind === "legacy_plus" || kind === "tester" || kind === "override"
        ? "coverly_plus"
        : kind === "admin"
          ? "admin"
          : "free";
  return {
    contract_version: 1,
    effective_plan: plan,
    access_class: kind === "revoked" ? "free" : kind,
    ownership_status: owner ? "owned" : kind === "revoked" ? "revoked" : "none",
    can_manage_inventory: true,
    can_access_evidence: true,
    ai_requires_metering: owner || kind === "free" || kind === "revoked",
    owns_coverly: owner,
    ownership_verification: owner
      ? "verified"
      : kind === "revoked"
        ? "revoked"
        : "not_owned",
    property_limit: owner
      ? 5
      : ["legacy_family", "tester", "admin"].includes(kind)
        ? null
        : 1,
    property_count: 0,
    can_create_property: true,
    can_export_claim_pack:
      owner || legacy || ["tester", "admin", "override"].includes(kind),
    ai_policy_class: owner ? "owned" : kind === "revoked" ? "free" : kind,
    override_type:
      kind === "override"
        ? "support"
        : ["tester", "admin"].includes(kind)
          ? kind
          : "none",
  };
}
const caps = (kind = "free") => parseAccessCapabilities(wire(kind));
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};
function memory() {
  const entries = new Map<string, string>();
  return {
    entries,
    getItem: async (key: string) => entries.get(key) ?? null,
    setItem: async (key: string, value: string) => { entries.set(key, value); },
    removeItem: async (key: string) => { entries.delete(key); },
  };
}
function setup(kind = "free", recovery: PurchaseRecovery = purchaseRecovery(memory(), "qa", "A")) {
  let current = true,
    next = caps(kind),
    failure: Error | null = null,
    now = 0;
  let calls = 0,
    changes = 0;
  const controller = new EntitlementController("A", {
    recovery,
    isCurrent: () => current,
    now: () => now,
    changed: () => {
      changes++;
    },
    read: async () => {
      if (failure) throw failure;
      return next;
    },
    reconcile: async () => {
      calls++;
      if (failure) throw failure;
      return next;
    },
  });
  return {
    controller,
    get calls() {
      return calls;
    },
    get changes() {
      return changes;
    },
    unverified: () => {
      next = parseAccessCapabilities({ ...wire(), ownership_status: "owned", ownership_verification: "unverified" });
    },
    set: (kind: string) => {
      next = caps(kind);
      failure = null;
    },
    fail: (
      code: ConstructorParameters<
        typeof AccessError
      >[0] = "VERIFICATION_UNAVAILABLE",
    ) => {
      failure = new AccessError(code);
    },
    leave: () => {
      current = false;
    },
    advance: () => {
      now += 300_001;
    },
  };
}

for (const kind of [
  "free",
  "owner",
  "legacy_plus",
  "legacy_family",
  "tester",
  "admin",
  "override",
  "revoked",
]) {
  test(`canonical ${kind} loads without RevenueCat/profile data`, async () => {
    const h = setup(kind);
    await h.controller.refresh();
    assert.deepEqual(h.controller.getSnapshot().access, caps(kind));
    assert.equal(
      h.controller.getSnapshot().verification,
      kind === "revoked" ? "revoked" : "verified",
    );
  });
}
test("owner capabilities are explicit and Free cannot export", () => {
  assert.equal(caps("owner").ownsCoverly, true);
  assert.equal(caps("owner").propertyLimit, 5);
  assert.equal(caps("owner").canExportClaimPack, true);
  assert.equal(caps().canExportClaimPack, false);
  assert.equal(accessPlanLabel("coverly_owned"), "Owner");
});
for (const invalid of [
  null,
  [],
  {},
  { ...wire(), contract_version: 2 },
  { ...wire(), property_limit: -1 },
  { ...wire(), can_export_claim_pack: "true" },
  { ...wire(), owns_coverly: true },
  { ...wire("owner"), ownership_verification: "revoked" },
]) {
  test(`malformed capability payload rejected ${JSON.stringify(invalid)}`, () =>
    assert.throws(() => parseAccessCapabilities(invalid)));
}
test("purchase success reconciles immediately to canonical owner", async () => {
  const h = setup();
  await h.controller.refresh();
  let storeCalls = 0;
  const result = await h.controller.transact("purchase", async () => {
    assert.equal(h.calls, 1); // Fresh Free verification before checkout.
    storeCalls++;
    h.set("owner");
    return { ok: true };
  });
  assert.equal(result.outcome, "confirmed");
  assert.equal(h.calls, 2);
  assert.equal(storeCalls, 1);
  assert.equal(h.controller.getSnapshot().access?.ownsCoverly, true);
});
for (const cancelled of [true, false])
  test(`store ${cancelled ? "cancellation" : "failure"} does not trigger post-store reconciliation`, async () => {
    const h = setup();
    await h.controller.refresh();
    const result = await h.controller.transact("purchase", async () => ({
      ok: false,
      cancelled,
      error: "store",
    }));
    assert.equal(result.outcome, cancelled ? "cancelled" : "failed");
    assert.equal(h.calls, 1); // Only the preflight.
    assert.equal(h.controller.getSnapshot().pending, null);
  });
test("successful purchase with failed sync is pending, and another Buy retries without a transaction", async () => {
  const h = setup();
  await h.controller.refresh();
  let buys = 0;
  const buy = async () => {
    buys++;
    h.fail();
    return { ok: true as const };
  };
  const first = await h.controller.transact("purchase", buy);
  assert.equal(first.ok, true);
  assert.equal(first.pending, true);
  assert.equal(first.outcome, "pending");
  h.set("owner");
  const second = await h.controller.transact("purchase", buy);
  assert.equal(second.outcome, "confirmed");
  assert.equal(buys, 1);
  assert.equal(h.calls, 3); // Preflight, confirmation, retry.
});
test("successful store purchase with canonical Free remains pending, not failed", async () => {
  const h = setup();
  await h.controller.refresh();
  const result = await h.controller.transact("purchase", async () => ({
    ok: true,
  }));
  assert.equal(result.pending, true);
  assert.equal(result.ok, true);
  assert.equal(h.controller.getSnapshot().access?.canExportClaimPack, false);
});
for (const [kind, outcome] of [
  ["owner", "owner_restored"],
  ["legacy_plus", "legacy_restored"],
  ["legacy_family", "legacy_restored"],
  ["free", "nothing_found"],
]) {
  test(`restore ${kind} uses server access without activeSubscriptions`, async () => {
    const h = setup(kind);
    const result = await h.controller.transact("restore", async () => ({
      ok: true,
    }));
    assert.equal(result.outcome, outcome);
    assert.equal(h.calls, 1);
  });
}
test("restore verification unavailable is distinct from nothing found", async () => {
  const h = setup();
  h.fail();
  const result = await h.controller.transact("restore", async () => ({
    ok: true,
  }));
  assert.equal(result.outcome, "pending");
  assert.equal(result.pending, true);
  h.set("owner");
  assert.equal((await h.controller.retry()).outcome, "owner_restored");
});
test("store success followed by authentication loss never becomes purchase failure", async () => {
  const h = setup();
  await h.controller.refresh();
  const result = await h.controller.transact("purchase", async () => {
    h.fail("AUTH_REQUIRED");
    return { ok: true };
  });
  assert.equal(result.ok, true);
  assert.equal(result.outcome, "auth_required");
  assert.equal(result.pending, true);
});
test("parallel purchases suppressed", async () => {
  const h = setup(), gate = deferred<{ ok: true }>(), entered = deferred<void>();
  await h.controller.refresh();
  const first = h.controller.transact("purchase", () => { entered.resolve(); return gate.promise; });
  await entered.promise;
  let called = false;
  assert.equal(
    (
      await h.controller.transact("purchase", async () => {
        called = true;
        return { ok: true };
      })
    ).outcome,
    "busy",
  );
  gate.resolve({ ok: true });
  await first;
  assert.equal(called, false);
});
test("A -> B -> A ignores delayed first A response and old listeners", async () => {
  const gate = deferred<ReturnType<typeof caps>>();
  let active: EntitlementController;
  let changes = 0;
  const a: EntitlementController = new EntitlementController("A", {
    recovery: purchaseRecovery(memory(), "qa", "A"),
    read: () => gate.promise,
    reconcile: () => gate.promise,
    isCurrent: () => active === a,
    changed: () => {
      changes++;
    },
  });
  active = a;
  const pending = a.refresh(true);
  await Promise.resolve();
  const b = setup();
  active = b.controller;
  const a2 = setup();
  active = a2.controller;
  gate.resolve(caps("owner"));
  await pending;
  a.customerInfoChanged({ entitlements: { active: {} } });
  a.customerInfoChanged({ entitlements: { active: { owned: {} } } });
  await Promise.resolve();
  assert.equal(changes, 0);
  assert.equal(a2.controller.getSnapshot().access, null);
  assert.equal(b.controller.getSnapshot().access, null);
});
test("logout during store purchase ignores old result and never reconciles", async () => {
  const h = setup(), gate = deferred<{ ok: true }>(), entered = deferred<void>();
  await h.controller.refresh();
  const pending = h.controller.transact("purchase", () => { entered.resolve(); return gate.promise; });
  await entered.promise;
  assert.equal(h.calls, 1);
  h.leave();
  gate.resolve({ ok: true });
  assert.equal((await pending).outcome, "account_changed");
  assert.equal(h.calls, 1); // No reconciliation after logout.
});
test("revocation replaces verified ownership and stale SDK paid data cannot resurrect it", async () => {
  const h = setup("owner");
  await h.controller.refresh();
  h.set("revoked");
  await h.controller.refresh();
  h.controller.customerInfoChanged({
    entitlements: { active: { "Coverly Plus": {} } },
  });
  assert.equal(h.controller.getSnapshot().access?.ownsCoverly, false);
  assert.equal(h.controller.getSnapshot().access?.canExportClaimPack, false);
});
test("temporary offline preserves only previously verified same-account access", async () => {
  const h = setup("owner");
  await h.controller.refresh();
  h.fail();
  await h.controller.refresh();
  assert.equal(h.controller.getSnapshot().verification, "unavailable");
  assert.equal(h.controller.getSnapshot().access?.ownsCoverly, true);
  assert.equal(setup().controller.getSnapshot().access, null);
});
test("automatic sync deduplicates and observes five-minute cooldown; explicit retry bypasses", async () => {
  const h = setup();
  await Promise.all([
    h.controller.automaticRefresh(),
    h.controller.automaticRefresh(),
  ]);
  await h.controller.automaticRefresh();
  assert.equal(h.calls, 1);
  await h.controller.retry();
  assert.equal(h.calls, 2);
  h.advance();
  await h.controller.automaticRefresh();
  assert.equal(h.calls, 3);
});
test("material CustomerInfo change triggers reconciliation but repeated payload does not", async () => {
  const h = setup();
  h.controller.customerInfoChanged({ entitlements: { active: {} } });
  const info = {
    entitlements: { active: { Coverly: { expirationDate: null } } },
  };
  h.controller.customerInfoChanged(info);
  await h.controller.automaticRefresh();
  h.controller.customerInfoChanged(info);
  assert.equal(h.calls, 1);
  assert.equal(h.controller.getSnapshot().access?.ownsCoverly, false);
});
test("client binds token and parses canonical reconciliation without caller claims", async () => {
  const seen: string[] = [];
  const client = createAccessClient({
    session: async () => ({ userId: "A", token: "token-A" }),
    read: async (token) => {
      seen.push(token);
      return { data: wire(), error: null };
    },
    reconcile: async (token) => {
      seen.push(token);
      return { data: { ok: true, access: wire("owner") }, error: null };
    },
  });
  assert.equal((await client.read("A")).effectivePlan, "free");
  assert.equal((await client.reconcile("A")).ownsCoverly, true);
  assert.deepEqual(seen, ["token-A", "token-A"]);
  await assert.rejects(client.reconcile("B"), /ACCOUNT_CHANGED/);
  assert.equal(seen.length, 2);
});
for (const mode of [
  "no_session",
  "401",
  "503",
  "malformed",
  "network",
  "account_change",
])
  test(`client handles ${mode}`, async () => {
    let count = 0;
    const client = createAccessClient({
      session: async () =>
        mode === "no_session"
          ? null
          : {
              userId: mode === "account_change" && count++ > 0 ? "B" : "A",
              token: "A",
            },
      read: async () => ({ data: wire(), error: null }),
      reconcile: async () => {
        if (mode === "network") throw new Error("offline");
        return {
          data:
            mode === "malformed"
              ? { ok: true, access: {} }
              : { ok: true, access: wire("owner") },
          error: mode === "401" || mode === "503" ? {} : null,
          status: Number(mode),
        };
      },
    });
    await assert.rejects(
      client.reconcile("A"),
      (error: unknown) => error instanceof AccessError,
    );
  });
test("bounded owner allowance and exhaustion never produce Plus upsell", () => {
  const row = {
    feature: "ai_scan",
    policy_class: "owned",
    is_limited: true,
    limit_units: 20,
    used_units: 20,
    reserved_units: 0,
    remaining_units: 0,
    reset_at: "2026-10-01",
    blocked: true,
  };
  const allowance = normaliseUsageAllowance(row);
  assert.equal(allowance?.remainingUnits, 0);
  assert.equal(allowance?.isBypassed, false);
  assert.equal(allowance?.resetAt, row.reset_at);
  assert.equal(
    normalizeLimitError({ errorCode: "OWNER_FAIR_USE_EXHAUSTED", status: 402 })?.primaryAction,
    "dismiss",
  );
  assert.equal(
    normaliseUsageAllowance({ ...row, policy_class: "free" })?.isLimited,
    true,
  );
});

test("one-time purchase cannot be confirmed by a stale legacy entitlement", async () => {
  const h = setup(); let purchases = 0;
  await h.controller.refresh();
  const store = async () => { purchases++; h.set("legacy_plus"); return { ok: true as const }; };
  const first = await h.controller.transact("purchase", store);
  assert.equal(first.ok, true); assert.equal(first.pending, true);
  const retry = await h.controller.transact("purchase", store);
  assert.equal(retry.pending, true); assert.equal(purchases, 1);
  h.set("owner");
  assert.equal((await h.controller.retry()).outcome, "confirmed");
  assert.equal(purchases, 1);
});

test("contradictory ownership status and verification are invalid", () => {
  for (const row of [
    { ...wire(), ownership_verification: "verified" },
    { ...wire(), ownership_status: "owned" },
    { ...wire("owner"), owns_coverly: false },
    { ...wire("revoked"), ownership_verification: "not_owned" },
  ]) assert.throws(() => parseAccessCapabilities(row));
});

test("unverified ownership stays distinct through read, retry, direct Buy and Restore", async () => {
  const h = setup();
  h.unverified();
  await h.controller.refresh();
  assert.equal(h.controller.getSnapshot().verification, "unverified");
  let buys = 0;
  const blocked = await h.controller.transact("purchase", async () => { buys++; return { ok: true }; });
  assert.equal(blocked.ok, false);
  assert.equal(buys, 0);
  assert.equal((await h.controller.retry()).pending, true);
  assert.equal((await h.controller.transact("restore", async () => ({ ok: true }))).pending, true);
  h.set("owner");
  assert.equal((await h.controller.retry()).outcome, "owner_restored");
  assert.equal(h.controller.getSnapshot().pending, null);
});

test("purchase execution independently rejects loading, offline, owner, legacy and overrides", async () => {
  let buys = 0;
  const store = async () => { buys++; return { ok: true as const }; };
  for (const kind of ["loading", "offline", "owner", "legacy_plus", "legacy_family", "admin", "tester", "override"]) {
    const h = setup(kind === "offline" || kind === "loading" ? "free" : kind);
    if (kind !== "loading") await h.controller.refresh();
    if (kind === "offline") { h.fail(); await h.controller.refresh(true); }
    assert.equal((await h.controller.transact("purchase", store)).ok, false, kind);
  }
  assert.equal(buys, 0);
});

test("a stale Free UI cannot buy if preflight fails or discovers existing access", async () => {
  let buys = 0;
  for (const state of ["owner", "legacy_family", "admin", "unverified", "unavailable"]) {
    const h = setup();
    await h.controller.refresh();
    if (state === "unavailable") h.fail();
    else if (state === "unverified") h.unverified();
    else h.set(state);
    const result = await h.controller.transact("purchase", async () => { buys++; return { ok: true }; });
    assert.equal(result.ok, false);
    assert.equal(h.calls, 1);
  }
  assert.equal(buys, 0);
});

test("switching accounts during preflight aborts before the store or durable marker", async () => {
  const gate = deferred<ReturnType<typeof caps>>(), entered = deferred<void>();
  const storage = memory();
  let current = true, buys = 0;
  const controller = new EntitlementController("A", {
    read: async () => caps(), reconcile: async () => { entered.resolve(); return gate.promise; },
    isCurrent: () => current, changed: () => {}, recovery: purchaseRecovery(storage, "qa", "A"),
  });
  await controller.refresh();
  const first = controller.transact("purchase", async () => { buys++; return { ok: true }; });
  await entered.promise;
  assert.equal((await controller.retry()).outcome, "busy");
  assert.equal((await controller.transact("purchase", async () => { buys++; return { ok: true }; })).outcome, "busy");
  current = false;
  gate.resolve(caps());
  assert.equal((await first).outcome, "account_changed");
  assert.equal(buys, 0);
  assert.equal(storage.entries.size, 0);
});

test("pending store success survives restart and is scoped by backend and account", async () => {
  const storage = memory();
  const scope = () => purchaseRecovery(storage, "qa", "A");
  const first = setup("free", scope());
  await first.controller.refresh();
  let buys = 0, restores = 0;
  const buy = async () => {
    assert.equal(await scope().pending(), true);
    buys++;
    first.fail();
    return { ok: true as const };
  };
  assert.equal((await first.controller.transact("purchase", buy)).pending, true);
  first.leave();
  assert.deepEqual([...storage.entries.values()], ["1"]);
  for (const [backend, id] of [["qa","B"], ["prod","A"]]) {
    assert.equal(await purchaseRecovery(storage, backend, id).pending(), false);
  }
  const restarted = setup("free", scope());
  await restarted.controller.refresh();
  assert.equal(restarted.controller.getSnapshot().interrupted, true);
  assert.equal(restarted.controller.getSnapshot().access?.ownsCoverly, false);
  assert.equal((await restarted.controller.transact("purchase", buy)).pending, true);
  const restore = async () => { restores++; return { ok: true as const }; };
  assert.equal((await restarted.controller.transact("restore", restore)).pending, true);
  assert.equal(await scope().pending(), true);
  restarted.set("owner");
  assert.equal((await restarted.controller.transact("restore", restore)).outcome, "owner_restored");
  assert.equal(await scope().pending(), false);
  assert.equal(restarted.controller.getSnapshot().pending, null);
  assert.equal(restores, 2);
  assert.equal(buys, 1);
});

test("receipt uncertainty fences repeat purchase, cancellation and definite failures release it", async () => {
  for (const uncertain of [true, false]) {
    const recovery = purchaseRecovery(memory(), "qa", "A");
    const h = setup("free", recovery);
    await h.controller.refresh();
    let calls = 0;
    const store = async () => { calls++; return { ok: false as const, uncertain, error: "fixture" }; };
    await h.controller.transact("purchase", store);
    assert.equal(await recovery.pending(), uncertain);
    await h.controller.transact("purchase", store);
    assert.equal(calls, uncertain ? 1 : 2);
  }
});

test("local recovery failure blocks checkout without withholding canonical owner access", async () => {
  const unavailable = async () => { throw new Error("storage offline"); };
  for (const fault of ["getItem", "setItem"]) {
    const storage = { ...memory(), [fault]: unavailable };
    const h = setup("free", purchaseRecovery(storage, "qa", "A"));
    await h.controller.refresh();
    let calls = 0;
    const result = await h.controller.transact("purchase", async () => { calls++; return { ok: true }; });
    assert.equal(result.ok, false);
    assert.equal(calls, 0);
    h.set("owner");
    await h.controller.refresh();
    assert.equal(h.controller.getSnapshot().access?.ownsCoverly, true);
  }
});

test("concurrent same-account controllers cannot both arm the native store", async () => {
  const storage = memory();
  const a = setup("free", purchaseRecovery(storage, "qa", "A"));
  const b = setup("free", purchaseRecovery(storage, "qa", "A"));
  await Promise.all([a.controller.refresh(), b.controller.refresh()]);
  let calls = 0;
  const buy = async () => { calls++; return { ok: true as const }; };
  await Promise.all([a.controller.transact("purchase", buy), b.controller.transact("purchase", buy)]);
  assert.equal(calls, 1);
  assert.equal(a.controller.canPurchase(), false);
  assert.equal(b.controller.canPurchase(), false);
});

test("verification after an interrupted checkout cannot claim a charge or start another one", async () => {
  const marker = purchaseRecovery(memory(), "qa", "A");
  await marker.arm();
  const h = setup("free", marker);
  await h.controller.refresh();
  const result = await h.controller.retry();
  assert.equal(result.ok, false);
  assert.equal(result.pending, true);
  assert.doesNotMatch(result.message, /purchase successful/i);
  h.fail("AUTH_REQUIRED");
  const auth = await h.controller.retry();
  assert.equal(auth.outcome, "auth_required");
  assert.equal(auth.ok, false);
  assert.doesNotMatch(auth.message, /purchase successful/i);
  assert.equal(await marker.pending(), true);
  h.set("owner");
  assert.equal((await h.controller.retry()).outcome, "confirmed");
  assert.equal(await marker.pending(), false);
});

test("account switch during post-store verification preserves only the original purchase marker", async () => {
  const storage = memory();
  const marker = purchaseRecovery(storage, "qa", "A");
  const entered = deferred<void>(), gate = deferred<ReturnType<typeof caps>>();
  let current = true, calls = 0;
  const first = new EntitlementController("A", {
    read: async () => caps(),
    reconcile: async () => {
      if (++calls === 1) return caps();
      entered.resolve();
      return gate.promise;
    },
    isCurrent: () => current, changed: () => {}, recovery: marker,
  });
  await first.refresh();
  const purchase = first.transact("purchase", async () => ({ ok: true }));
  await entered.promise;
  current = false;
  gate.resolve(caps("owner"));
  assert.equal((await purchase).outcome, "account_changed");
  assert.equal(first.getSnapshot().access?.ownsCoverly, false);
  assert.equal(first.canPurchase(), false);
  assert.equal(await marker.pending(), true);
  assert.equal(await purchaseRecovery(storage, "qa", "B").pending(), false);
  const returning = setup("free", marker);
  await returning.controller.refresh();
  assert.equal(returning.controller.canPurchase(), false);
  returning.set("owner");
  assert.equal((await returning.controller.retry()).outcome, "confirmed");
});
