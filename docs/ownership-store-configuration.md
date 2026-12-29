# Coverly Owned — store configuration and native acceptance

## Batch 9C verified configuration

**29 December 2026 NZDT** · [9B commit](https://github.com/TheDeclinex/coverly-expo-app/commit/1edf3c9beafff5a6f5e1a607eaa24be190ed949b) · **Drafts created. Native checkout untested.**

Use this record for current status. The 9A and 9B snapshots below are historical.
Keep sales, activation, submission, builds, tester changes and backend configuration
on hold. See [approved copy](#commercial-configuration), [configuration names](#configuration-contract)
and the [next sequence](#batch-9d-execution-sequence).

### Configuration matrix

The authenticated consoles matched Coverly, `nz.coverly.app` on both platforms
and RevenueCat `proj860e69f4`. Before creation Apple showed no IAP, Play only
Claim Pack, and RevenueCat had neither Owned product, entitlement nor offering.
The Paid Apps Agreement was Active through 25 June 2027. No terms were accepted.
Fresh reads after saving confirmed the following.

| Record | Persisted result | Status and remaining dependency |
| --- | --- | --- |
| [Apple 6784164282](https://appstoreconnect.apple.com/apps/6784164282/distribution/iaps/6853336566) | Non-Consumable `coverly_ios_owned`, Apple record `6853336566`, reference **Coverly Owned One-Time Purchase**. English (Australia), the app's primary language, **Coverly Owned** and [approved description](#commercial-configuration). Family Sharing off. Tax matches parent app. | Created, **Prepare for Submission** in Apple. RevenueCat shows **Missing Metadata**. No submission or review in progress. Supply a genuine purchase-screen screenshot, check metadata propagation and include the [first non-consumable with a new app version](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/) under separate authority. Review notes optional. |
| Apple retail | NZD **$79.99** current price, NZ base. Only NZ selected (1 of 175), future regions off. Apple's automatic equivalent price table is separate from availability. | Verified on reload. No live sale or on-device sheet. |
| [Play 4974287305497907150](https://play.google.com/console/u/0/developers/5434870426262249841/app/4974287305497907150/one-time-products/sku/coverly_owned) | Distinct `coverly_owned`, English (UK) **Coverly Owned** and exact approved description. One `buy-once` Buy option, **Backwards compatible**, multiple quantities off. Digital app sales default retained. | Created, **Draft**, inactive. [Draft options are unavailable through Play Billing](https://support.google.com/googleplay/android-developer/answer/16430488?hl=en). Activation needs a separate shared-listing exposure decision. |
| Play retail | NZD **$79.99** including displayed 15% tax under [Play's NZ inclusive pricing](https://support.google.com/googleplay/android-developer/answer/138000?hl=en-GB). Only NZ available within the draft. Future regions unavailable. | Bulk conversion previewed $89.99. Corrected in the NZ price cell **before** draft save. Reopened the saved option and verified $79.99. No checkout. |
| [Apple product](https://app.revenuecat.com/projects/860e69f4/product-catalog/products/prodda1371ecb1) | `app81a92db8bd` → `coverly_ios_owned` | Manually registered and verified **Non-consumable**. Store approval outstanding. |
| [Play product](https://app.revenuecat.com/projects/860e69f4/product-catalog/products/prod21d6021852) | `app9e904fc1b1` → `coverly_owned`. RevenueCat generated this exact ID without an option suffix. | Explicit **Non-consumable**, verified. No automatic consumption configured. [Manual registration](https://www.revenuecat.com/docs/offerings/products-overview) needed no activation. Native acknowledgement and restoration untested. |
| [Entitlement](https://app.revenuecat.com/projects/860e69f4/product-catalog/entitlements/entlb723bf1e1c) | `coverly_owned` · Coverly one-time ownership access | Created and verified. Exactly the two above, no subscriptions, Claim Pack or Test Store. |
| [QA offering](https://app.revenuecat.com/projects/860e69f4/product-catalog/offerings/ofrng1450e1815f) | `owned_qa` · Coverly one-time ownership QA. One standard Lifetime (`LIFETIME`), literal `$rc_lifetime`, required package description **Coverly Owned**. | Created and verified non-default. One corresponding Owned product per registered app. No Test Store item, targeting or assignment change. `owned_v1` absent. |
| Existing catalog | `Default` remains the default with four packages and all eight [subscription associations](#revenuecat). Plus and Family retain four products each. `claim_pack` retains one package with Play `coverly_claim_pack`. | Rechecked, unchanged. No changes to app pricing, legacy plans or availability. |
| Routing and account policy | Both webhooks Active, All apps, Recommended events. Production only to production, Sandbox only to QA. Restore remains Transfer to new App User ID in production and Keep with original App User ID in sandbox. Sandbox Testing Access remains Anybody. | Verified during preflight, untouched. [9B limitations](#verification-and-remaining-safeguards) still apply except the preview offering gap fixed below. |

### Production exposure and compatibility

Apple showed 1.0.2 Ready for Distribution. Play showed 21 (1.0.2) at 100%
rollout. Both RevenueCat registrations reported React Native SDK 9.0.0.
The 1.0.2 [main snapshot](https://github.com/TheDeclinex/coverly-expo-app/tree/b041f90142813eb9226093d4e0a2d02f91675c12/artifacts/mobile)
uses an explicit offering or current in `lib/billing.ts`. The upgrade page
only groups that offering's packages. `packagePlan` treats a non-Family item
as Plus, so a misdirected Lifetime package could be presented as Plus.
No catalog-wide purchase path was found. No exact binary-to-commit or
embedded environment attestation was available.

[SDKs can look up non-default offerings](https://www.revenuecat.com/docs/getting-started/displaying-products).
The targeting page showed setup controls and no existing rule directing clients
to Owned. No existing client path to this new ID was identified. Keep both
products unavailable to public buyers. Never use placement, experiment,
default or targeting changes to test them. A draft and an unsubmitted IAP
permit catalog preparation without opening a public sale. Reassess all shipped
clients before activation. QA naming alone offers no access control.

Installed `react-native-purchases` 9.0.0 declares `purchases-hybrid-common`
15.0.0. [Release notes](https://github.com/RevenueCat/react-native-purchases/releases/tag/9.0.0)
list Android SDK 9.1.0 and Play Billing 8, above [the 7.11.0 minimum](https://www.revenuecat.com/docs/getting-started/entitlements/android-products#add-non-consumable-products).
Verify the resolved native dependency and raw store/receipt identifiers in a
future approved build. Verify that Play acknowledges the purchase without consuming it.

### Validation in 9C

- [Shared policy](../artifacts/mobile/lib/environment-policy.mjs) accepts only
  exact `owned_qa` for preview and its QA alias. Unknown environments fail.
  Local development retains explicit test offerings. Production rejects QA
  even if returned as current. Only production with no configured offering may use
  current. No missing explicit lookup falls back.
- [Billing](../artifacts/mobile/lib/billing.ts) removes the purchase mapping
  on bad configuration, checks the returned offering when selecting and again
  at checkout, and keeps Free and restore independent. [Release verification](../artifacts/mobile/scripts/verify-release-env.mjs)
  and EAS pre-install use the same rule. No new sales flags or production
  configuration. No changes to allowances, EAS, Supabase, builds or delivery.
- **821 automated tests passed**, zero skipped. Node 24.15.0 with
  `--experimental-strip-types --test` ran all 662 mobile tests from
  `artifacts/mobile` (`lib/__tests__/*.test.ts`) and all 159 backend tests
  from the root (`supabase/**/*.test.ts`, local in-memory PGlite via
  `COVERLY_PGLITE_MODULE`). Fixtures covered wrong IDs and environments,
  missing/blank inputs, standalone and EAS checks, both approved SKUs and
  Lifetime, changed attribution, checkout eligibility, account switching,
  unverified recovery, duplicates, legacy access and receipt rejection in
  both directions for each SKU.
- Mobile, library, API and scripts TypeScript checks passed with the installed
  compiler. The root pnpm wrapper attempted preinstall and lacked `sh` on
  Windows. Direct checks isolated unrelated TS2322 React type conflicts in
  `artifacts/mockup-sandbox/src/components/ui/calendar.tsx:132` and
  `spinner.tsx:7`. Workspace typechecking remains blocked there. Git whitespace
  check passed.
- Native purchase, restore, transfer, notification delivery, propagation, refunds
  and actual device pricing remain untested. No financial or sandbox transaction
  was performed. Rollback starts by keeping store distribution and activation
  closed. Preserve identifiers, entitlements and history. Investigate any
  exposure before authorising changes. Do not delete or recycle records.

## Batch 9B isolation record

**29 December 2026 NZDT (28 December UTC)** · [Batch 9A baseline](https://github.com/TheDeclinex/coverly-expo-app/commit/fe570bd64ea3ea0acfb14ba53b6161594c37b35a) · **Option C confirmed.**

Keep the existing native IDs, store listings, EAS project, RevenueCat project and
registered apps. Use separate Supabase QA, dedicated tester identities, explicit
QA offering and restricted native distribution. Hold all purchases and builds.
These settings do not prove end-to-end separation or enable a release.

### Before any change

The authenticated dashboard confirmed Coverly `proj860e69f4`, Apple
`app81a92db8bd` and Play `app9e904fc1b1`, both `nz.coverly.app`. The Plus
and Family associations matched all eight entries in the [prior inventory](#revenuecat).
`Default` was the current four-package offering. `claim_pack` had one package.

| Connection | Verified destination | Starting filters |
| --- | --- | --- |
| Coverly Supabase Billing Webhook | `https://jqijavrugjidqzbbgpag.functions.supabase.co/revenuecat-webhook` | Active, Both Production and Sandbox, All apps, Recommended events |
| Coverly QA Supabase Billing Webhook | `https://vcddtypptyktdcfnkkia.supabase.co/functions/v1/revenuecat-webhook` | Active, Sandbox only, All apps, Recommended events |

Both included the following 16 event types. Qualification and experiment events
`QUALIFIED_TRIAL`, `EXPERIMENT_ENROLLMENT` and `EXPERIMENT_EXPOSURE` were excluded.

- `INITIAL_PURCHASE`, `RENEWAL`, `CANCELLATION`, `UNCANCELLATION`
- `NON_RENEWING_PURCHASE`, `SUBSCRIPTION_PAUSED`, `EXPIRATION`, `BILLING_ISSUE`
- `PRODUCT_CHANGE`, `TRANSFER`, `PURCHASE_REDEEMED`, `SUBSCRIPTION_EXTENDED`
- `INVOICE_ISSUANCE`, `TEMPORARY_ENTITLEMENT_GRANT`, `REFUND_REVERSED`, `VIRTUAL_CURRENCY_TRANSACTION`

Restore behaviour started at **Transfer to new App User ID** for both environments.
The separate sandbox switch was available and off. Sandbox Testing Access was
**Anybody**. [Apple tracking of new purchases](https://www.revenuecat.com/docs/platform-resources/server-notifications/apple-server-notifications)
was unchecked. [Google notification ingestion](https://www.revenuecat.com/docs/platform-resources/server-notifications/google-server-notifications)
was disconnected and Play RTDN was disabled. The Google tracking checkbox was
unavailable, so no active ingestion path was found and any dormant preference
is unknown. Recheck before connecting. Keep first attribution through the
identified SDK. Notification delivery for known purchases is a separate setting.

### Dependency check

- The production webhook v21 is a legacy handler. Its deployed source records
  environment but can update subscription profiles without the explicit
  environment checks in this branch. Its model and auth match the local
  `origin/main` snapshot. Its entry point adds legacy entitlement defaults.
  Genuine production transactions have a production route. There is no code
  requirement for sandbox delivery to process them. No production database
  data, customer records, webhook history or secret values were inspected.
- Older TestFlight instructions used the production backend. That path could
  have depended on the production webhook for sandbox subscription sync.
  Apple showed all listed TestFlight builds expired across 1.0, 1.0.1 and
  1.0.2, and all three listed App Review submissions completed. Play internal
  testing was paused with no selected licence-test lists. The documented
  preview path uses QA. Do not resume production-bound sandbox testing.
- The Paid Apps Agreement now shows **Active** from 29 December 2026 to
  25 June 2027. The previous acceptance warning was absent. The Free Apps
  Agreement was active. No terms were accepted during this work.

### Changes saved and independently verified

Only two RevenueCat settings were changed. A fresh read of the saved
[webhooks](https://app.revenuecat.com/projects/860e69f4/integrations/webhooks)
and a reload of [Project settings](https://app.revenuecat.com/projects/860e69f4/settings)
confirmed the following results.

| Setting | Before | Verified after |
| --- | --- | --- |
| Production event environment | Both Production and Sandbox | **Production only** |
| QA event environment | Sandbox only | Sandbox only |
| Production restore behaviour | Transfer to new App User ID | Transfer to new App User ID |
| Sandbox override | Off, inherited production rule | **On, Keep with original App User ID** |
| Sandbox Testing Access | Anybody | Anybody |

Both destination URLs, names, Active status, All apps scope, 16 included and
three excluded event types matched the baseline. No authentication field was
edited. Credentials were not revealed or compared. No real or test event was
sent, no checkout or restore was performed, and no customer history was read
or changed. The readback confirms configuration only. It cannot prove live
delivery or exclude previous queued retries.

No active dependency was found in the deployment, documented workflows or
store queues. Off-platform testing and other operators' private workflows
could not be verified. No separate owner confirmation of those workflows was
received before the saves. Check with those operators before resuming testing.

### Verification and remaining safeguards

| Scope | Result and limits |
| --- | --- |
| QA backend | Active webhook v10 and reconciliation v1 source matched this branch after line-ending normalisation. All four [required QA names](#supabase-qa-only) marked absent below were still missing. The handlers fail closed before serving requests. Once configured for sandbox, the reviewed verifier rejects production receipts. |
| Future production | The same verifier configured for production rejects sandbox receipts. This is **not deployed protection on v21**. Retain the upstream filter and require an independently reviewed production cutover. No production deployment or database access took place. |
| Mixed receipts | Matching uses the entitlement product and purchase time. A matching transaction must have the expected Boolean environment. Ambiguous matches, mismatched recognised entitlements and wrong identity fail closed. One App User ID may still have history in both environments. V1 may omit app/project fields and does not prove complete alias history. |
| Account and checkout | Billing requires a signed-in UUID. Account changes invalidate stale operations. The local marker is scoped by backend and user. Server access decides ownership. Retry reconciles only. Restore works for the original identity without an active offering. Local fixtures covered legacy Plus and Family, cancellation, overrides, restart and the double-tap guard. No live receipt was used. |
| Offering selection | 9B accepted `owned_v1` in preview. The [9C fix](#validation-in-9c) closes this gap. Store environment still needs independent verification. |

**Regression evidence.** All 231 existing local tests passed, with no skips.
The 160 mobile cases covered runtime configuration, identity, entitlements,
billing errors, ownership reconciliation, upgrade model and UI, release contracts
and auth links. The 37 server cases covered webhook authentication, event mapping
and canonical reconciliation. The 34 ownership-access and analytics cases used
disposable, in-memory PGlite only. Another 18 offline receipt and webhook cases
covered both proposed SKUs, both environment directions, ambiguous and missing
attribution, wrong identity, an anonymous original and rejection before event
claim. Eight isolated build-policy checks exercised the proposed IDs, invalid
inputs and the missing literal offering restriction. Passing a diagnostic check
means the observed behaviour was reproduced. It does not establish native safety.

**Recommended Sandbox Testing Access — Allowed App User IDs only, after separate
approval.** Keep a small roster of dedicated QA Supabase UUIDs outside Git.
Review existing testers before changing it. [RevenueCat's sandbox access policy](https://www.revenuecat.com/docs/projects/sandbox-access)
can withdraw earlier sandbox entitlements from excluded accounts. It continues
to record transactions. Add approved accounts before testing, verify after
roster changes, retire access deliberately and keep review identities separate.
Play track membership and licence testing remain independent requirements.

- Use one clean store account per fresh identified tester. Test same-account
  restore first. A different UUID can receive an error on restore **or a new
  purchase** with a reused store account. Apple may tie additional transactions
  to the first account's receipt. Recover the original login before another
  attempt. Do not move receipts or manually grant access.
- [Anonymous aliasing](https://www.revenuecat.com/docs/customers/identifying-customers)
  can still merge identities. The sandbox override protects identified receipts,
  cannot separate historical aliases and does not change production transfers.
  Do not initialise checkout while signed out. Never mix QA and live logins,
  receipts or cached app data. An individual historical collision remains unknown.
- [TRANSFER events can omit environment](https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields#transfer).
  This branch rejects such payloads before claiming work. Confirm safe handling
  of retries and stale projections for both accounts before release. Never
  infer an environment or treat filtering as complete historical isolation.
- [Apple uses sandbox for purchase review](https://developer.apple.com/help/app-review/before-submitting-for-review/configure-in-app-purchases).
  Before submission, agree on an isolated, server-controlled reviewer account
  and verification path, test fresh and repeat review access, and provide clear
  review notes. Pre-approve the review UUID if allowlisting. The allowlist alone
  cannot make a production verifier accept review transactions. Do not restore
  mixed routing, relax production receipt checks or rely on client overrides.

### Rollback instructions for separate approval only

1. Pause the affected tests and record the new settings. Verify the Coverly
   project, both full URLs and the matching baseline. Stop on drift. Obtain
   explicit authority for the specific reversal. No rollback occurred in 9B.
2. **Webhook only.** Integrations → Webhooks → Coverly Supabase Billing Webhook
   → Edit webhook. Confirm the production destination and change only the event
   environment to **Both Production and Sandbox**. Save and reload. Check Active,
   All apps, the unchanged event list and QA still Sandbox only. This reopens
   the production exposure. Prefer fixing the dependent test workflow.
3. **Override only.** Project settings → General → Handling multiple App User IDs.
   Verify the production value is **Transfer to new App User ID**. Turn off
   **Use a different behavior for sandbox**, save and reload. Confirm inheritance,
   unchanged production behaviour and unchanged Sandbox Testing Access.
4. Neither reversal repairs old associations, recovers missed events or cancels
   retries. Any receipt investigation, replay or customer remediation needs
   independent authorisation. Never send a verification event to production.

[9C status](#configuration-matrix) · [9D plan](#batch-9d-execution-sequence) · [9A baseline](#evidence-and-limits) · [Architecture](#which-native-architecture-to-use) ·
[Product matrix](#commercial-configuration) · [Configuration names](#configuration-contract) ·
[Acceptance](#native-acceptance-checklist) · [Legacy and rollback](#legacy-transition-and-rollback)

## Evidence and limits

**Historical Batch 9A snapshot, 28 December 2026.** For current settings and
approvals use the Batch 9C record above. Keep [signup notifications](admin-signup-notifications.md)
deferred. No application migration is needed.

The following observations came from authenticated service settings, the QA-only
Supabase management tools and the repository at `f3412cf`. They are a point-in-time
inventory. Recheck before making changes. No customer records, receipts, secret
values or signing material are needed for this review.

### Store accounts

| Surface | Observed on 28 December | Consequence |
| --- | --- | --- |
| [App Store Connect](https://appstoreconnect.apple.com/apps/6784164282/distribution/info) | Coverly, Apple app ID `6784164282`, bundle `nz.coverly.app`, iOS 1.0.2 Ready for Distribution. The In-App Purchases list showed the first-purchase prompt and no IAP entries, including drafts. Coverly Plans has four approved auto-renewables. | No visible one-time ownership SKU. Submit this first non-consumable alongside a new app version. |
| Apple Business | Free Apps active. Paid Apps active with a new agreement available. Apple explicitly requires acceptance of the updated Paid Applications Schedule to update apps or create IAPs. | Account Holder must review the latest developer agreement first, then Schedule 2. Recheck for any outstanding tax, banking or account actions before creation. No agreement was accepted. |
| Apple testing and delivery | One NZ sandbox test account listed. Version 1.0.2 in TestFlight showed Expired. Both production and sandbox App Store Server Notification URLs showed Set Up URL. | Account history and freshness are unknown. Use a clean tester. A new TestFlight build is needed. |
| Play Console | Production app `nz.coverly.app`. A different older wrapper listing also exists. The sole one-time item is `coverly_claim_pack` with one active purchase option. Two subscriptions each have two active base plans. | Select by package. Never reuse the wrapper or Claim Pack. No unpublished Owned product was visible. |
| Play testing | Internal track paused, latest 1.0.2, one of two tester groups selected. Account-level Licence testing had neither list selected and response `RESPOND_NORMALLY`. | Track access alone cannot establish test billing. Verify the exact paying account separately. |
| Play delivery | Real-time developer notifications (RTDN) disabled. Disabled selection covered subscriptions and voided purchases only. | Include one-time events when connecting. Verify refunds and revocations independently. |

### RevenueCat

[Coverly project](https://app.revenuecat.com/projects/860e69f4/settings) reports project ID
`proj860e69f4`. Use the full project ID. The dashboard path uses a shorter segment.
Registered Apple app `app81a92db8bd` and Google app `app9e904fc1b1` both use
`nz.coverly.app`. Apple showed two valid credential checks and no server
notifications received. Google service credentials showed valid and the Google
notification connection still offered setup. Status indicators do not prove
live event delivery, v1 server key scope or the ability to import a new product.

| Active entitlement | Apple products | Play products with base plans |
| --- | --- | --- |
| `Coverly Plus` | `coverly_ios_plus_monthly`, `coverly_ios_plus_annual` | `coverly_plus_monthly:plus-monthly`, `coverly_plus_monthly:plus-annual` |
| `Coverly Family` | `coverly_ios_family_monthly`, `coverly_ios_family_annual` | `coverly_family_monthly:family-monthly`, `coverly_family_monthly:family-annual` |

Each mapping was checked on its entitlement. Apple products showed Approved and
Play products Published. The [catalogue](https://app.revenuecat.com/projects/860e69f4/product-catalog/offerings)
has two offerings. `Default` is the actual default with four subscription packages
(Family Annual and Monthly, Plus `$rc_annual` and `$rc_monthly`). `claim_pack`
has one Claim Pack package. Its Google product is **Consumable** and unattached
to an entitlement. No inactive offerings were listed. Deleted offerings and
historical targeting changes cannot be reconstructed here. No `coverly_owned`
entitlement or store Lifetime package was present. The separate Test Store
`lifetime` placeholder is unattached and cannot prove native billing.

**Both [webhooks](https://app.revenuecat.com/projects/860e69f4/integrations/webhooks) are active.**
Both select all apps and Recommended events (16 included, three excluded).

| Connection | Environment filter | Destination verified from configuration only |
| --- | --- | --- |
| Coverly Supabase Billing Webhook | **Both Production and Sandbox** | Production project `jqijavrugjidqzbbgpag`, `revenuecat-webhook` on the functions subdomain |
| Coverly QA Supabase Billing Webhook | Sandbox only | `https://vcddtypptyktdcfnkkia.supabase.co/functions/v1/revenuecat-webhook` |

At the 9A audit, production handler behaviour was unknown. See the
[9B deployment check](#dependency-check) for the later source inspection. Delivery to both endpoints is possible even if a backend rejects the
event. The transfer setting is **Transfer to new App User ID**, with the separate
sandbox behaviour switch off. Sandbox access grants test entitlements to everyone.
No changes were made to these project-wide settings.

### Expo and Supabase

- [Expo project](https://expo.dev/accounts/coverly/projects/coverly) `@coverly/coverly`
  lists both native credential records under `nz.coverly.app`. The supplied and
  checked-in EAS ID is `e5e80314-7ccd-4981-97c4-5be844c2967a`. The CLI could not verify a
  session and the dashboard view did not independently expose the full UUID.
  Verify the remote UUID and signing validity before building. The browser supplied
  the environment inventory. No new login was needed for those checks.
- Historical EAS entries include an internal iOS preview 1.0.2 (26), Android Play
  production 1.0.2 (21) and iOS App Store production 1.0.2 (26), marked expired.
  They predate these changes. **Unauthenticated access to internal distribution
  builds was enabled.** Treat links as transferable. Restrict preview distribution
  before any purchase-capable build. No update channel is specified in either profile.
- The [QA ledger repair](qa-migration-ledger-reconciliation.md) left 38 canonical
  versions. In 9A the QA management lookup confirmed healthy `vcddtypptyktdcfnkkia`.
  `revenuecat-webhook` v10 and `reconcile-revenuecat-purchases` v1 are active,
  both with gateway JWT verification off. Their own authentication is essential.
  Four mandatory names are absent, so neither handler is ready for ownership.
  The earlier deployed-source audit is historical. Status and name checks do not
  validate secret contents or re-prove deployed code equivalence.

## What the app and backend actually do

This section describes the ownership branch and the QA code. Production still
uses the legacy webhook described in the [dependency check](#dependency-check).

1. [Runtime policy](../artifacts/mobile/lib/environment-policy.mjs), re-exported by
   [runtime-config](../artifacts/mobile/lib/runtime-config.ts), and the
   [pre-install check](../artifacts/mobile/scripts/verify-release-env.mjs) pin
   the HTTPS project origin and independently supplied ref. Only development
   can use a permitted loopback origin. Preview and development require sandbox
   billing for store access. Production requires production. These strings check
   intent. **The store determines the actual transaction environment.**
2. [Billing](../artifacts/mobile/lib/billing.ts) configures the platform RevenueCat
   public SDK key with the authenticated Supabase UUID. Identity operations are
   serialised. After logout the SDK can have an anonymous ID until the next
   `logIn`. Do not use a tester email, a shared ID or a production UUID. Avoid
   any restore or payment while changing accounts. SDK updates trigger a check
   for the current account in [EntitlementsContext](../artifacts/mobile/context/EntitlementsContext.tsx).
3. Preview looks up exactly `owned_qa` in `offerings.all`. Only production
   with no explicit ID can use `current`. A configured miss fails closed.
   [Package selection](../artifacts/mobile/lib/upgrade-model.ts) requires one
   unambiguous package and product pair, matching offering attribution where
   present, `LIFETIME`, `NON_SUBSCRIPTION`, a null subscription period, positive
   price and a localised price string. The selector can accept `UNKNOWN` or
   `CONSUMABLE` product types. It cannot establish durability. Check both consoles.
4. The [controller](../artifacts/mobile/lib/entitlement-controller.ts) reconciles
   before checkout. Only verified, eligible Free access can buy. Unknown status,
   legacy access, ownership, overrides or outstanding verification block checkout.
   The SDK operation checks identity and the selected object again.
   [Local recovery](../artifacts/mobile/lib/purchase-recovery.ts) arms a
   backend-and-user-specific marker before purchase. It suppresses retries after
   uncertainty and survives an ordinary restart. It grants no rights and may
   disappear on reinstall. Cancellation and definite pre-payment failure release
   it. A successful call still needs server confirmation. Restore can operate
   without a sale offering. Never solve an uncertain charge by asking for another.
5. [Runtime](../supabase/functions/_shared/revenuecat-runtime.ts) verifies a mobile
   bearer with Auth `getUser` or checks [webhook authentication](../supabase/functions/revenuecat-webhook/auth.ts).
   [Reconciliation](../supabase/functions/_shared/revenuecat-reconciliation.ts) uses
   RevenueCat v1 `GET /subscribers/{UUID}`. It checks freshness, identity,
   allowlisted products, exactly one matching purchase timestamp and the actual
   Boolean `is_sandbox`. Project/app claims are checked when supplied. The
   webhook requires app and environment before claiming work. V1 may omit
   attribution, so key scope matters. Only canonical server access unlocks Owned.
   A timeout, stale result, ambiguous receipt or wrong environment must never
   become a grant or a guessed revocation. Preserve event deduplication, user
   leases and legacy recognition. Do not trust client assertions.
6. Installed `react-native-purchases` is 9.0.0 (also seen on both platforms in
   RevenueCat), hybrid common 15.0.0, Expo SDK 54 and React Native 0.81.5.
   [React Native 9.0.0](https://github.com/RevenueCat/react-native-purchases/releases/tag/9.0.0)
   moved to Play Billing 8. [RevenueCat Android](https://www.revenuecat.com/docs/getting-started/entitlements/android-products)
   supports non-consumables from native Android SDK 7.11.0. Select **Non-consumable**
   when adding the Google item to RevenueCat. Confirm the resolved Android SDK
   and billing dependency in the actual build. The app calls `purchasePackage`
   with RevenueCat managing completion. Do not consume, manually finish or enable
   multi-quantity. Verify acknowledgement, retention and restore on Play.
   Billing 8 cannot recover already consumed history from the store. Protect
   historic Claim Pack balances and server records.

## Which native architecture to use

**Option C selected, using the existing identifiers for final acceptance only.** Start
with offline fixtures and ordinary QA screens. Reserve the actual store products
for a small, named cohort on clean devices after every gate below. Keep one EAS
project and one RevenueCat project. No duplicate store apps are required by the
testing programmes. If production must share no customer namespace or the
following controls cannot be proven, defer live tests and use B with a separate
RevenueCat project. Separate identifiers alone leave project-wide risks intact.

| Decision | A · shared native IDs throughout | B · separate native QA apps and RevenueCat project | C · staged testing, same release IDs at acceptance |
| --- | --- | --- | --- |
| Safety and real charges | Simplest but unsafe today. [A Play test build can charge a normal account](https://developer.android.com/google/play/billing/test). TestFlight uses sandbox. | Strongest separation with independent store, auth, webhook and link configuration. A new Play listing still needs licence testers. | No store contact in fixture tests. Named testers only, test payment sheet required. Same Play risk as A at final gate. |
| Customer and receipt scope | Shared UUID namespace, SDK keys, store accounts, aliases and restore rules. QA backend alone cannot stop a transfer. | Distinct store receipts and RevenueCat customers if the project is separate. No direct proof of release-product restoration. | Fresh UUIDs and store accounts, restricted sandbox access, sandbox-specific transfer rule, clean installs and tested routing. Shared RevenueCat records remain possible. |
| Webhooks and revocations | Requires production-only and sandbox-only filters plus independent backend enforcement. Refunds share upstream store integrations. | Independent server notifications, credentials and destinations. Refunds exercise replica products. | Prove filter behaviour, transfers and refund delivery before release. Exercise actual products and voids. |
| Products and released builds | Real catalogue. An active Play option and a non-default offering can still be visible to older clients. Same-ID installs can replace the public app. | Separate SKUs, signing, redirects and review work. Cannot prove the exact live listing or old-client interaction. Can install alongside production. | Real catalogue only for final tests. Check old-client behaviour first. Never mix installs, auth callbacks or app data on the test device. |
| Development, effort and cost | Low setup, ongoing tester discipline. No extra listings. | High initial and recurring work across two platforms. Separate IDs, schemes, links, credentials and variants. A separate EAS project is optional. Additional builds and vendor usage may cost more. | Low recurring workload, moderate one-off profile and routing checks. Reuse credentials where appropriate. Normal build quotas, devices and any plan or Pub/Sub charges remain. |

No new membership or paid tier is assumed. Verify account limits and actual
costs before enabling anything. Existing product and legacy entitlement behaviour
on released 1.0.2 binaries still requires evidence. A source review of this
branch cannot prove what those binaries do with an additional offering.

### Why separation must precede testing

- RevenueCat [scopes App User IDs to the project](https://www.revenuecat.com/docs/customers/identifying-customers).
  One [customer can have both receipt environments](https://www.revenuecat.com/docs/test-and-launch/sandbox).
  Login aliases, a shared store account or restoring against a new UUID can
  move access before Supabase ever sees an event. A private-looking offering
  only controls selection. It provides no customer boundary or secret access.
- [Sandbox access](https://www.revenuecat.com/docs/projects/sandbox-access) can
  restrict grants to tester UUIDs. Transactions can still be recorded.
  [Restore behaviour](https://www.revenuecat.com/docs/projects/restore-behavior)
  also applies during purchases. A sandbox-specific **Keep with original App
  User ID** rule was set for identified testers in 9B. It does not prevent
  anonymous aliases. Use a unique store account per new identity and normal
  sign-in to the original Coverly account for recovery. A different sandbox
  rule does not certify the production transfer policy.
- [Filter webhooks by environment](https://www.revenuecat.com/docs/integrations/webhooks)
  at RevenueCat and enforce environment again at receipt verification.
  [Transfer events can omit environment](https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields#transfer).
  The current handler rejects these before reconciliation. Do not infer the
  missing field. Prove routing using approved test identities, verify both
  original and destination accounts on authoritative reads, and stop for a
  reviewed handling plan if routing, stale access or retries remain unsafe.
  Never send test traffic to production to prove its isolation.
- **Separate release blocker.** [Apple reviews IAPs in sandbox](https://developer.apple.com/help/app-review/before-submitting-for-review/configure-in-app-purchases).
  A production-bound build will reject such a receipt. A sandbox UUID allowlist
  may also exclude review. Before submission, approve and test a review-only
  route using dedicated credentials and isolated verification, or another
  documented safe solution. Do not switch a release to QA, trust a client flag,
  weaken production verification or grant live ownership to review receipts.

### Builds are different testing surfaces

| Build | Use and limits |
| --- | --- |
| Local development | Use fixtures for UI and errors. [Expo Go](https://docs.expo.dev/guides/in-app-purchases/) cannot validate native billing. A development-signed iOS app can use Apple sandbox. A matching Android build can be sideloaded by a licence tester. Neither is proof of store distribution. |
| EAS internal `preview` | [Current config](../artifacts/mobile/eas.json) uses preview variables, sandbox and gates on. Android APK can exercise Play under licence-test conditions. iOS uses internal provisioning, typically ad hoc with registered devices. Do not assume a signed ad hoc build provides TestFlight behaviour. No store-track AAB or TestFlight archive is produced by this profile. |
| TestFlight | Use a store-distribution iOS archive with preview backend, valid distribution signing, IAP capability and a unique build number. Restrict internal groups and automatic distribution. [TestFlight purchases use sandbox](https://developer.apple.com/documentation/storekit/testing-at-all-stages-of-development-with-xcode-and-the-sandbox). Use an internal-only upload where supported. Never submit a QA binary for public review. |
| Play internal track | Use a signed, QA-bound AAB with the correct upload key and Play App Signing, unique higher version code, narrowly scoped active track and opted-in licence accounts. Check the installed version. [Play serves the highest eligible version](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en). Never promote this binary. |
| Public production | Store-distribution production profile, remote versioning, auto-increment and production backend. Current `submit.production.android.track` is `internal`. Upload destination cannot change the compiled backend. Never use this profile for QA. |

The [EAS hook](../artifacts/mobile/scripts/verify-release-env.mjs) accepts only
`preview` and `production`, matched to the app environment. The least disruptive
future change is a dedicated store-distribution QA profile using the preview
environment, with a narrow hook mapping and rejection tests for any mismatch.
Require separate approval for that change. Keep existing profiles intact. Check
the [EAS distribution rules](https://docs.expo.dev/eas/json/), [TestFlight workflow](https://docs.expo.dev/submit/testflight/)
and [variant constraints](https://docs.expo.dev/build-reference/variants/).
Use separate devices or clean OS profiles, guard the shared `coverly` scheme and
`www.coverly.nz` links including auth verification and reset, verify redirects
and clear prior auth state. Disable updates for the test build or prove a
QA-only channel and compatible runtime with no production update path.

## Commercial configuration

**Confirmed model.** Free download, one property, unlimited manual inventory
and rooms, limited AI assistance. Owned is a single NZ$79.99 purchase with up
to five properties, unlimited manual inventory and rooms, fair-use AI scans
and replacement pricing, Claim Packs and restorable ownership. No subscription,
introductory price, consumable credit or top-up. Defer numeric limits to Batch 10.

**Identifiers created and verified.** The entitlement name is required by
the current code. Do not use the numeric Apple catalogue ID or a RevenueCat
internal product record ID in the mobile product fields.

| Field | Approved configuration |
| --- | --- |
| Apple product ID | `coverly_ios_owned` |
| Apple reference / customer display | `Coverly Owned One-Time Purchase` / **Coverly Owned** |
| Apple type | Non-consumable. Leave Family Sharing off pending a separate account-sharing decision. |
| Apple description (45 characters) | Pay once. Up to 5 properties and Claim Packs. |
| Google Play product ID | `coverly_owned` |
| Play purchase option | `buy-once` · one **Buy** option, backwards compatible, single quantity. No rent, discount, pre-order or offer. |
| Play name | **Coverly Owned** |
| Play description (165 characters) | Pay once for up to five properties, unlimited manual inventory and rooms, and Claim Packs. AI scans and replacement pricing are subject to fair use. No subscription. |
| Price | **NZ$79.99 once** in the New Zealand storefront on each platform. Check the final customer price after tax and rounding. Other territories need an explicit pricing decision. |
| RevenueCat entitlement | `coverly_owned` with both new store products only. No expiry, Plus, Family, Claim Pack or Test Store association. |
| RevenueCat offering | `owned_qa` (explicit, non-default). Later proposed release offering `owned_v1` (also explicit). Keep `Default` and `claim_pack` intact. |
| RevenueCat package | Standard Lifetime identifier `$rc_lifetime`, type `LIFETIME`. One Apple and one Play product selected for their respective apps in the same package. Use a literal dollar sign. |

**Suggested purchase screen copy**

> Know what you own, across up to five properties. Add as many rooms and items
> as you like by hand. Create Claim Packs when you need them. AI scans and
> replacement pricing are included, subject to fair use. Pay once, with no
> subscription. Already bought Coverly? Sign in to your original account and
> restore your purchase.

Show the store's `priceString` unchanged beside the purchase action and link to
fair-use terms. Explain that online features depend on service availability.
Do not promise unlimited processing or perpetual hosting.

### Permanent identifiers and pricing

- The two distinct IDs fit the client validators, the
  [Apple ID rules](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information)
  and [Play ID rules](https://developers.google.com/android-publisher/api-ref/rest/v3/monetization.onetimeproducts).
  [RevenueCat maps products per registered app](https://www.revenuecat.com/docs/offerings/products-overview).
  Separate IDs match Coverly's existing iOS naming and distinguish
  transactions when v1 attribution is absent. Names alone do not authenticate
  a store. Treat both
  product IDs, product type and purchase option ID as permanent. [Play product IDs](https://support.google.com/googleplay/android-developer/answer/1153481?hl=en)
  and Apple product IDs cannot be recycled after deletion. Never enable Family Sharing speculatively.
- The [first Play Buy option](https://support.google.com/googleplay/android-developer/answer/16430488?hl=en)
  is backwards compatible by default. Verify it explicitly. A draft or inactive
  option will not be returned. Do not append `:buy-once` to the Play SKU.
  Compare the actual SDK and v1 product strings before permitting checkout.
  Stop on a different shape. Do not loosen the selector.
- [Apple price points](https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/set-a-price-for-an-in-app-purchase)
  are discrete. Both stores now show the approved price for NZ. Check both
  device sheets before any payment. Stop if the final retail amount differs.
  Never substitute another tier or rely on automatic currency conversion.

## Configuration contract

### EAS and mobile

The [cloud inventory](https://expo.dev/accounts/coverly/projects/coverly/environment-variables)
was checked by name across environments and scopes. Presence does not confirm
values. All rows use full names below. Use separate EAS environment bindings.
Sharing a RevenueCat registration in A or C means the same platform public key
may be required. This is an explicit exception to the isolated-variant
recommendation in [mobile build readiness](mobile-build-readiness.md) and
requires a decision before use. Never share Supabase credentials between projects.

| Name | Observed | Intended preview / future release |
| --- | --- | --- |
| `EXPO_PUBLIC_APP_ENV` | Preview in cloud. Both in build profiles. | `preview` / `production` |
| `EXPO_PUBLIC_REVENUECAT_ENV` | Preview in cloud. Both in profiles. | `sandbox` / `production` |
| `EXPO_PUBLIC_BILLING_GATES_ENABLED` | Both cloud and profiles | `true` for both |
| `EXPO_PUBLIC_SUPABASE_URL` | Both | `https://vcddtypptyktdcfnkkia.supabase.co` / production origin only after release approval |
| `EXPO_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF` | Both | `vcddtypptyktdcfnkkia` / `jqijavrugjidqzbbgpag` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Both | Matching public publishable or anon client key. Check actual project pairing privately. |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | Both | Apple public SDK key for selected registration |
| `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY` | Both | Play public SDK key for selected registration |
| `EXPO_PUBLIC_REVENUECAT_PLUS_ENTITLEMENT_ID` | Both | `Coverly Plus` |
| `EXPO_PUBLIC_REVENUECAT_FAMILY_ENTITLEMENT_ID` | Both | `Coverly Family` |
| `EXPO_PUBLIC_REVENUECAT_OFFERING_ID` | Both | `owned_qa` / later `owned_v1`. Check existing use before replacement. |
| `EXPO_PUBLIC_REVENUECAT_OWNED_IOS_PRODUCT_ID` | **Absent** | `coverly_ios_owned` |
| `EXPO_PUBLIC_REVENUECAT_OWNED_ANDROID_PRODUCT_ID` | **Absent** | `coverly_owned` |
| `EXPO_PUBLIC_REVENUECAT_OWNED_PACKAGE_ID` | **Absent** | `$rc_lifetime` |
| `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL` | Both | Confirm live NZ legal pages and fair-use disclosures before wider testing |

Both platform keys and both product IDs are required by the release hook even
for a single-platform build. No mobile Owned entitlement variable exists.
The local environment file lacked the SDK, offering and product names. Avoid
silently bundling it into cloud builds. Verify resolved profile and cloud inputs
privately, including conflicting definitions. [Public Expo variables](https://docs.expo.dev/eas/environment-variables/)
are readable from a binary regardless of dashboard visibility. Test Store keys
will fail the platform key checks.

### Supabase QA only

| Server name | QA presence | Required configuration |
| --- | --- | --- |
| `REVENUECAT_EXPECTED_ENVIRONMENT` | **Absent** | `sandbox` in lowercase |
| `REVENUECAT_PROJECT_ID` | **Absent** | `proj860e69f4` for shared project |
| `REVENUECAT_ALLOWED_APP_IDS` | **Absent** | `app81a92db8bd,app9e904fc1b1` |
| `REVENUECAT_OWNED_PRODUCT_IDS` | **Absent** | `coverly_ios_owned,coverly_owned` |
| `REVENUECAT_SECRET_API_KEY` | Present | Verify server-only v1 read capability and project scope privately |
| `REVENUECAT_WEBHOOK_AUTHORIZATION` | Present | Independent QA secret. Configure the matching full Bearer header privately in RevenueCat. The handler adds the prefix for comparison. |
| `REVENUECAT_WEBHOOK_SIGNING_SECRET` | Absent, optional | Leave unset unless a compatible timestamped HMAC sender exists. Both checks apply if both are set. |
| `REVENUECAT_PLUS_ENTITLEMENT_IDS`, `REVENUECAT_FAMILY_ENTITLEMENT_IDS` | Both present | Preserve exact, disjoint legacy names from the inventory |
| `REVENUECAT_PLUS_PRODUCT_IDS`, `REVENUECAT_FAMILY_PRODUCT_IDS` | Both present | Keep each plan's verified Apple and Play identifiers. Check historical v1 base identifiers as well as plan-qualified IDs against approved fixtures before changing anything. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Both present | Platform-provided, matching QA project. Keep privileged key server-side. |

Lists are comma-separated. The four legacy lists must also be non-empty.
An alternative project needs its own verified registrations, scoped credentials
and valid legacy test mappings. Never fill required fields with invented IDs.
Do not reuse the production-linked Supabase CLI checkout. Use the verified
QA dashboard and [Edge secrets](https://supabase.com/docs/guides/functions/secrets)
or an isolated unlinked workspace with explicit QA ref. Review
[function authentication](https://supabase.com/docs/guides/functions/auth-headers).
Use private dashboard entry or a masked local process, with no secrets in chat,
screenshots, command arguments, source, client files, logs or shell history.
Verify presence and success status only. Setting the four missing names may
activate previously failing requests. Review pending retries before doing so.

## Batch 9D execution sequence

**Proposed only.** Each external change, build, submission, activation and
purchase needs its own explicit scope. Stop on drift or any uncertain identity.
The two configuration tables above are the exact inputs. Presence reflects
9A/9B observations, not a fresh 9C secret audit.

1. **Owner and operator — freeze the boundary.** Confirm existing internal and
   review users, old binaries, release-specific environment, store accounts,
   private credentials, EAS identity, queued retries, app links and update routes.
   Keep the 9B filters. Production v21 cannot enforce the new environment or
   ownership contract independently. Require a separately reviewed production
   guard and reviewer plan before broadening exposure. [App Review uses sandbox](https://developer.apple.com/help/app-review/before-submitting-for-review/configure-in-app-purchases).
   A production-bound reviewer cannot rely on the QA-only sandbox webhook or
   production receipt verification. Design isolated review access and verify it
   separately. Never relax production checks or route sandbox data to production.
2. **Owner — prepare identities before granting access.** Use separate fresh,
   non-admin QA Supabase accounts with verified login, no overrides, no purchases
   and a known Free baseline. Reserve another clean account for switching. Pair
   each with a clean NZ sandbox Apple account or a dedicated NZ Play account
   on an isolated device. Do not share store receipts or production logins.
   Review [Sandbox Testing Access](https://www.revenuecat.com/docs/projects/sandbox-access)
   impact on existing testers and reviewers before approving Allowed App User IDs
   only. Allowlist the signed-in QA UUIDs privately, including any separately
   approved reviewer identity. Verify denied IDs and avoid anonymous purchase
   attribution. Keep the sandbox restore override. The allowlist cannot prevent
   real Play charges or every alias.
3. **Operator — check QA and prepare local guards.** Reconfirm QA Edge versions,
   [four missing entries](#supabase-qa-only), legacy mappings, authentication,
   pending event effects and independent rollback. After approval apply only
   those four entries to QA, then validate authorised synthetic QA requests,
   replay protection and both receipt directions without touching production.
   Check downstream access and history, not just HTTP success.
4. **Operator with owner approval — isolate notifications.** Review each
   shared-app change separately using the [notification details](#notification-and-distribution-details)
   below. Require sandbox attribution, preserve existing tracking settings and
   verify delivery with approved QA fixtures. Stop if routing could affect
   live customers. Leave production Apple URLs and shared Play integration
   changes deferred until explicitly approved and isolated.
5. **Operator — bind preview only.** Apply and privately verify every
   [preview input](#eas-and-mobile) after routing checks. Preserve the literal
   dollar sign. Add a guarded store-distribution QA profile using the preview
   environment, iOS store archive and Android app bundle. Map only that explicit
   profile to preview in the pre-install hook. Reject production targets,
   incorrect products, package or offering and unknown profiles. Test profile
   resolution, signing, isolated updates, deep links and release hooks. Leave
   production, internal preview and global submission defaults unchanged.
6. **Owner plus operator — control distribution.** Obtain separate build and
   upload approval. Use internal-only TestFlight and a private Play internal
   track. Require Play licence testing **and** internal opt-in for the installing
   account. Check exact installed build, QA user, SDK identity, store and NZ
   storefront before opening checkout. Use the checklist below for prerequisites.
7. **Stop for activation and transaction decisions.** Capture genuine Apple
   metadata from an authorised build and confirm sandbox propagation. Do not
   submit for review. A Play draft cannot prove native lookup. Require a separate
   go/no-go on the shared listing before any activation, even for internal use.
   If exposure cannot be bounded, leave Play in Draft and reassess isolation.
   Only under separate transaction authority verify returned IDs, both device
   prices, test instrument, delivery, recovery, duplicate prevention, account
   switching, restore, refund and absence of production effects. The owner
   operates authenticated devices and purchase sheets.

### Notification and distribution details

The following work needs separate approval. Confirm the EAS UUID, signing,
resolved variables, update isolation, production protection and old-client
behaviour. Record previous settings for rollback. Keep all credentials, real
UUIDs, receipts and unredacted logs out of Git.

- **Accounts.** Follow Apple's [sandbox setup](https://developer.apple.com/help/app-store-connect/test-in-app-purchases/overview-of-testing-in-sandbox/).
  Use an NZ Sandbox Apple Account for controlled scenarios, distinct from the
  TestFlight invitation identity. Verify the active sandbox login on device.
  Play requires explicit licence tester selection and internal track access.
  Confirm the downloading and paying account match and real payments are off.
- **Store notifications.** Use the
   registered app's private [RevenueCat Apple notification URL](https://www.revenuecat.com/docs/platform-resources/server-notifications/apple-server-notifications)
   with V2 in Apple's sandbox field first. The same RevenueCat app endpoint is
   intended for both fields later, with separate production approval.
   [Apple falls back to the production URL](https://developer.apple.com/help/app-store-connect/configure-in-app-purchase-settings/enter-server-urls-for-app-store-server-notifications)
   when sandbox is blank. For [Google](https://www.revenuecat.com/docs/platform-resources/server-notifications/google-server-notifications)
   verify Pub/Sub permissions on the intended topic, connect RevenueCat,
   enable RTDN with subscriptions, voids **and all one-time products** and
   confirm delivery. Treat this as a shared-app change. Do not forward store
   payloads straight to the Supabase RevenueCat handler. Keep automatic
   tracking of unknown purchases unchanged. Verify store → RevenueCat →
   QA separately. Never send a test to the production URL.
- **QA server and mobile checks.** After explicit approval, enter missing QA
   settings privately and validate the existing key, bearer and legacy lists.
   First test wrong app, environment, stale data, unauthorised requests,
   missing identity and duplicate events with isolated fixtures. Then verify
   approved QA-only requests and downstream delivery. Do not infer success from
   a webhook transport response alone. Apply only the preview mobile values
   after routing is safe. Use `pnpm --filter @workspace/mobile run verify:env`
   with the intended environment, test the EAS hook and rerun the focused
   suites below. Check missing, malformed and cross-environment inputs.
- **Distribution.** Implement and review the
   QA profile change separately. Confirm current [Apple upload requirements](https://developer.apple.com/support/upcoming-requirements/)
   and [Google billing deadlines](https://developer.android.com/google/play/billing/deprecation-faq)
   against resolved binaries, target API, signing certificates, links, channels
   and tester access. At audit, [Apple required Xcode 26 and iOS SDK 26 or newer](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a/).
   Play lists 31 August 2027 as the standard release deadline for Billing 8. Check automatic TestFlight invites. Keep the old Play
   release paused until the correct QA AAB and tester list are ready. Approve
   track changes explicitly. Verify installed build, backend and account before
   opening any purchase sheet. Stop if Play presents a real payment instrument.
- **Transactions.** Test one account and device at a time before switching.
  Block release pending both platforms, reviewer routing and Batch 10 terms.

## Native acceptance checklist

Record separate iOS and Android outcomes for each applicable row. All native
checks below are **pending**. [Google test instruments](https://developer.android.com/google/play/billing/test)
include decline and slow payments. On iOS use supported sandbox controls or
StoreKit fixtures for scenarios the device cannot produce. Mark simulated
coverage separately and leave unproven native behaviour open.

- [ ] **Isolation.** Verify binary, app ID, QA backend, fresh account, store
  environment, offering and expected platform SKU. Verify no production-bound
  sandbox delivery using authorised redacted routing evidence. No real charge.
- [ ] **Free and price.** One property, unlimited manual rooms and inventory,
  limited AI. Missing configuration blocks sales while preserving Free and
  eligible recovery. NZD numeric 79.99, localised store text unchanged, system
  sheet agrees. No recurring term, intro price or top-up.
- [ ] **Successful purchase.** Exactly one transaction and one verified owner.
  Confirm `is_sandbox`, correct UUID, correct product, durable null expiry,
  acknowledgement on Play, five-property cap, Claim Packs and metered features.
  Reopen Account and Upgrade. Buy is unavailable.
- [ ] **Cancellation and decline.** Cancel before payment. Test a definite
  rejection separately. Neither grants ownership. A definitive failure permits
  retry. A decline with unclear status stays in verification.
- [ ] **Pending.** Exercise delayed approval and delayed refusal. No early
  unlock, repeat sale or assumed success. Confirm completed or rejected state.
- [ ] **Webhook delay.** Simulate late, duplicate and reordered delivery with
  fixtures, then check actual timing. Authoritative reconciliation can recover
  first. A delayed event cannot overwrite newer state or grant twice.
- [ ] **Double taps.** Rapid taps and concurrent controllers open one checkout.
  Retry verification never initiates another charge.
- [ ] **Interruption and restart.** Stop before the sheet returns and after
  store success but before server confirmation. Relaunch offline and online.
  Marker persists for that account. Retry, Restore or support resolves it safely.
- [ ] **Restore.** Same store and original Coverly login recover Owned without
  repurchase, including with the sale offering unavailable. Retry an outage.
- [ ] **Reinstall and cross-device.** Delete only the dedicated test app with
  approval. Recover without relying on the marker. Verify on a second device,
  then sign into the other platform using the same QA Coverly account.
  Recognition must come from server access. Cross-store receipt replay is
  unnecessary. Confirm Play retains the unconsumed item and prevents re-buy.
- [ ] **Account switch.** Switch before, during and after verification with
  two QA users. Verify no leaked access, stale callback, wrong marker or silent
  receipt transfer. Check both accounts and record any mixed-identity event.
- [ ] **Refund and revocation.** Use authorised [Apple sandbox refund testing](https://developer.apple.com/documentation/storekit/testing-refund-requests)
  and Play test refund **with revocation**. Verify [void notifications and lifecycle](https://developer.android.com/google/play/billing/lifecycle/one-time),
  RevenueCat state, webhook processing, canonical revocation and capabilities.
  Check refund-only differences and reversal where supported. No automatic
  repurchase, deletion of inventory or loss of separate valid entitlements.
- [ ] **Legacy and backwards compatibility.** Exercise Plus and Family monthly
  and annual fixtures, restoration, cancellation through paid-through date,
  expiry, Claim Pack balances and override access. No second-sale prompt.
  Verify old clients remain on their intended offerings and existing support
  procedures still work. Never use real customers as testers.

## Legacy transition and rollback

Keep existing product IDs, mappings, subscription groups, base plans,
`Default`, `claim_pack`, restoration and legacy processing intact through QA.
The new client should market Owned only to verified eligible Free users.
Preserve active Plus and Family benefits, historical rights and existing data.
Do not automatically convert subscriptions, cancel renewals, grant lifetime
access or ask users to pay twice. Explain renewal management and provide
support for account recovery. Only offer Owned after verified expiry, no
other paid access and no unresolved transaction.

Before any launch, test old clients against the new catalogue and the new
client against old entitlements. Release to a controlled audience using an
explicit release offering only after acceptance and review. Check store-side
subscription promotion and old paywalls separately. Removing a package from
an offering alone cannot stop direct store purchases or renewals.

- [Google base plan deactivation](https://support.google.com/googleplay/android-developer/answer/140504?hl=en)
  can stop new purchases while existing renewals continue. Consider only after
  adoption, support readiness, customer communication and specific approval.
- [Apple removal from sale](https://developer.apple.com/help/app-store-connect/manage-subscriptions/set-availability-for-an-auto-renewable-subscription)
  can also stop renewals. Keep Apple subscriptions available while legitimate
  renewals must continue. Any sunset requires a separate plan covering notice,
  paid periods, alternatives, support and review. Never use removal as a quick
  way to hide the paywall.

**Rollback.** First pause distribution and new sales through the approved
offering-specific control. Confirm the installed client fails closed on a
missing package and allow for cached offerings. Keep the products, entitlement,
restore, receipt verification and refund processing available for anyone who
paid. Quarantine misrouted events and preserve redacted evidence. Reconcile
affected users only with authority. Do not re-enable mixed webhook routing,
delete records, reverse the ledger repair or downgrade owners to a binary that
cannot recognise them. Escalate unresolved charges or transfers to support.
Any rollback write needs its own approval.

## Validation and responsibility

- **Completed locally in 9A.** 122 mobile tests passed across runtime-config,
  billing-identity, billing-entitlements, billing-errors-contract,
  ownership-reconciliation and upgrade-model. Another 37 passed in
  [server reconciliation](../supabase/functions/_shared/revenuecat-reconciliation.test.ts)
  and [webhook model](../supabase/functions/revenuecat-webhook/model.test.ts).
  Synthetic release-hook checks accepted the proposed IDs and a shared-ID
  alternative. They rejected Claim Pack, a missing package, missing offering
  and an unknown QA profile. This is fixture coverage only.
- **9C completed.** See the [current record](#batch-9c-verified-configuration).
  Further changes need separate approval. Codex can prepare guarded profiles,
  run fixtures, check configuration and inspect redacted test evidence.
- **Owner actions** — control access, secrets, tester accounts and store sheets,
  handle agreements and approve any shared routing, testing, activation,
  distribution and release decisions.
- **Done looks like** — both native products behave as durable one-time
  purchases, no production effects, restores and refunds proven, older apps
  and legitimate purchases protected, and every exception resolved in writing.
  Until then keep the purchase test and release gates closed.
