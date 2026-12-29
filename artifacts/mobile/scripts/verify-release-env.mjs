import { existsSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import {
  matchesBuildEnvironment,
  storeTestingPlatform,
  resolveAppEnvironment,
  revenueCatEnvironmentIssue,
  validateBackendRuntimeConfig,
  publicStoreKey,
  validProductId,
  validPackageId,
  validOfferingId,
} from "../lib/environment-policy.mjs";

const env = process.env;
const issues = [];
const profile = env.EAS_BUILD_PROFILE;
const eas = process.argv.includes("--eas") || profile !== undefined || env.EAS_BUILD === "true";
let environment;
try {
  environment = resolveAppEnvironment(env.EXPO_PUBLIC_APP_ENV, !eas && env.EXPO_PUBLIC_APP_ENV === "development");
} catch {
  issues.push("EXPO_PUBLIC_APP_ENV is missing or invalid.");
}
if (eas && !matchesBuildEnvironment(profile, environment)) {
  issues.push("The EAS build profile must match the release environment.");
}
const storePlatform = storeTestingPlatform(profile);
if (storePlatform) {
  const file = name => new URL("../" + name, import.meta.url);
  const read = name => JSON.parse(readFileSync(file(name), "utf8"));
  try {
    const easJson = read("eas.json");
    const { expo } = read("app.json");
    const pkg = read("package.json");
    const project = "e5e80314-7ccd-4981-97c4-5be844c2967a";
    if (env.EAS_BUILD_PLATFORM !== storePlatform || env.EAS_BUILD_PROJECT_ID !== project ||
        expo.extra?.eas?.projectId !== project || expo.owner !== "coverly" || expo.slug !== "coverly" ||
        expo.ios?.bundleIdentifier !== "nz.coverly.app" || expo.android?.package !== "nz.coverly.app") {
      issues.push("Unexpected store test platform, project or app identity.");
    }
    // Require a standalone, reviewed profile. Inherited fields, platform env,
    // custom build commands and update channels can override common settings.
    const flags = {
      EXPO_PUBLIC_APP_ENV: "preview",
      EXPO_PUBLIC_REVENUECAT_ENV: "sandbox",
      EXPO_PUBLIC_BILLING_GATES_ENABLED: "true",
      EXPO_NO_DOTENV: "1",
    };
    const expected = {
      distribution: "store", environment: "preview", autoIncrement: true, env: flags,
      [storePlatform]: storePlatform === "ios"
        ? { buildConfiguration: "Release", simulator: false }
        : { buildType: "app-bundle" },
    };
    if (!isDeepStrictEqual(easJson.build?.[profile], expected) ||
        easJson.cli?.appVersionSource !== "remote" || Object.hasOwn(easJson.submit ?? {}, profile)) {
      issues.push("Unexpected QA store profile, version source or submission configuration.");
    }
    // No OTA runtime or custom native projects are approved for these shared app IDs.
    if (expo.updates || expo.runtimeVersion || expo.ios?.runtimeVersion || expo.android?.runtimeVersion ||
        pkg.dependencies?.["expo-updates"] || pkg.devDependencies?.["expo-updates"] ||
        expo.plugins?.some(plugin => (Array.isArray(plugin) ? plugin[0] : plugin) === "expo-updates") ||
        ["app.config.js", "app.config.ts", "ios", "android"].some(name => existsSync(file(name)))) {
      issues.push("QA store builds require the reviewed static app without OTA updates.");
    }
    const required = {
      ...flags,
      EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: "coverly_ios_owned",
      EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "coverly_owned",
      EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID: "$rc_lifetime",
      EXPO_PUBLIC_REVENUECAT_PLUS_ENTITLEMENT_ID: "Coverly Plus",
      EXPO_PUBLIC_REVENUECAT_FAMILY_ENTITLEMENT_ID: "Coverly Family",
    };
    if (Object.entries(required).some(([key, value]) => env[key] !== value)) {
      issues.push("QA store build flags, products, Lifetime package or legacy entitlements do not match.");
    }
  } catch {
    issues.push("Cannot validate the QA store build configuration.");
  }
}
if (environment) {
  issues.push(...validateBackendRuntimeConfig({
    appEnvironment: environment,
    supabaseUrl: env.EXPO_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
    expectedSupabaseProjectRef: env.EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF || null,
  }));
  if (environment !== "development") {
    const error = revenueCatEnvironmentIssue(environment, env.EXPO_PUBLIC_REVENUECAT_ENV);
    if (error) issues.push(error);
    if (env.EXPO_PUBLIC_BILLING_GATES_ENABLED !== "true") issues.push("Release billing gates must be enabled.");
    for (const platform of ["ios", "android"]) {
      const prefix = platform.toUpperCase();
      if (!publicStoreKey(platform, env[`EXPO_PUBLIC_REVENUECAT_${prefix}_API_KEY`])) {
        issues.push(`Invalid or missing public ${platform} SDK key.`);
      }
      if (!validProductId(env[`EXPO_PUBLIC_REVENUECAT_OWNED_${prefix}_PRODUCT_ID`], platform)) {
        issues.push(`Invalid or missing ${platform} ownership product ID.`);
      }
    }
    if (!validPackageId(env.EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID)) {
      issues.push("Invalid or missing ownership package ID.");
    }
    if (!validOfferingId(environment, env.EXPO_PUBLIC_REVENUECAT_OFFERING_ID)) {
      issues.push(environment === "preview"
        ? "Preview requires the exact owned_qa RevenueCat offering."
        : "Invalid production RevenueCat offering.");
    }
  }
}
if (issues.length) {
  for (const issue of issues) console.error(`[release-env] ${issue}`);
  process.exitCode = 1;
} else {
  console.info("[release-env] Configuration checks passed.");
}
