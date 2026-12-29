import {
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
if (eas && (!["preview", "production"].includes(profile) || profile !== environment)) {
  issues.push("The EAS build profile must match the release environment.");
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
