import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { validOfferingId } from "../environment-policy.mjs";
import * as runtime from "../runtime-config.ts";

import {
  resolveAppEnvironment,
  revenueCatEnvironmentIssue,
  supabaseProjectRefFromUrl,
  validateBackendRuntimeConfig,
} from "../runtime-config.ts";

const qa = "vcddtypptyktdcfnkkia";
const prod = "jqijavrugjidqzbbgpag";
const publicKey = "sb_publishable_fixtureOnly";
const origin = (ref: string) => `https://${ref}.supabase.co`;
const preview = {
  appEnvironment: "preview" as const, supabaseUrl: origin(qa),
  expectedSupabaseProjectRef: qa, supabaseAnonKey: publicKey,
};

test("release environments require and verify an explicit Supabase project reference", () => {
  const valid = validateBackendRuntimeConfig({
    appEnvironment: "production",
    supabaseUrl: origin(prod),
    supabaseAnonKey: publicKey,
    expectedSupabaseProjectRef: prod,
  });
  assert.deepEqual(valid, []);

  const mismatch = validateBackendRuntimeConfig({
    appEnvironment: "preview",
    supabaseUrl: origin(qa),
    supabaseAnonKey: publicKey,
    expectedSupabaseProjectRef: prod,
  });
  assert.match(mismatch.join(" "), /does not match/);
});

test("production and preview RevenueCat environments fail closed when mixed", () => {
  assert.equal(revenueCatEnvironmentIssue("production", "sandbox"), "Production builds require EXPO_PUBLIC_REVENUECAT_ENV=production.");
  assert.equal(revenueCatEnvironmentIssue("preview", "production"), "Preview builds require EXPO_PUBLIC_REVENUECAT_ENV=sandbox.");
  assert.equal(revenueCatEnvironmentIssue("production", "production"), null);
  assert.equal(revenueCatEnvironmentIssue("preview", "sandbox"), null);
});

test("environment and Supabase project parsing are deterministic", () => {
  assert.equal(resolveAppEnvironment(undefined, true), "development");
  assert.throws(() => resolveAppEnvironment(undefined, false), /EXPO_PUBLIC_APP_ENV/);
  assert.equal(resolveAppEnvironment("preview", false), "preview");
  assert.equal(supabaseProjectRefFromUrl("https://abc123.supabase.co"), "abc123");
  assert.equal(supabaseProjectRefFromUrl("https://api.example.com"), null);
});

test("matching URL and supplied ref cannot override the independent environment pin", () => {
  assert.deepEqual(validateBackendRuntimeConfig(preview), []);
  for (const [appEnvironment, ref] of [
    ["preview", prod], ["production", qa], ["development", prod],
    ["preview", "other"], ["production", "other"],
  ] as const) {
    assert.ok(validateBackendRuntimeConfig({ ...preview, appEnvironment,
      supabaseUrl: origin(ref), expectedSupabaseProjectRef: ref }).length);
  }
  assert.equal(resolveAppEnvironment("qa", false), "preview");
  for (const value of ["", "other", " production", "development", "Preview"]) {
    assert.throws(() => resolveAppEnvironment(value, false));
  }
  assert.throws(() => resolveAppEnvironment("production", true));
});

test("only raw canonical HTTPS origins are accepted for hosted targets", () => {
  const url = origin(qa);
  for (const supabaseUrl of ["", "bad", url.replace("https", "http"), url + ".invalid",
    url + ":443", url + ":9000", url + "/api", url + "/x/..", url + "?query",
    url + "#fragment", url + "//", " " + url, url + "\n", url + "@evil.com",
    url.replace("https://", "https://secret@"), url.replace(".supabase", ".extra.supabase"),
    "http://localhost:54321"]) {
    assert.ok(validateBackendRuntimeConfig({ ...preview, supabaseUrl }).length, supabaseUrl);
  }
  assert.deepEqual(validateBackendRuntimeConfig({ ...preview, supabaseUrl: url + "/" }), []);
  for (const expectedSupabaseProjectRef of [null, "", " ", prod, qa + " "]) {
    assert.ok(validateBackendRuntimeConfig({ ...preview, expectedSupabaseProjectRef }).length);
  }
});

