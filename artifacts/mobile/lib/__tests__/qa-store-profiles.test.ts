import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const eas = read("eas.json");
const project = "e5e80314-7ccd-4981-97c4-5be844c2967a";
const qa = "vcddtypptyktdcfnkkia";
const prod = "jqijavrugjidqzbbgpag";
const cloud = {
  EXPO_PUBLIC_SUPABASE_URL: `https://${qa}.supabase.co`,
  EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF: qa,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_fixture",
  EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: "appl_fixture",
  EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY: "goog_fixture",
  EXPO_PUBLIC_REVENUECAT_PLUS_ENTITLEMENT_ID: "Coverly Plus",
  EXPO_PUBLIC_REVENUECAT_FAMILY_ENTITLEMENT_ID: "Coverly Family",
  EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "owned_qa",
  EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: "coverly_ios_owned",
  EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "coverly_owned",
  EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID: "$rc_lifetime",
};

function check(profile: string, platform: string, changes: Record<string, string | undefined> = {}, cwd = ".") {
  const hook = read("package.json").scripts["eas-build-pre-install"];
  assert.equal(hook, "node scripts/verify-release-env.mjs --eas");
  const result = spawnSync(process.execPath, hook.split(" ").slice(1), {
    cwd,
    encoding: "utf8",
    env: {
      NODE_ENV: "test", SystemRoot: process.env.SystemRoot,
      EAS_BUILD: "true", EAS_BUILD_PROFILE: profile, EAS_BUILD_PLATFORM: platform,
      EAS_BUILD_PROJECT_ID: project, ...cloud, ...eas.build[profile].env, ...changes,
    },
  });
  assert.ifError(result.error);
  assert.doesNotMatch(result.stdout + result.stderr, /fixture|supabase\.co|sb_publishable|appl_|goog_/);
  return result.status;
}

for (const [profile, platform] of [["qa-testflight", "ios"], ["qa-play-internal", "android"]]) {
  test(profile + " resolves preview inputs and requires the correct store and project", () => {
    const build = eas.build[profile];
    assert.equal(build.environment, "preview");
    assert.equal(build.distribution, "store");
    assert.equal(build.autoIncrement, true);
    assert.equal(build.channel, undefined);
    assert.equal(eas.submit[profile], undefined);
    assert.equal(check(profile, platform), 0);
    assert.equal(check(profile, platform === "ios" ? "android" : "ios"), 1);
    for (const change of [
      { EAS_BUILD_PLATFORM: undefined }, { EAS_BUILD_PROJECT_ID: "unrelated" },
      { EAS_BUILD_PROJECT_ID: undefined }, { EXPO_NO_DOTENV: undefined },
      { EXPO_PUBLIC_APP_ENV: "production" }, { EXPO_PUBLIC_REVENUECAT_ENV: "production" },
      { EXPO_PUBLIC_BILLING_GATES_ENABLED: "false" },
      { EXPO_PUBLIC_SUPABASE_URL: `https://${prod}.supabase.co`, EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF: prod },
      { EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF: prod },
      { EXPO_PUBLIC_REVENUECAT_FAMILY_ENTITLEMENT_ID: "Coverly Plus" },
    ]) assert.equal(check(profile, platform, change), 1, Object.keys(change).join(","));
  });

  test(profile + " requires both exact product IDs, QA offering and literal Lifetime identifier", () => {
    for (const [key, wrong] of Object.entries({
      EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: ["coverly_owned", "coverly_ios_owned ", "other"],
      EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: ["coverly_owned:buy-once", "other", "coverly_claim_pack"],
      EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID: ["rc_lifetime", "$rc_annual", "custom", "$rc_lifetime "],
      EXPO_PUBLIC_REVENUECAT_OFFERING_ID: ["owned_v1", "Default", "claim_pack", "OWNED_QA"],
    })) {
      for (const value of [undefined, "", ...wrong]) {
        assert.equal(check(profile, platform, { [key]: value }), 1, key);
      }
    }
  });
}

test("only the named QA profiles can build against preview alongside the existing APK workflow", () => {
  assert.equal(eas.build.preview.distribution, "internal");
  assert.equal(eas.build.preview.android.buildType, "apk");
  assert.equal(eas.build.production.environment, "production");
  assert.equal(eas.submit.production.android.track, "internal");
  assert.equal(check("preview", "android"), 0);
  for (const profile of ["production", "qa", "qa-android", "QA-testflight", "qa-testflight ", "constructor", undefined]) {
    assert.equal(check("qa-testflight", "ios", { EAS_BUILD_PROFILE: profile }), 1);
  }
});

test("actual pre-install hook rejects inherited, OTA-enabled or repurposed store profiles", t => {
  // Mutate disposable copies only. Never write an environment file or edit the checkout.
  const dir = mkdtempSync(join(tmpdir(), "coverly-qa-profile-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const folder of ["scripts", "lib"]) mkdirSync(join(dir, folder));
  for (const path of ["scripts/verify-release-env.mjs", "lib/environment-policy.mjs"]) {
    copyFileSync(path, join(dir, path));
  }
  const baseline = { config: eas, app: read("app.json"), pkg: read("package.json") };
  const run = (mutate: (fixture: typeof baseline) => void) => {
    const f = structuredClone(baseline);
    mutate(f);
    for (const [path, value] of [["eas.json", f.config], ["app.json", f.app], ["package.json", f.pkg]]) {
      writeFileSync(join(dir, path), JSON.stringify(value));
    }
    return check("qa-testflight", "ios", {}, dir);
  };
  assert.equal(run(() => {}), 0);
  for (const override of [
    { extends: "production" }, { extends: "preview" }, { environment: "production" },
    { channel: "production" }, { distribution: "internal" }, { autoIncrement: false },
    { ios: { simulator: true } }, { ios: { env: { EXPO_PUBLIC_APP_ENV: "production" } } },
  ]) {
    assert.equal(run(f => Object.assign(f.config.build["qa-testflight"], override)), 1);
  }
  assert.equal(run(f => { f.config.submit["qa-testflight"] = {}; }), 1);
  assert.equal(run(f => { f.config.cli.appVersionSource = "local"; }), 1);
  assert.equal(run(f => { f.app.expo.extra.eas.projectId = "other"; }), 1);
  assert.equal(run(f => { f.app.expo.ios.bundleIdentifier = "other"; }), 1);
  assert.equal(run(f => { f.app.expo.android.package = "other"; }), 1);
  assert.equal(run(f => { f.app.expo.updates = { enabled: true }; }), 1);
  assert.equal(run(f => { f.pkg.dependencies["expo-updates"] = "fixture"; }), 1);
});
