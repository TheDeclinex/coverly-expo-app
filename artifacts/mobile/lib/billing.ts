import { selectOwnershipPackage } from "./upgrade-model.ts";
import { publicStoreKey, validOfferingId, validPackageId, validProductId } from "./environment-policy.mjs";
import { Platform } from "react-native";
import type { CustomerInfo, CustomerInfoUpdateListener, PurchasesOffering, PurchasesPackage, PurchasesStoreProduct } from "react-native-purchases";

import {
  hasActiveRevenueCatEntitlement,
  resolveRevenueCatPlan,
  type CoverlyBillingPlan,
  type RevenueCatEntitlementConfig,
  type RevenueCatPlanState,
} from "@/lib/billing-entitlements";
import {
  resolveAppEnvironment,
  revenueCatEnvironmentIssue,
} from "@/lib/runtime-config";

export type BillingResult<T> =
  | { ok: true; value: T }
  | { ok: false; cancelled?: boolean; uncertain?: boolean; error: string };

const iosKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
const androidKey = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;

function envValue(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export const revenueCatPlusEntitlementId = envValue(process.env.EXPO_PUBLIC_REVENUECAT_PLUS_ENTITLEMENT_ID);
export const revenueCatFamilyEntitlementId = envValue(process.env.EXPO_PUBLIC_REVENUECAT_FAMILY_ENTITLEMENT_ID);
const billingAppEnvironment = resolveAppEnvironment(process.env.EXPO_PUBLIC_APP_ENV, __DEV__);
const configuredRevenueCatEnvironment = process.env.EXPO_PUBLIC_REVENUECAT_ENV;
const revenueCatConfigurationIssue = revenueCatEnvironmentIssue(
  billingAppEnvironment,
  configuredRevenueCatEnvironment,
);
// A release binary must never become permissive because a public flag was
// omitted. Missing store configuration then blocks purchasing with a clear
// setup error instead of silently unlocking paid features.
export const billingGatesEnabled =
  billingAppEnvironment !== "development"
  || process.env.EXPO_PUBLIC_BILLING_GATES_ENABLED === "true";
const offeringId = process.env.EXPO_PUBLIC_REVENUECAT_OFFERING_ID;
const productId = Platform.OS === "ios" ? process.env.EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID
  : Platform.OS === "android" ? process.env.EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID : undefined;
const packageId = process.env.EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID;
const offeringConfigured = validOfferingId(billingAppEnvironment, offeringId);
export const ownershipPackageMapping = {
  productId: offeringConfigured && validProductId(productId, Platform.OS) ? productId! : null,
  packageId: validPackageId(packageId) ? packageId! : null,
};
const salesConfigured = !!ownershipPackageMapping.productId && !!ownershipPackageMapping.packageId &&
  (billingAppEnvironment === "development" || process.env.EXPO_PUBLIC_BILLING_GATES_ENABLED === "true");

let loadedOffering: PurchasesOffering | null = null;
let purchaseInFlight = false;

export const revenueCatEntitlementConfig: RevenueCatEntitlementConfig = {
  plusEntitlementId: revenueCatPlusEntitlementId,
  familyEntitlementId: revenueCatFamilyEntitlementId,
};

let configuredUserId: string | null = null;
let sdkConfigured = false;
let identityOperation: Promise<void> = Promise.resolve();

function apiKey() {
  const key = Platform.OS === "ios" ? iosKey : androidKey;
  return publicStoreKey(Platform.OS, key) ? key : undefined;
}

function billingDiagnostic(event: string) {
  if (!__DEV__) return;
  console.info(`[billing] ${event}`);
}

async function sdk() {
  if (Platform.OS !== "ios" && Platform.OS !== "android") throw new Error("Purchases are available in the iOS and Android apps.");
  const module = await import("react-native-purchases");
  // Metro and native builds expose the SDK as the default export. The fallback
  // keeps unsupported/test module interop failures inside the normal result path.
  const Purchases = module.default ?? (module as unknown as typeof module.default);
  if (!Purchases?.configure) throw new Error("Native purchases are unavailable in this build.");
  return { Purchases, PURCHASES_ERROR_CODE: module.PURCHASES_ERROR_CODE };
}

function serialiseIdentityOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = identityOperation.then(operation, operation);
  identityOperation = result.then(() => undefined, () => undefined);
  return result;
}