test("loopback development stays isolated from hosted release and QA keys", () => {
  const local = { ...preview, appEnvironment: "development" as const, expectedSupabaseProjectRef: null };
  for (const host of ["localhost", "127.0.0.1", "[::1]", "10.0.2.2"]) {
    const input = { ...local, supabaseUrl: "http://" + host + ":54321" };
    assert.deepEqual(validateBackendRuntimeConfig(input), []);
    assert.ok(validateBackendRuntimeConfig({ ...input, expectedSupabaseProjectRef: qa }).length);
  }
  assert.ok(validateBackendRuntimeConfig({ ...local, supabaseUrl: "http://localhost.evil:54321" }).length);
  assert.deepEqual(validateBackendRuntimeConfig({ ...preview, appEnvironment: "development" }), []);
});

test("invalid, secret and wrong-project legacy keys are rejected without echoing them", () => {
  const legacy = (ref: string, role: string) =>
    "eyJ0ZXN0IjoxfQ." + Buffer.from(JSON.stringify({ ref, role })).toString("base64url") + ".fixture";
  assert.deepEqual(validateBackendRuntimeConfig({ ...preview, supabaseAnonKey: legacy(qa,"anon") }), []);
  for (const key of ["", " ", "bad", "sb_secret_fixture", legacy(prod,"anon"), legacy(qa,"service_role")]) {
    const errors = validateBackendRuntimeConfig({ ...preview, supabaseAnonKey: key });
    assert.ok(errors.length);
    if (key.trim()) assert.equal(errors.join("").includes(key), false);
  }
});

const release = {
  EXPO_PUBLIC_APP_ENV: "preview",
  EXPO_PUBLIC_SUPABASE_URL: origin(qa),
  EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF: qa,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: publicKey,
  EXPO_PUBLIC_BILLING_GATES_ENABLED: "true",
  EXPO_PUBLIC_REVENUECAT_ENV: "sandbox",
  EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: "appl_fixtureKey",
  EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY: "goog_fixtureKey",
  EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: "fixture.ios",
  EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "fixture_android",
  EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID: "$rc_lifetime",
  EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "owned_qa",
};
const production = { ...release, EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "Default", EXPO_PUBLIC_APP_ENV: "production",
  EXPO_PUBLIC_SUPABASE_URL: origin(prod), EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF: prod,
  EXPO_PUBLIC_REVENUECAT_ENV: "production" };

