// Dependency-free so the EAS pre-install hook and the app use the same policy.
const QA = "vcddtypptyktdcfnkkia";
const PRODUCTION = "jqijavrugjidqzbbgpag";

/** @param {string | undefined} value @param {boolean} developmentBuild
 * @returns {"development" | "preview" | "production"} */
export function resolveAppEnvironment(value, developmentBuild) {
  if (developmentBuild && (value === undefined || value === "development")) return "development";
  if (value === "preview" || value === "qa") return "preview";
  if (!developmentBuild && value === "production") return "production";
  throw new Error("Invalid or missing EXPO_PUBLIC_APP_ENV for this build.");
}

/** @param {string | undefined} profile */
export function storeTestingPlatform(profile) {
  if (profile === "qa-testflight") return "ios";
  if (profile === "qa-play-internal") return "android";
  return null;
}

/** @param {string | undefined} profile @param {string | undefined} environment */
export function matchesBuildEnvironment(profile, environment) {
  if (profile === "production") return environment === "production";
  return (profile === "preview" || storeTestingPlatform(profile) !== null) && environment === "preview";
}

/** @param {string} value */
export function supabaseProjectRefFromUrl(value) {
  // Check the raw origin, before URL parsing can discard credentials, a port or path.
  return /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(value)?.[1] ?? null;
}

/** @param {string} url */
function localOrigin(url) {
  const match = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|10\.0\.2\.2)(?::([1-9][0-9]{0,4}))?\/?$/.exec(url);
  return !!match && (!match[1] || Number(match[1]) <= 65535);
}

/** @param {string} key @param {string | null} ref */
function publicClientKey(key, ref) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  // Legacy public keys carry readable role/ref metadata. This is a configuration
  // check only. Authentication and signature validation remain server-side.
  if (!/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false;
  try {
    const payload = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "=")));
    return claims.role === "anon" && (ref ? claims.ref === ref : !claims.ref);
  } catch {
    return false;
  }
}

/** @param {{appEnvironment: string, supabaseUrl: string, supabaseAnonKey: string,
 * expectedSupabaseProjectRef: string | null}} input */
export function validateBackendRuntimeConfig(input) {
  const { appEnvironment, supabaseUrl, supabaseAnonKey, expectedSupabaseProjectRef } = input;
  const issues = [];
  const local = appEnvironment === "development" && localOrigin(supabaseUrl);
  const required = appEnvironment === "production" ? PRODUCTION : QA;
  const ref = supabaseProjectRefFromUrl(supabaseUrl);
  if (!["development", "preview", "production"].includes(appEnvironment)) {
    issues.push("Unknown backend environment.");
  }
  if (!local && ref !== required) {
    issues.push("Supabase URL does not match the required HTTPS project origin.");
  }
  if (local ? expectedSupabaseProjectRef != null : expectedSupabaseProjectRef !== required) {
    issues.push("Expected Supabase reference is missing or does not match this environment.");
  }
  if (!publicClientKey(supabaseAnonKey, ref)) {
    issues.push("A valid public Supabase client key is required.");
  }
  return issues;
}

/** @param {string} appEnvironment @param {string | undefined} revenueCatEnvironment */
export function revenueCatEnvironmentIssue(appEnvironment, revenueCatEnvironment) {
  if (appEnvironment === "production") {
    return revenueCatEnvironment === "production" ? null :
      "Production builds require EXPO_PUBLIC_REVENUECAT_ENV=production.";
  }
  return revenueCatEnvironment === "sandbox" ? null :
    "Preview builds require EXPO_PUBLIC_REVENUECAT_ENV=sandbox.";
}

/** @param {string} platform @param {string | undefined} key */
export function publicStoreKey(platform, key) {
  if (!key) return false;
  if (platform === "ios") return /^appl_[a-zA-Z0-9_-]+$/.test(key);
  return platform === "android" && /^goog_[a-zA-Z0-9_-]+$/.test(key);
}

/** @param {string | undefined | null} id @param {string} [platform] */
export function validProductId(id, platform) {
  if (!id || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(id) ||
      /^coverly_(?:claim_pack|(?:plus|family)(?:[_.-].*)?)$/i.test(id)) return false;
  if (platform === "android") return /^[a-z0-9_.]+$/.test(id) && !id.startsWith("android.test");
  if (platform === "ios") return id.length <= 100;
  return platform === undefined;
}

/** @param {string | undefined | null} id */
export function validPackageId(id) {
  return id === "$rc_lifetime" || (!!id && /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(id));
}

/** @param {string} environment @param {string | undefined} id */
export function validOfferingId(environment, id) {
  if (environment === "preview" || environment === "qa") return id === "owned_qa";
  if (environment !== "production" && environment !== "development") return false;
  // Legacy production may request the current offering. Validate its actual ID too.
  if (id === undefined || id === "") return environment === "production";
  return typeof id === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(id) &&
    (environment !== "production" || id.toLowerCase() !== "owned_qa");
}