export const billingAvailability = {
  get isConfigured() { return Boolean(apiKey()); },
  get statusLabel() { return apiKey() ? "Available" : "Setup required"; },
};

export async function configureBilling(userId: string): Promise<BillingResult<void>> {
  if (!userId) return { ok: false, error: "Sign in to access purchases." };
  if (revenueCatConfigurationIssue) {
    billingDiagnostic("configure blocked by environment mismatch");
    return { ok: false, error: revenueCatConfigurationIssue };
  }
  const key = apiKey();
  if (!key) {
    billingDiagnostic("configure skipped");
    return { ok: false, error: "RevenueCat is not configured for this platform." };
  }
  return serialiseIdentityOperation(async () => {
    try {
      const { Purchases } = await sdk();
      if (userId !== configuredUserId) loadedOffering = null;
      if (!sdkConfigured) {
        Purchases.configure({ apiKey: key, appUserID: userId });
        sdkConfigured = true;
      } else if (configuredUserId !== userId) {
        await Purchases.logIn(userId);
      }
      configuredUserId = userId;
      billingDiagnostic("configured");
      return { ok: true, value: undefined };
    } catch {
      billingDiagnostic("configure failed");
      return { ok: false, error: "Purchases are unavailable right now. Please try again." };
    }
  });
}

export async function clearBillingUser() {
  return serialiseIdentityOperation(async () => {
    if (!configuredUserId) return;
    try { const { Purchases } = await sdk(); await Purchases.logOut(); } catch { /* unsupported build */ }
    loadedOffering = null;
    configuredUserId = null;
    // Keep sdkConfigured true: RevenueCat must only be configured once per
    // process. A later authenticated user is attached with logIn().
  });
}

function selectedPackage(offering: PurchasesOffering | null) {
  if (!salesConfigured || !offering?.identifier ||
      !validOfferingId(billingAppEnvironment, offering.identifier) ||
      (offeringId && offering.identifier !== offeringId)) return null;
  const pkg = selectOwnershipPackage(offering.availablePackages, ownershipPackageMapping);
  if (!pkg) return null;
  // Only Apple exposes the consumable distinction reliably. Play durability
  // also requires the approved non-consumable mapping in RevenueCat.
  if (Platform.OS === "ios" && pkg.product.productType === "CONSUMABLE") return null;
  // SDK versions can supply both the old and new attribution fields.
  const origins = [pkg.offeringIdentifier, pkg.presentedOfferingContext?.offeringIdentifier,
    pkg.product.presentedOfferingContext?.offeringIdentifier];
  return origins.every(id => id == null || id === offering.identifier) ? pkg : null;
}

export async function loadOffering(expectedUserId: string): Promise<BillingResult<PurchasesOffering | null>> {
  return serialiseIdentityOperation(async () => {
    if (!expectedUserId || expectedUserId !== configuredUserId) return { ok: false, error: "Your purchase account changed." };
    loadedOffering = null;
    const unavailable = { ok: false as const, error: "The Coverly purchase is unavailable. You can still use Free or restore purchases." };
    if (!salesConfigured) return unavailable;
    try {
      const { Purchases } = await sdk();
      const offerings = await Purchases.getOfferings();
      // Only production with no explicit ID can use its current offering.
      const offering = offeringId ? offerings.all[offeringId] : offerings.current;
      if (!offering || !selectedPackage(offering)) return unavailable;
      loadedOffering = offering;
      return { ok: true, value: offering };
    } catch {
      billingDiagnostic("offering load failed");
      return unavailable;
    }
  });
}