test("actual client module throws before createClient on an invalid target and Free needs no store", () => {
  const code = ts.transpileModule(readFileSync("lib/supabase.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  let clients = 0;
  function boot(env: Record<string, string>) {
    vm.runInNewContext(code, { __DEV__: false, exports: {}, URL, fetch() {}, process: { env },
      require: (id: string) => id === "@/lib/runtime-config" ? runtime :
        id === "@supabase/supabase-js" ? { createClient: () => { clients++; } } : {},
    });
  }
  assert.throws(() => boot({ ...production, EXPO_PUBLIC_APP_ENV: "preview" }), /backend configuration/);
  assert.throws(() => boot({ ...release, EXPO_PUBLIC_APP_ENV: "production" }), /backend configuration/);
  assert.throws(() => boot({ ...release, EXPO_PUBLIC_APP_ENV: "" }), /APP_ENV/);
  assert.equal(clients, 0);
  boot(Object.fromEntries(Object.entries(release).filter(([k]) => !k.includes("REVENUECAT"))));
  assert.equal(clients, 1);
});

const rejectedOfferings = ["", " ", "owned_v1", "Default", "claim_pack", "fixture-qa",
  "OWNED_QA", "owned_QA", " owned_qa", "owned_qa ", "owned_qa\n", "owned-qa", "owned_qa/"];

test("only the literal QA offering passes preview and qa, unknown environments fail closed", () => {
  for (const environment of ["preview", "qa"]) {
    assert.equal(validOfferingId(environment, "owned_qa"), true);
    for (const id of [undefined, ...rejectedOfferings]) assert.equal(validOfferingId(environment, id), false);
  }
  for (const environment of ["", "staging", "Preview"]) {
    assert.equal(validOfferingId(environment, "owned_qa"), false);
    assert.equal(validOfferingId(environment, "Default"), false);
  }
  assert.equal(validOfferingId("development", "local-test"), true);
  assert.equal(validOfferingId("production", "owned_qa"), false);
  assert.equal(validOfferingId("production", undefined), true);
});

test("standalone release verification enforces the same QA and production isolation", () => {
  const verify = (env: Record<string, string>) => {
    const result = spawnSync(process.execPath, ["scripts/verify-release-env.mjs"], {
      encoding: "utf8", env: { NODE_ENV: "test", SystemRoot: process.env.SystemRoot, ...env },
    });
    assert.ifError(result.error);
    return result.status;
  };
  assert.equal(verify(release), 0);
  assert.equal(verify({ ...release, EXPO_PUBLIC_APP_ENV: "qa" }), 0);
  assert.equal(verify({ ...release, EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "owned_v1" }), 1);
  assert.equal(verify({ ...production, EXPO_PUBLIC_REVENUECAT_OFFERING_ID: "owned_qa" }), 1);
  assert.equal(verify({ ...release, EXPO_PUBLIC_APP_ENV: "staging" }), 1);
});

test("automatic EAS hook validates actual profile independently, without printing configuration", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  const [node, script, flag] = pkg.scripts["eas-build-pre-install"].split(" ");
  assert.deepEqual([node, script, flag], ["node", "scripts/verify-release-env.mjs", "--eas"]);
  const run = (vars: Record<string, string>, profile = "preview") => {
    const r = spawnSync(process.execPath, [script, flag], {
      encoding: "utf8", env: { NODE_ENV: "test", SystemRoot: process.env.SystemRoot, ...vars, EAS_BUILD_PROFILE: profile },
    });
    assert.ifError(r.error);
    assert.doesNotMatch(r.stdout + r.stderr, /fixture|sb_secret|supabase\.co/);
    return r.status;
  };
  assert.equal(run(release), 0);
  const { EXPO_PUBLIC_REVENUECAT_OFFERING_ID: offering, ...missing } = release;
  assert.equal(run(missing), 1);
  assert.equal(run({ ...release, EXPO_PUBLIC_APP_ENV: "qa" }), 0);
  assert.equal(run({ ...production, EXPO_PUBLIC_REVENUECAT_OFFERING_ID: offering }, "production"), 1);
  for (const id of rejectedOfferings) {
    assert.equal(run({ ...release, EXPO_PUBLIC_REVENUECAT_OFFERING_ID: id }), 1, id);
  }
  assert.equal(run(production, "production"), 0);
  assert.equal(run(release, ""), 1);
  assert.equal(run(production, "preview"), 1);
  assert.equal(run(release, "production"), 1);
  assert.equal(run({ ...production, EXPO_PUBLIC_APP_ENV: "preview", EXPO_PUBLIC_REVENUECAT_ENV: "sandbox" }), 1);
  assert.equal(run({ ...release, EXPO_PUBLIC_APP_ENV: "production", EXPO_PUBLIC_REVENUECAT_ENV: "production" }, "production"), 1);
  for (const name of Object.keys(release)) assert.equal(run({ ...release, [name]: "" }), 1, name);
  for (const change of [
    { EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: "one,two" },
    { EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "coverly_claim_pack" },
    { EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "android.test.purchased" },
    { EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID: "Fixture-Play" },
    { EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID: "a".repeat(101) },
    { EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID: "$rc_annual" },
    { EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: "goog_fixture" },
    { EXPO_PUBLIC_SUPABASE_URL: "https://fixture:fixture@invalid.supabase.co" },
    { EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_secret_fixture" },
  ]) assert.equal(run({ ...release, ...change }), 1);
});
