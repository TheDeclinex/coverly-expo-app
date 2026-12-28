# Supabase environment promotion

Coverly uses two hosted Supabase projects:

| Environment | Project ref |
| --- | --- |
| QA / development / preview | `vcddtypptyktdcfnkkia` |
| Production | `jqijavrugjidqzbbgpag` |

Production is never a development target. Confirm the project name and ref
before every remote write.

## QA migration history, 28 December 2026

[Batch 8B](qa-migration-ledger-reconciliation.md) reconciled the QA ledger from
31 to 38 rows without replaying SQL. All 38 versions match the repository.
The only remaining gap is `20260816215401_admin_signup_notifications.sql`.
Keep automated pushes on hold pending a separate [notification decision](admin-signup-notifications.md).
The history repair did not deploy any schema or Edge Function.

## QA ownership audit before reconciliation, 28 December 2026

The checkout's ignored `supabase/.temp/project-ref` still pointed to **production**
at audit. Local mobile settings are independent of the CLI link. For future
authorised QA work use an isolated working directory, verify the target and use
`npx supabase` with explicit QA targeting where supported. Never copy the
production link into a QA workspace.

The read-only audit at `0bfe609` found 39 repository migrations and 31 QA
rows. The first 26 versions and names match through `20260726000000`.
All five October statements match the following repository SQL after
normalising line endings and outer whitespace. All 22 final ownership function
bodies matched the checkout.

| Repository version | Retired QA version | Change |
| --- | --- | --- |
| 20260927190405 | 20261004044303 | Durable ownership access |
| 20260927232224 | 20261004044306 | RevenueCat reconciliation |
| 20260928073851 | 20261004044310 | Fair-use accounting |
| 20260928180830 | 20261004044314 | Provider and claim controls |
| 20260929070806 | 20261004044317 | Ownership analytics |

Eight earlier versions had no QA ledger row at audit.

| Repository version | Evidence in QA |
| --- | --- |
| 20260729000000 | Admin list RPCs, indexes and pg_trgm present |
| 20260729010000 | Directory pagination RPC and index present |
| 20260806000000 | Analytics table, indexes, self-insert policy, activity column and RPC present |
| 20260806010000 | Visibility RPCs and analytics index present, overview updated later |
| 20260806020000 | Analytics drilldown RPC present |
| 20260806030000 | Final completed-purchase analytics function body matches |
| 20260809000000 | Review event keys preserved by the later ownership constraints |
| 20260816215401 | Admin notification tables, indexes, enqueue function and trigger absent |

Batch 8A verified the first seven end states, including grants and superseding
definitions. This evidence does not establish how they were originally applied.
Batch 8B recorded all seven without replay. Replaying the review migration could
remove ownership events. Never mark the absent notification migration applied.
Its separate `send-admin-notification` Edge Function also remained absent.

The ten ownership-related QA functions were active with matching source and JWT
settings on 28 December after deployment on 4 October. The two billing endpoints
are `revenuecat-webhook` and `reconcile-revenuecat-purchases`. The others are
`scan-room-photo`, `replacement-price-search`, `replacement-refinement-v2`,
`replacement-search-refine` (disabled compatibility route), `voice-describe`,
`voice-command`, `barcode-verify` and `generate-claim-pack`.

QA enforced the provisional monthly settings. Ownership and accounting mutations
were protected, storage buckets private and property creation guarded. The new
verification, provider-attempt and ownership funnel records were empty. Real
purchases, cross-user isolation and concurrent PostgreSQL operations remain
untested. Review historic broad inventory grants and Supabase advisor warnings
before release. Batch 7 changes mobile code and documentation only.

## Reconstruct a clean project

The executable migration history is in `supabase/migrations`. It starts with
an architecture-only baseline reconstructed from Production and contains no
Production user, inventory, Auth-user, or Storage-object data.

For a genuinely empty, separately approved test project, validate the complete
chain in order. Do not use this clean-project procedure on either hosted project.

The two SQL files in `supabase/legacy` are historical manual snippets. They are
not executable migrations; their policy intent is represented by the baseline.

## Function authentication

`supabase/config.toml` is the source of truth for each Function's `verify_jwt`
setting. User-facing Functions also validate the caller in their handler where
implemented. Webhooks intentionally have platform JWT verification disabled
and must validate their provider-specific secrets.

## Required server configuration

Configure values through `supabase secrets set` or the Dashboard. Never commit
values.

- `OPENAI_API_KEY`
- `SERPER_API_KEY`
- `REVENUECAT_WEBHOOK_AUTHORIZATION`
- `REVENUECAT_SECRET_API_KEY`
- `REVENUECAT_EXPECTED_ENVIRONMENT` (sandbox for QA)
- `REVENUECAT_PROJECT_ID`
- `REVENUECAT_ALLOWED_APP_IDS`
- `REVENUECAT_OWNED_PRODUCT_IDS`
- `REVENUECAT_PLUS_ENTITLEMENT_IDS`
- `REVENUECAT_FAMILY_ENTITLEMENT_IDS`
- `REVENUECAT_PLUS_PRODUCT_IDS`
- `REVENUECAT_FAMILY_PRODUCT_IDS`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- One claim-pack email provider: `RESEND_API_KEY` or `POSTMARK_SERVER_TOKEN`
- Optional: `COVERLY_EMAIL_FROM`, `UPCITEMDB_KEY`, and model override variables

Supabase automatically supplies its URL, anon key, service-role key, and
database connection variables to hosted Edge Functions.

Auth SMTP credentials are configured in Supabase Auth, not Edge Function
secrets. The branded confirmation and reset templates are in
`docs/auth-email-templates`.

## Application environments

- Hosted development and preview use `vcddtypptyktdcfnkkia`. Local development may use loopback.
- Production uses `jqijavrugjidqzbbgpag`.
- Preview uses `EXPO_PUBLIC_REVENUECAT_ENV=sandbox`.
- Production uses `EXPO_PUBLIC_REVENUECAT_ENV=production`.
- Never treat an SDK key or sandbox flag as proof of native store isolation.

See [mobile build readiness](mobile-build-readiness.md) for runtime pins,
automatic build validation and the open native identity decision. See
[billing and entitlements](billing-and-entitlements.md) for missing QA settings
and native purchase acceptance criteria.

## Done looks like

- A clean project accepts the complete migration chain in order.
- The four private buckets and Storage policies exist without copied files.
- All source-controlled Functions are active with the configured JWT mode.
- Hosted development and preview resolve to QA and production remains unchanged.
- Cross-user database and Storage isolation tests pass.

## Do not change

- Do not run linked writes until `supabase/.temp/project-ref` has been checked.
- Do not copy Production user data or Storage objects into QA.
- Do not expose service-role keys to Expo.
- Do not place Stripe Checkout in native purchase flows.
