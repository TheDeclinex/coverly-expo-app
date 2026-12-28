# Coverly Mobile Build Readiness

Ownership checks updated 28 December 2026. Batch 7 is local source only.
The build and submission examples below are for a separately approved release.
Do not use a production profile to test ownership in QA.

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

## Batch 7 environment checks and native identity

The mobile package runs `scripts/verify-release-env.mjs --eas` in
`eas-build-pre-install`. The script is dependency-free and checks
`EAS_BUILD_PROFILE` independently of the supplied application settings. See the [EAS build hooks](https://docs.expo.dev/build-reference/npm-hooks/).
The existing preview and production profiles are supported. Unknown or missing EAS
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

The native identifiers above, scheme, public links, signing and EAS project
are still shared. A preview install can replace or conflict with the public app,
route links to the wrong install or share store customer associations. The safest
approach is a separately approved QA variant with distinct app IDs, scheme, link
routing, signing, EAS project and update channel, QA store registrations and
separate RevenueCat apps/project. Confirm whether dedicated store test records
can be supported. For any later same-ID acceptance test use dedicated devices,
fresh QA identities, isolated offering and verified sandbox receipts and webhook
routing. Stop if production data, updates or real charges are possible.
The existing preview APK is not a Play testing-track AAB. Remote EAS variables,
built artefacts, signing and real hook execution remain unverified.

## Pre-build checks

- Work from `C:\Users\User\Documents\GitHub\coverly-expo-app\artifacts\mobile`.
- Confirm `.env.local` or EAS environment variables are set for the intended backend.
- Confirm `EXPO_PUBLIC_APP_ENV=preview` for internal preview builds and
  `EXPO_PUBLIC_APP_ENV=production` only for store builds.
- Confirm Supabase URL and anon key point at the intended project.
- Confirm no service-role keys or server secrets are present in mobile env files.
- Confirm RevenueCat keys are present before testing paid entitlement behaviour.
- Confirm privacy and terms URLs are set before wider TestFlight or store review.
- Support is currently handled in-app through Account -> Feedback & support; there is no separate support URL env var in the mobile app.
- Run TypeScript and Expo config checks before starting a cloud build.

## EAS environment variables

The `preview` profile uses the EAS `preview` environment and the `production`
profile uses the EAS `production` environment. They must not share backend or
RevenueCat values. Confirm these variable names exist in each intended EAS
environment before standalone Android/iOS builds:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF` (must match the URL)
- `EXPO_PUBLIC_APP_ENV`
- `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`
- `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY`
- `EXPO_PUBLIC_REVENUECAT_PLUS_ENTITLEMENT_ID` (`Coverly Plus`)
- `EXPO_PUBLIC_REVENUECAT_FAMILY_ENTITLEMENT_ID` (`Coverly Family`)
- `EXPO_PUBLIC_REVENUECAT_OFFERING_ID` (explicit in preview)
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

Use the `production` profile for Play Console builds:

```powershell
eas build --platform android --profile production
```

This should be used when the build is intended for Play Console upload. The submit profile targets the internal track, but do not submit until explicitly ready:

```powershell
eas submit --platform android --profile production
```

## iOS TestFlight build

Use the `production` profile for App Store Connect/TestFlight builds:

```powershell
eas build --platform ios --profile production
```

Before building for TestFlight:

- Confirm the Apple Developer team and App Store Connect app exist for `nz.coverly.app`.
- Confirm signing credentials are available or let EAS manage them.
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
