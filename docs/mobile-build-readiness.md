# Coverly Mobile Build Readiness

Updated 29 December 2026. QA iOS build 1.0.2 (27) completed on EAS.
No Apple upload or distribution. Production examples are separate from QA.

This checklist is for preparing Coverly Expo builds for Android internal testing and iOS TestFlight. It assumes app functionality, Supabase schema, Edge Functions, billing, claim-pack logic, and final branding are handled separately.

## Current app identity

- App name: `Coverly`
- Expo slug: `coverly`
- URL scheme: `coverly`
- Orientation: portrait
- iOS bundle ID: `nz.coverly.app`
- Android package: `nz.coverly.app`
- EAS project ID: `e5e80314-7ccd-4981-97c4-5be844c2967a`
- Current placeholder icon path: `assets/images/icon.png`
- Current placeholder splash path: `assets/images/icon.png`

## Batch 9E restricted distribution

The CLI session resolved `@coverly/coverly` and the pinned project. Free plan
capacity was 0 of 15 iOS builds used before the one authorised job. The remote
counter started at 26 and auto-incremented to 27 for version 1.0.2.
Profile `qa-testflight` resolved iOS Release, store distribution and preview.
The real preview variables passed local validation and the cloud pre-install
hook passed. No OTA channel or automatic submission. The
[signing, packaging and backend evidence](ownership-store-configuration.md#batch-9e-ios-qa-evidence)
describes the separate checks and limits.

### Later upload, only with separate permission

1. In App Store Connect → Coverly → TestFlight, recheck every internal group
   **before** upload. Team (Expo) had one tester whose Apple address matched
   the sole Account Holder, zero builds and **Automatic for Xcode Builds**.
   Close Friends Testers had four external testers, public-link members and
   zero builds. Keep that group excluded. Do not rely on an upload method
   bypassing automatic assignment.
2. Prefer [manual internal distribution](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers/).
   If automatic distribution cannot be disabled, proceed only if every
   automatically eligible group is still restricted to the owner and that
   behaviour is acceptable. Otherwise stop before upload. Creating another
   group does not disable an existing one.
3. On a trusted Mac, get the exact IPA from
   [build 27](https://expo.dev/accounts/coverly/projects/coverly/builds/fb11aedf-1e03-41a6-8a3b-1dd2a64bb9ea).
   Check its hash against the private handoff. In [Transporter](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds),
   sign in to Coverly Limited, choose Add App, select that IPA, verify
   `nz.coverly.app` and 1.0.2 (27), then Deliver only with upload authority.
   This is a normal store-signed archive. Restrict distribution operationally.
   Never attach this QA binary to an App Store version.
4. After processing, review compliance, then check the build's group access.
   If needed, use TestFlight → Internal Testing → Team (Expo) → Builds →
   Add Build to Group → 1.0.2 (27). Confirm only the owner can install.
   No external testing, public link, App Review or release. Use the
   [device checklist](ownership-store-configuration.md#first-iphone-purchase-checklist).
   Stop before a purchase until the sandbox roster is approved and verified.

## Environment checks and native identity

The mobile package runs `scripts/verify-release-env.mjs --eas` in
`eas-build-pre-install`. The script is dependency-free and checks
`EAS_BUILD_PROFILE` independently of the supplied application settings. See the [EAS build hooks](https://docs.expo.dev/build-reference/npm-hooks/).
Only the four profiles below are supported. Unknown or missing EAS
profiles fail. The local verifier uses the process environment, so supply the
intended variables before invoking it. It does not fetch cloud settings.

Both runtime and hook enforce the exact HTTPS origin
`https://<ref>.supabase.co` (optional trailing slash) and a separately supplied
matching ref pinned to the environment. Credentials in URLs, other hosts, ports,
paths, queries and fragments are rejected. Preview and the QA alias use
`vcddtypptyktdcfnkkia`. Production uses `jqijavrugjidqzbbgpag`. Development builds
default to development only when the environment is absent. Development allows
hosted QA or a loopback origin (localhost, 127.0.0.1, [::1] or Android emulator
10.0.2.2, optional port) with no hosted ref. Production is denied in development.
Use a public publishable key or a matching legacy anon JWT. Opaque key format
checks cannot establish project membership. Verify the real key pairing separately.

Option C keeps the existing application IDs, project, scheme and public links.
A QA install may replace the public app or inherit cached login state. Use
dedicated devices and QA users. Verify login, email and reset links reach the
intended installation. No real store behaviour has been verified.

## QA store builds

**Batch 9D, 29 December 2026.** Use these commands only after separate build
approval, from `artifacts/mobile` in the reviewed checkout. They start builds
only. Do not add auto-submit, submit with the production profile, publish an
update, enable a track or promote either artefact.

| Profile | Target | Environment | Delivery after separate approval |
| --- | --- | --- | --- |
| `preview` | Existing internal APK or iOS internal provisioning | preview | Existing direct tester workflow |
| `qa-testflight` | iOS Release device archive, store distribution | preview | Restricted internal TestFlight |
| `qa-play-internal` | Android release AAB, store distribution | preview | Play internal track only |
| `production` | Existing release workflow | production | Public release process, never QA |

```powershell
# iOS first
eas build --platform ios --profile qa-testflight --non-interactive
# Later, with independent Android approval
eas build --platform android --profile qa-play-internal --non-interactive
```

Verify EAS login and project details before building. Existing distribution
credentials must be valid. Stop on any invitation to create or change signing
assets. Confirm the Apple team, provisioning, IAP capability, current SDK and
upload requirements, unique build number and automatic TestFlight groups.
For Play verify upload key, Play App Signing, current billing dependency and
a version code above eligible releases. With remote version source and
auto-increment, future builds advance the same platform counters used for
production. Coordinate release numbers. No counter changed during 9D.

The QA profiles use standalone definitions. The [pre-install hook](../artifacts/mobile/scripts/verify-release-env.mjs)
checks EAS platform and project ID, static identifiers, exact profile and
version source, preview, sandbox and enabled gates. It rejects inheritance,
platform overrides, QA submission profiles, custom build commands, OTA channels,
an updates runtime or dynamic/native configuration. These projects currently
have no expo-updates dependency or update URL. Reassess before introducing
either. Distribution restrictions are operational. A store archive can still
be uploaded or promoted by an authorised operator. Choose the verified
artefact explicitly, never the latest build by default.

`EXPO_NO_DOTENV=1` keeps local dotenv values out of QA store profiles.
Require the [preview configuration](ownership-store-configuration.md#eas-and-mobile)
including exact platform products, literal `$rc_lifetime`, both legacy
entitlement names and `owned_qa`. The dashboard UUID, QA key and SDK keys
matched independently. The hook validates key formats and project bindings,
not membership of opaque keys. Recheck privately after rotations. Confirm the
resolved backend, offering and store account on device using the
[iPhone checklist](ownership-store-configuration.md#first-iphone-purchase-checklist).
See [EAS profile fields](https://docs.expo.dev/eas/json/) and
[build environment variables](https://docs.expo.dev/eas/environment-variables/usage/).

## Pre-build checks

- Work from `C:\Users\User\Documents\GitHub\coverly-expo-app\artifacts\mobile`.
- Confirm `.env.local` or EAS environment variables are set for the intended backend.
- Confirm preview for internal and QA store builds. Reserve production for release.
- Confirm Supabase URL and anon key point at the intended project.
- Confirm no service-role keys or server secrets are present in mobile env files.
- Confirm RevenueCat keys are present before testing paid entitlement behaviour.
- Confirm privacy and terms URLs are set before wider TestFlight or store review.
- Support is currently handled in-app through Account -> Feedback & support; there is no separate support URL env var in the mobile app.
- Run TypeScript and Expo config checks before starting a cloud build.

## EAS environment variables

Use separate project bindings. Only the approved shared store registrations
can reuse platform public keys. The preview backend and receipt policy must
remain isolated from production. Check these names before building.

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF` (must match the URL)
- `EXPO_PUBLIC_APP_ENV`
- `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`
- `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY`
- `EXPO_PUBLIC_REVENUECAT_PLUS_ENTITLEMENT_ID` (`Coverly Plus`)
- `EXPO_PUBLIC_REVENUECAT_FAMILY_ENTITLEMENT_ID` (`Coverly Family`)
- `EXPO_PUBLIC_REVENUECAT_OFFERING_ID` (exact `owned_qa` for preview)
- `EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID`
- `EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID`
- `EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID` (exact Lifetime package ID)
- `EXPO_PUBLIC_REVENUECAT_ENV` (`sandbox` for preview, `production` for production)
- `EXPO_PUBLIC_BILLING_GATES_ENABLED` (true in release profiles)

Do not commit real values to the repo. Keep local values in `.env.local` and cloud build values in EAS.

Expo public variables are bundled into the app binary and are not private secrets. They are fine for Supabase anon keys, public legal links, RevenueCat public SDK keys, and feature flags; never put service-role keys or server-side API secrets in an `EXPO_PUBLIC_` variable.

Use `pnpm --filter @workspace/mobile run verify:env` to check the loaded
environment. Errors report the failed rule without printing configuration values.
The release hook requires both public platform SDK keys and both ownership product
IDs. Check the [Apple product ID rules](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information/)
and [Google Play product ID rules](https://support.google.com/googleplay/android-developer/answer/1153481?hl=en)
before setting either value. Verify that each ID identifies the intended durable
product in its own store. An already running app with missing store configuration retains Free tools
when the backend is valid. Verify existing purchases independently of the offering.

## Local validation commands

From `C:\Users\User\Documents\GitHub\coverly-expo-app\artifacts\mobile`:

```powershell
node_modules\.bin\tsc.CMD -p tsconfig.json --noEmit
node_modules\.bin\expo.CMD config --type public
```

From the repo root, the equivalent TypeScript command used by Codex validation is:

```powershell
node_modules\.bin\tsc.CMD -p artifacts/mobile/tsconfig.json --noEmit
```

## Android internal testing

Use the `preview` profile for tester APKs:

```powershell
eas build --platform android --profile preview
```

Expected behaviour:

- Produces an Android APK for internal installation.
- Uses `EXPO_PUBLIC_APP_ENV=preview`.
- Uses the preview Supabase project and RevenueCat sandbox configuration.
- Fails startup/env verification if the URL and expected project ref disagree.
- Does not submit to Google Play.
- Keeps production auto-increment settings untouched.

Before sharing with testers:

- Install the APK on a physical Android device.
- Sign in with a real tester account.
- Create a property, room, and item.
- Take or select a photo.
- Run an AI scan only against verified QA functions with an approved test budget.
- Verify replacement pricing against the QA function and usage policy.
- Verify account, feedback, privacy, and terms links.

## Production Android build

Use this profile only for separately approved production-bound builds.

```powershell
eas build --platform android --profile production
```

The production submit profile targets the internal track but still uses the live backend. Do not use it for QA.

```powershell
eas submit --platform android --profile production
```

## iOS production release candidate

For a separately approved production candidate only, after the reviewer path is verified. Never use this for QA purchases.

```powershell
eas build --platform ios --profile production
```

Before building a release candidate

- Confirm the Apple Developer team and App Store Connect app exist for `nz.coverly.app`.
- Verify existing signing credentials. Treat any signing change as a separate decision.
- Confirm camera, photo, and microphone permission copy is final enough for review.
- Confirm privacy and terms URLs are live.
- Confirm the iOS ownership product, Lifetime package, entitlement and legacy restore mappings.
- Confirm `EXPO_PUBLIC_REVENUECAT_ENV=production`; a sandbox marker is rejected.

Submit only when explicitly ready:

```powershell
eas submit --platform ios --profile production
```

## Final branding assets still needed

Do not treat the current icon as final branding. Replace or add the final files only when the approved asset set is ready:

- `assets/images/icon.png`: 1024x1024 square PNG, no transparency, no rounded corners baked in.
- `assets/images/adaptive-icon.png`: 1024x1024 transparent Android foreground PNG, centred and padded.
- `assets/images/splash-logo.png`: agreed splash logo asset on transparent or approved background.
- Optional favicon and wordmark assets for web/admin surfaces.

After those files arrive, update `app.json`:

- Keep `expo.icon` pointed at `./assets/images/icon.png`.
- Add `expo.android.adaptiveIcon.foregroundImage` pointing at `./assets/images/adaptive-icon.png`.
- Set `expo.android.adaptiveIcon.backgroundColor` to the approved brand background.
- Point `expo.splash.image` at the agreed splash asset.
- Re-run Expo config inspection and a local device smoke test.

## Supabase and Edge Function assumptions

- Mobile uses public `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- RLS remains the protection boundary for user inventory records.
- Storage paths and policies must continue to match `inventory-photos` expectations.
- Expected Edge Functions include `voice-describe`, `barcode-verify`, and `replacement-price-search`.
- Claim-pack generation/export should be tested only when its production function and storage assumptions are ready.
- Do not add service-role keys to the mobile app.

## Public release reminders

- Replace placeholder branding before public release.
- Add Android adaptive icon config once the transparent foreground exists.
- Confirm app screenshots and store listing copy are consistent with the current product.
- Confirm privacy policy covers account data, photos, AI processing, billing, analytics if added, and claim evidence.
- Confirm support/contact path is visible in the app.
- Confirm billing gates are enabled for both preview and production.
- Confirm dev/test accounts and sample records are not shipped as production defaults.