export async function loadCustomerInfo(expectedUserId: string): Promise<BillingResult<CustomerInfo>> {
  return serialiseIdentityOperation(async () => {
    if (configuredUserId !== expectedUserId) return { ok: false, error: "Your purchase account changed." };
    try {
      const { Purchases } = await sdk();
      const info = await Purchases.getCustomerInfo();
      billingDiagnostic("customer info loaded");
      return { ok: true, value: info };
    }
    catch {
      billingDiagnostic("customer info failed");
      return { ok: false, error: "Could not refresh purchases. Check your connection and try again." };
    }
  });
}

export async function addCustomerInfoListener(listener: CustomerInfoUpdateListener): Promise<BillingResult<() => void>> {
  try {
    const { Purchases } = await sdk();
    Purchases.addCustomerInfoUpdateListener(listener);
    return { ok: true, value: () => { Purchases.removeCustomerInfoUpdateListener(listener); } };
  } catch {
    billingDiagnostic("customer info listener failed");
    return { ok: false, error: "Purchase updates are temporarily unavailable." };
  }
}

export async function buyPackage(
  pkg: PurchasesPackage,
  expectedUserId: string,
  eligible: () => boolean,
): Promise<BillingResult<CustomerInfo>> {
  if (purchaseInFlight) return { ok: false, error: "A purchase is already processing." };
  purchaseInFlight = true;
  try {
    return await serialiseIdentityOperation(async () => {
      const { Purchases, PURCHASES_ERROR_CODE: codes } = await sdk();
      if (!expectedUserId || configuredUserId !== expectedUserId || !pkg ||
          selectedPackage(loadedOffering) !== pkg || typeof eligible !== "function" || !eligible()) {
        return { ok: false, error: "Your access or store offer changed. Refresh or restore purchases." };
      }
      try {
        const result = await Purchases.purchasePackage(pkg);
        loadedOffering = null;
        return { ok: true, value: result.customerInfo };
      } catch (error) {
        const value = (error ?? {}) as { code?: string; userCancelled?: boolean | null };
        const cancelled = value.userCancelled === true ||
          (!!value.code && value.code === codes?.PURCHASE_CANCELLED_ERROR);
        const definiteFailure = !!value.code && [
          codes?.PURCHASE_NOT_ALLOWED_ERROR, codes?.PURCHASE_INVALID_ERROR,
          codes?.PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR,
        ].some(code => value.code === code);
        const uncertain = !cancelled && !definiteFailure;
        if (uncertain) loadedOffering = null;
        billingDiagnostic(cancelled ? "purchase cancelled" : "purchase not confirmed");
        return {
          ok: false, cancelled, uncertain,
          error: cancelled ? "Purchase cancelled."
            : uncertain ? "Check your store purchase. Retry verification or restore purchases before trying again."
            : "Purchase could not be completed. Check your connection and try again.",
        };
      }
    });
  } finally {
    purchaseInFlight = false;
  }
}

export async function restoreBilling(expectedUserId: string): Promise<BillingResult<CustomerInfo>> {
  return serialiseIdentityOperation(async () => {
    if (configuredUserId !== expectedUserId) return { ok: false, error: "Your purchase account changed. Please sign in again." };
    try { const { Purchases } = await sdk(); return { ok: true, value: await Purchases.restorePurchases() }; }
    catch {
      billingDiagnostic("restore failed");
      return { ok: false, error: "Purchases could not be restored. Check your connection and try again." };
    }
  });
}

export function resolveCustomerPlan(customerInfo: CustomerInfo | null): RevenueCatPlanState {
  return resolveRevenueCatPlan(customerInfo, revenueCatEntitlementConfig);
}

export function hasActiveCustomerEntitlement(customerInfo: CustomerInfo | null) {
  return hasActiveRevenueCatEntitlement(customerInfo, revenueCatEntitlementConfig);
}

export type { CoverlyBillingPlan, CustomerInfo, PurchasesOffering, PurchasesPackage, PurchasesStoreProduct, RevenueCatPlanState };
