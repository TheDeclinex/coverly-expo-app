import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { URL } from "node:url";
import ts from "typescript";
import * as model from "../upgrade-model.ts";
import * as policy from "../environment-policy.mjs";
import * as entitlementModel from "../billing-entitlements.ts";

type Billing = typeof import("../billing");
function harness(overrides: Record<string, string | undefined> = {}, platform = "ios") {
  const env = {
    EXPO_PUBLIC_APP_ENV: "preview",
    EXPO_PUBLIC_REVENUECAT_ENV: "sandbox",
    EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: "appl_fixture",
    EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY: "goog_fixture",
    EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: "fixture.ios",
    EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "fixture_android",
    EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID: "$rc_lifetime",
    EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "owned_qa",
    EXPO_PUBLIC_BILLING_GATES_ENABLED: "true",
    ...overrides,
  };
  const pkg = {
    identifier: "$rc_lifetime", packageType: "LIFETIME", offeringIdentifier: "owned_qa",
    product: { identifier: platform === "ios" ? "fixture.ios" : "fixture_android",
      price: 41.35, priceString: "41,35 €", subscriptionPeriod: null,
      productCategory: "NON_SUBSCRIPTION", productType: "NON_CONSUMABLE" },
  };
  const offering = { identifier: "owned_qa", availablePackages: [pkg] };
  const catalog = { all: { owned_qa: offering }, current: { ...offering, identifier: "unrelated" } };
  const product = pkg as unknown as Parameters<Billing["buyPackage"]>[0];
  const events: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let identity = "";
  const sdk = {
    __esModule: true,
    PURCHASES_ERROR_CODE: { PURCHASE_CANCELLED_ERROR: "1", PURCHASE_NOT_ALLOWED_ERROR: "3" },
    default: {
      getOfferings: async () => catalog,
      configure: ({ appUserID }: { appUserID: string }) => {
        identity = appUserID;
        events.push(`configure:${identity}`);
      },
      logIn: async (id: string) => {
        identity = id;
        events.push(`login:${id}`);
      },
      logOut: async () => {
        events.push(`logout:${identity}`);
        identity = "";
      },
      purchasePackage: async () => {
        events.push(`purchase:${identity}`);
        await gate;
        events.push(`purchased:${identity}`);
        return { customerInfo: { originalAppUserId: identity } };
      },
      restorePurchases: async () => {
        events.push(`restore:${identity}`);
        return { originalAppUserId: identity, activeSubscriptions: [] };
      },
      getCustomerInfo: async () => ({ originalAppUserId: identity }),
    },
  };
  const module = { exports: {} };
  const source = ts.transpileModule(
    readFileSync(new URL("../billing.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    },
  ).outputText;
  vm.runInNewContext(source, {
    exports: module.exports,
    module,
    __DEV__: false,
    console: { info() {} },
    process: { env },
    require(id: string) {
      if (id === "expo-constants") return {};
      if (id === "react-native") return { Platform: { OS: platform } };
      if (id === "react-native-purchases") return sdk;
      if (id === "@/lib/billing-entitlements") return entitlementModel;
      if (id === "@/lib/runtime-config" || id === "./environment-policy.mjs") return policy;
      if (id === "./upgrade-model.ts") return model;
      throw new Error(`Unexpected dependency ${id}`);
    },
  });
  return { billing: module.exports as Billing, events, release, catalog, product, pkg, sdk };
}
test("real billing adapter serializes purchase with logout/login and rejects wrong identity", async () => {
  const h = harness();
  await h.billing.configureBilling("A");
  assert.equal((await h.billing.loadOffering("A")).ok, true);
  const purchase = h.billing.buyPackage(h.product, "A", () => true);
  const logout = h.billing.clearBillingUser();
  const login = h.billing.configureBilling("B");
  h.release();
  await Promise.all([purchase, logout, login]);
  assert.deepEqual(h.events, [
    "configure:A",
    "purchase:A",
    "purchased:A",
    "logout:A",
    "login:B",
  ]);
  assert.equal((await h.billing.restoreBilling("A")).ok, false);
  assert.equal((await h.billing.loadCustomerInfo("A")).ok, false);
  assert.equal((await h.billing.restoreBilling("B")).ok, true);
  assert.equal(h.events.at(-1), "restore:B");
});
test("durable SDK restore works without configured owned entitlement or active subscriptions", async () => {
  const h = harness();
  await h.billing.configureBilling("A");
  const result = await h.billing.restoreBilling("A");
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.activeSubscriptions.length, 0);
});

for (const platform of ["ios", "android"]) {
  test(platform + " accepts the approved QA Lifetime package and rechecks its origin at checkout", async () => {
    const h = harness({ EXPO_PUBLIC_APP_ENV: "qa",
      EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: "coverly_ios_owned",
      EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "coverly_owned" }, platform);
    h.pkg.product.identifier = platform === "ios" ? "coverly_ios_owned" : "coverly_owned";
    await h.billing.configureBilling("A");
    assert.equal((await h.billing.loadOffering("A")).ok, true);
    h.release();
    h.catalog.all.owned_qa.identifier = h.pkg.offeringIdentifier = "owned_v1";
    assert.equal((await h.billing.buyPackage(h.product, "A", () => true)).ok, false);
    assert.ok(!h.events.includes("purchase:A"));
    h.catalog.all.owned_qa.identifier = h.pkg.offeringIdentifier = "owned_qa";
    assert.equal((await h.billing.loadOffering("A")).ok, true);
    assert.equal((await h.billing.buyPackage(h.product, "A", () => true)).ok, true);
  });
  test(platform + " requires its own explicit product, offering and package while restore stays usable", async () => {
    const key = "EXPO_PUBLIC_REVENUECAT_OWNED_" + platform.toUpperCase() + "_PRODUCT_ID";
    for (const overrides of [
      { [key]: "" }, { [key]: "fixture.ios,fixture_android" },
      { [key]: platform === "ios" ? "fixture_android" : "fixture.ios" },
      { EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID: "" },
      { EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "" },
      { EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "wrong" },
      { EXPO_PUBLIC_BILLING_GATES_ENABLED: "false" },
    ]) {
      const h = harness(overrides, platform);
      await h.billing.configureBilling("A");
      h.release();
      assert.equal((await h.billing.loadOffering("A")).ok, false);
      assert.equal((await h.billing.buyPackage(h.product, "A", () => true)).ok, false);
      assert.equal((await h.billing.restoreBilling("A")).ok, true);
      assert.ok(!h.events.includes("purchase:A"));
    }
  });
  test(platform + " permits only the selected object under the current account and a live eligibility check", async () => {
    const h = harness({}, platform);
    await h.billing.configureBilling("A");
    assert.equal((await h.billing.loadOffering("A")).ok, true);
    h.release();
    assert.equal((await h.billing.buyPackage({ ...h.product }, "A", () => true)).ok, false);
    let current = true;
    const pending = h.billing.buyPackage(h.product, "A", () => current);
    current = false;
    assert.equal((await pending).ok, false);
    assert.equal((await h.billing.buyPackage(h.product, "B", () => true)).ok, false);
    const purchase = h.billing.buyPackage(h.product, "A", () => true);
    const duplicate = h.billing.buyPackage(h.product, "A", () => true);
    assert.equal((await duplicate).ok, false);
    assert.equal((await purchase).ok, true);
    assert.equal((await h.billing.buyPackage(h.product, "A", () => true)).ok, false);
    assert.equal(h.events.filter(e => e === "purchase:A").length, 1);
  });
}

test("preview rejects even a matching alternative catalog and never falls back to current", async () => {
  for (const id of [undefined, "", " ", "owned_v1", "Default", "claim_pack", "owned_QA", "owned_qa ", "other", "owned_qa"]) {
    const h = harness({ EXPO_PUBLIC_REVENUECAT_OFFERING_ID: id });
    h.catalog.current.identifier = h.pkg.offeringIdentifier = id || "Default";
    // The requested QA entry is absent. Every alternative would otherwise match.
    h.sdk.default.getOfferings = async () => ({
      all: (id && id !== "owned_qa" ? { [id]: h.catalog.current } : {}) as typeof h.catalog.all,
      current: h.catalog.current,
    });
    await h.billing.configureBilling("A");
    h.release();
    assert.equal((await h.billing.loadOffering("A")).ok, false);
    assert.equal((await h.billing.buyPackage(h.product, "A", () => true)).ok, false);
    assert.equal((await h.billing.restoreBilling("A")).ok, true);
    assert.ok(!h.events.includes("purchase:A"));
  }
});

test("production refuses QA even when returned as current, preserving legacy current lookup", async () => {
  for (const id of [undefined, "", "owned_qa"]) {
    const h = harness({ EXPO_PUBLIC_APP_ENV: "production", EXPO_PUBLIC_REVENUECAT_ENV: "production",
      EXPO_PUBLIC_REVENUECAT_OFFERING_ID: id });
    h.catalog.current.identifier = "owned_qa";
    await h.billing.configureBilling("A");
    h.release();
    assert.equal((await h.billing.loadOffering("A")).ok, false);
    assert.equal((await h.billing.buyPackage(h.product, "A", () => true)).ok, false);
    assert.equal((await h.billing.restoreBilling("A")).ok, true);
    h.catalog.current.identifier = h.pkg.offeringIdentifier = "Default";
    assert.equal((await h.billing.loadOffering("A")).ok, !id);
  }
});

test("offering ID, SDK attribution, Lifetime shape and package uniqueness must all agree", async () => {
  for (const mutate of [
    (h: ReturnType<typeof harness>) => { h.catalog.all.owned_qa.identifier = "other"; },
    (h: ReturnType<typeof harness>) => { h.pkg.offeringIdentifier = "other"; },
    (h: ReturnType<typeof harness>) => { h.pkg.product.productType = "CONSUMABLE"; },
    (h: ReturnType<typeof harness>) => { h.pkg.packageType = "MONTHLY"; },
    (h: ReturnType<typeof harness>) => { h.catalog.all.owned_qa.availablePackages.push(h.pkg); },
  ]) {
    const h = harness();
    mutate(h);
    await h.billing.configureBilling("A");
    assert.equal((await h.billing.loadOffering("A")).ok, false);
  }
});

test("wrong SDK key and mixed environment cannot initialise RevenueCat", async () => {
  for (const overrides of [
    { EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: "goog_fixture" },
    { EXPO_PUBLIC_REVENUECAT_ENV: "production" },
  ]) {
    const h = harness(overrides);
    assert.equal((await h.billing.configureBilling("A")).ok, false);
    assert.equal(h.events.length, 0);
  }
});

test("store cancellation, rejected payment and uncertain receipt errors are distinct and redacted", async () => {
  for (const code of ["1", "3", "6", "10", "20", undefined]) {
    const h = harness();
    h.sdk.default.purchasePackage = async () => { throw { code, message: "sensitive fixture" }; };
    await h.billing.configureBilling("A");
    await h.billing.loadOffering("A");
    const result = await h.billing.buyPackage(h.product, "A", () => true);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.cancelled, code === "1");
      assert.equal(result.uncertain, code !== "1" && code !== "3");
      assert.doesNotMatch(result.error, /sensitive/);
    }
  }
});

test("platform-invalid IDs stay unavailable even if the SDK returns the same ID", async () => {
  for (const [platform, id] of [["ios", "a".repeat(101)], ["android", "Fixture-Play"], ["android", "android.test.purchased"]]) {
    const key = "EXPO_PUBLIC_REVENUECAT_OWNED_" + platform.toUpperCase() + "_PRODUCT_ID";
    const h = harness({ [key]: id }, platform);
    h.pkg.product.identifier = id;
    assert.equal((await h.billing.configureBilling("A")).ok, true);
    assert.equal((await h.billing.loadOffering("A")).ok, false);
  }
});

test("missing preview gate setting never bypasses access restrictions or enables a sale", async () => {
  const h = harness({ EXPO_PUBLIC_BILLING_GATES_ENABLED: undefined });
  assert.equal(h.billing.billingGatesEnabled, true);
  assert.equal((await h.billing.configureBilling("")).ok, false);
  await h.billing.configureBilling("A");
  assert.equal((await h.billing.loadOffering("A")).ok, false);
  assert.equal((await h.billing.restoreBilling("A")).ok, true);
});
