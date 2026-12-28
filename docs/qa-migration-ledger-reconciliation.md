# Coverly QA migration history reconciliation

**Batch 8B complete • 28 December 2026 • Coverly QA only**

QA records **38 of 39** canonical migrations. The only pending file is
`20260816215401_admin_signup_notifications.sql`. Keep automated pushes on hold
until a separate [notification deployment decision](admin-signup-notifications.md).
The procedure below is the historical record of a completed operation.
**Do not repeat the repairs.** The 31-row starting state no longer exists on QA.

## Hosted execution record

The operator used the approved [Batch 8A runbook](https://github.com/TheDeclinex/coverly-expo-app/commit/f8a0d607df09c7170a6ebe1be6a5879b12e108ab)
on `feature/coverly-ownership-refresh` with the unchanged Batch 7 migration tree.
The authenticated project lookup identified **Coverly QA** (`vcddtypptyktdcfnkkia`),
`ACTIVE_HEALTHY`, PostgreSQL 17.12.0.002. The isolated, unlinked workspace
used `npx supabase@2.114.0` and `db.vcddtypptyktdcfnkkia.supabase.co`
with `verify-full` and the validated Supabase Root 2021 CA. The initial login
failed before SQL. After the authorised retry in a fresh secure shell, all
preflight checks passed.

The operator confirmed external QA activity was paused. Checks found no
conflicting writes, scheduled work, prepared transactions or locks. Required
privileges were present and the ledger dependency checks passed. Both encrypted
DPAPI copies decrypted under the same Windows profile. Each matched the entire
live 31-row starting ledger. The copies and redacted evidence remain outside Git.

| Phase | First verified (UTC) | Action | Rows | Full ledger SHA-256 |
| --- | --- | --- | ---: | --- |
| 0 | 08:00:07 | Verified starting snapshot | 31 | `26e1811483fff7b58ba9902a8b4b4dfa7f5ab5763c5d7675b6bb13bbf9923559` |
| 1 | 08:02:11 | Recorded five September versions and kept the October aliases | 36 | `6a95809d1120a35d7a495a3230b90b482e2e2bbcf4403f5c81a8c91cfe84a47e` |
| 2 | 08:03:13 | Recorded seven verified historical versions | 43 | `350b0b27f3604f6d205ee407ef60c79e4f87d4beaefc1adc2d5faa3367bf783b` |
| 3 | 08:04:12 | Retired only the five October aliases | 38 | `4397e42508080cf2286631839b202d894ca9ff70bcb08f79ba21a2aa1a9be015` |

The initial list had 26 pairs, 13 local-only versions and five QA-only versions.
The final list had 38 pairs, one local-only version and no QA-only versions.
All 26 original canonical rows retained their full metadata. All 12 additions
matched the approved versions. Across 11 checks the 311-record catalogue
digest and scoped application data fingerprint stayed unchanged. All ten
invariants passed. The data fingerprint covers the checked application tables
in `public` and `private`. It does not cover Auth users or Storage payloads.

At 08:05:17 UTC the guarded `db push --dry-run --include-all` listed only
the pending notification migration. The final verification at 08:05:38 UTC
matched phase 3. The secure session closed at 08:05:39 UTC. Only migration
history changed. No migration SQL ran, no schema or application data changed,
and no live push, deployment, recovery operation or production access occurred.

## Batch 8A proposal before execution

The original assessment, mappings, preflight hashes and safeguards follow.

| Proposed change | Effect |
| --- | --- |
| Five timestamp pairs | Record five canonical September versions first and retire the October aliases last. |
| Seven earlier admin and analytics gaps | Record verified effects without replay. |
| Signup notifications | Keep pending for an independent deployment decision. |
| Recovery | Require an exact, restorable backup. Inverse CLI repair alone changes metadata. |

## Scope and provenance

- Branch `feature/coverly-ownership-refresh`, Batch 7 [`ecf6f9a`](https://github.com/TheDeclinex/coverly-expo-app/commit/ecf6f9a2672c4b3b126a383685861276b9f25c14).
  Migration tree `e0f5e355390e2128cb1962abb6b92fe8de073fde`.
- The [recovery audit](supabase-environment-promotion.md) at `0bfe609` found
  five ownership migrations and ten associated Edge Functions on QA. Batch 7
  changed mobile code, tests and documentation. The deployment sequences in
  the [accounting](fair-use-accounting.md) and [provider](provider-and-claim-controls.md)
  notes describe historical rollout order. Replaying those sequences on QA is unsafe.
  See [billing](billing-and-entitlements.md) for the outstanding integration work.
- The fresh management lookup returned **Coverly QA**, healthy PostgreSQL
  17.12, ref `vcddtypptyktdcfnkkia` and host `db.vcddtypptyktdcfnkkia.supabase.co`.
  Every QA request was explicitly targeted after checking that identity.
  SQL ran in read-only transactions. The migration API and database agreed.
  The function list showed 12 active functions, including the ten from the audit.
  The earlier source comparison is historical evidence.
- **Production is excluded.** The existing checkout's ignored CLI link still
  points to `jqijavrugjidqzbbgpag`. Leave it untouched. Never run these commands
  from the linked checkout or infer a database target from mobile settings.

## Pre-repair inventory and decisions

There was no change in versions or names since the audit. The first 26 match
through `20260726000000`, including the exact string `20260702999000`. Keep
those rows unchanged. Their complete metadata is covered by a separate digest.
This investigation does not claim independent source equivalence for all 26.

The last five QA rows contain one SQL string each. Each name and complete
SQL string matches its repository counterpart after CR removal and trimming
outer whitespace. SHA-256 below is over that normalised UTF-8 SQL.

| Canonical version | Retired QA version | Complete SQL SHA-256 |
| --- | --- | --- |
| `20260927190405` | `20261004044303` | `97f6832419d8fb00fd1a3449edef1f4d293b64a3e60af3f20b7513eaed9a1c38` |
| `20260927232224` | `20261004044306` | `f97872bef128f56182bd922825317b5878bf34393f497510f38af10d3ab144a4` |
| `20260928073851` | `20261004044310` | `c6f76f173b52e75237090c228b270e6410378d31071ba1a5d273ee6c4f250909` |
| `20260928180830` | `20261004044314` | `d2b5f7011139eedc23a4aed590f2780ffd084d1fabcfe6a1bbd19b294a382810` |
| `20260929070806` | `20261004044317` | `34fe907a4aa3d827ea8ca7afe08c2b233f08920ac1019e945b0e28b6174312ac` |

### Ownership effects verified in the final schema

| Canonical version | Evidence for recording the repository version and retiring its alias |
| --- | --- |
| `20260927190405` | Ownership projection, user FK, status and revocation checks, RLS and service-only writes. Eight access routines and their grants match the final chain. The next migration replaces the private resolver and table comment and extends the projection. |
| `20260927232224` | Three webhook lease/attempt columns, five ownership verification columns, private sync leases and verifications, identity sequence, user/time index, restricted ACLs and RLS. All five event/sync routines and the final resolver match. |
| `20260928073851` | Policy default and live settings, seven reservation columns, version 2 default, updated status check, removed feature checks, expiry index, private attempts and unique key match. Seven policy, accounting and allowance routines match. Four retired mutation RPCs remain inaccessible to app roles. No outstanding version 1 work or mismatched monthly reservation balances was found. The original release of reserved work is a one-off data operation. Never repeat it. |
| `20260928180830` | Refinement addition to the settings row, route limits, private jobs, runs and attempts, rate and active indexes, two service RPCs, RLS, table and token sequence restrictions match. The token policy reads only the caller's rows. Existing Claim Pack policies remain subject to the reduced table grants. |
| `20260929070806` | Both final analytics allowlists match, including all review keys and the added `ownership_flow` event and `ownership_action` property. Earlier check definitions would narrow these lists. |

### Eight earlier gaps

An applied history entry here attests to a verified final state. The original
executor, execution date and path for the seven historical gaps remain unknown.
The audit cannot prove delivery of past transient schema-cache notifications.
No durable difference requiring a schema fix was found for these seven.

| Repository version | Expected effects compared with QA | Decision |
| --- | --- | --- |
| `20260729000000` | `pg_trgm` in `extensions`, seven search and cursor indexes and seven exact admin functions covering overview v2, search, support, Claim Packs, events, files and preview. Owners, search paths, admin checks and execute grants match. | Record applied |
| `20260729010000` | Profile creation/ID index and `admin_list_users_page` signature, cursor logic, owner, definer configuration and grants match. | Record applied |
| `20260806000000` | Analytics table, ten columns, FK, PK, checks, four indexes, RLS and own-user insert predicate match. Authenticated has INSERT only. Service has the expected data privileges. Profile activity timestamp, partial index and throttled `touch_my_last_active` match. Later allowlists govern. | Record applied |
| `20260806010000` | Event/time/user index and all four visibility RPCs accounted for. The list, activity and recent-activity functions match this file. The overview matches its later replacement below. | Record applied |
| `20260806020000` | Exact `admin_get_analytics_metric_accounts` definition including admin authorisation, allowlist, cursor, bounds, empty search path and grants. | Record applied |
| `20260806030000` | Final `admin_get_usage_analytics` includes the monthly `purchase_completed` metric. Owner, security and grants match. Restoring the earlier overview would lose this metric. | Record applied |
| `20260809000000` | All three review events and the trigger, successful-scan-count and store-platform keys survive in the two September constraints. Replaying August would remove the ownership event and action. | Record applied |
| `20260816215401` | Neither `admin_notification_devices` nor `admin_notifications` exists. Their indexes, grants and RLS are absent. No enqueue function, signup trigger or `send-admin-notification` Edge Function. The shared private schema already exists independently. | **Leave pending** |

### Comparison method and limits

The disposable PostgreSQL 17.12 instance used repository SQL in order, skipping
only the notification migration, with empty Auth and Storage stand-ins and
matching public default grants. No customer data was loaded. The final
[read-only verification SQL](qa-migration-ledger-checks.sql) covers 311
comparison records. QA and the fixture produced the same digest
`db9b37e14e335b519b060cfc8a7cecd0b3ce3793a8dc1d43dd66b3534dc6bd71`.

- Forty routine definitions and forty ACLs matched. These include 14 historical
  functions, 22 ownership functions and four retired RPCs. No unexpected
  overload or procedure appeared. The 14 initial definition differences were
  entirely CRLF differences. Internal spaces and SQL literals were retained.
- Nineteen relations each contributed definition, ACL and column records.
  Also compared 78 constraints, 62 indexes, 25 policies, four application
  triggers, two sequence definitions, the private schema, extension and live
  policy JSON. Relevant trigger definitions include the property-limit guard.
  No custom ledger trigger, rule or inbound foreign key was found.
- These are scoped comparisons of existing definitions and present invariants.
  They do not reconstruct every past row transition or establish end-to-end
  store, notification, concurrency or user-isolation behaviour. Keep the
  commercial settings and all service configuration unchanged.

## Pre-repair snapshot and evidence to retain

A Windows CurrentUser DPAPI backup, `Coverly-QA-20261228-ledger.json.dpapi`,
is stored outside Git in the Coverly chat workspace. It contains **only**
the 31 history rows, including all statement arrays, names, original actor
metadata, idempotency keys and rollback arrays. The ordered JSON was encrypted
for export, decrypted in memory, protected for the Windows user and verified
after readback. It is 351,817 bytes before local encryption.

The exact snapshot query is

```sql
select jsonb_agg(to_jsonb(m) order by version)::text
from supabase_migrations.schema_migrations m;
```

Hash the raw UTF-8 text with no trailing newline. The complete digest must be
`26e1811483fff7b58ba9902a8b4b4dfa7f5ab5763c5d7675b6bb13bbf9923559`.
Keep the encrypted backup and a second protected copy accessible to the same
Windows user. DPAPI is tied to that profile. A new computer or lost profile
requires a fresh approved secure export. Never place the JSON, credentials
or actor metadata in source control, a ticket, console output or shell history.
Stop if the fresh preflight hash differs. A historical export cannot replace
a current snapshot after drift.

## Batch 8B operating procedure

**Archived after execution.** The checks and commands below refer to the
original maintenance window. The phase 0 digest intentionally rejects the
reconciled ledger. Never update that guard to replay this procedure.

### 1. Confirm authority and target

Obtain approval for exactly **12 additions and five removals** on Coverly QA.
Freeze concurrent migrations, CI/CD, application writes and workers for the
window. Confirm the planned recovery operator can unlock the backup. Keep the
original ledger and the preflight outputs outside Git. A missing privilege,
schema discrepancy or inability to freeze writers is a stop condition.

Before each remote action independently check the authenticated Supabase
project details for **Coverly QA**, the exact ref and direct database host
above, and healthy status. Use the connector's get-project operation with the
literal QA ref or the QA dashboard. Recheck the Edge Function list and ensure
`send-admin-notification` is absent. Stop if anything disagrees. The local
checks below also enforce a fixed hostname with verified TLS and the expected
phase-specific ledger digest. A database called `postgres` alone proves nothing.

Use a new PowerShell 7 session with Node 24, Git, a trusted npm cache and no
inherited PG connection, Supabase project, connection proxy, debug or credential
overrides. Use a trusted CA for the direct QA connection. If direct connectivity,
certificate validation or QA credentials are unavailable, stop. Do not switch to
a linked project, guessed pooler or weaker TLS. Check that the database role has the required history-table
privileges and can read the verification scope. Do not broaden its grants.

### 2. Prepare the isolated workspace

Run the following from a trusted machine. Only the migration files from the
reviewed commit are exported. The QA link is intentionally absent. Review the
two documentation files before copying checks into this workspace.

```powershell
$ErrorActionPreference = 'Stop'
$root = 'C:\Users\User\Documents\GitHub\coverly-expo-app'
$rev = 'ecf6f9a2672c4b3b126a383685861276b9f25c14'
if ((git -C $root rev-parse HEAD:supabase/migrations) -ne 'e0f5e355390e2128cb1962abb6b92fe8de073fde') { throw 'Source drift' }
if (git -C $root status --porcelain -- supabase/migrations) { throw 'Uncommitted migrations' }
$work = Join-Path $env:TEMP ('coverly-qa-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null
Set-Location -LiteralPath $work
git -C $root -c core.autocrlf=false archive --format=zip "--output=$work\source.zip" $rev supabase/migrations
if ($LASTEXITCODE) { throw 'Archive failed' }
Expand-Archive -LiteralPath source.zip -DestinationPath $work
Copy-Item -LiteralPath "$root\docs\qa-migration-ledger-checks.sql" -Destination checks.sql
if ((Get-ChildItem supabase/migrations/*.sql).Count -ne 39) { throw 'Inventory' }
if (Test-Path supabase/.temp) { throw 'Unexpected CLI state' }
npm.cmd install --prefix . --ignore-scripts --no-audit --no-fund --no-save pg@8.16.3
if ($LASTEXITCODE) { throw 'Client dependency' }
$env:SUPABASE_TELEMETRY_DISABLED = 'true'
$env:npm_config_offline = 'true'
$installed = npx.cmd --offline --yes supabase@2.114.0 --version
if ($LASTEXITCODE -or ($installed -join '').Trim() -ne '2.114.0') { throw 'CLI version' }
npx.cmd --offline --yes supabase@2.114.0 migration repair --help
npx.cmd --offline --yes supabase@2.114.0 migration list --help
npx.cmd --offline --yes supabase@2.114.0 db push --help
```

The pinned CLI must show `2.114.0`, positional versions, `--status`,
`--db-url`, `--workdir`, `--include-all` and `--dry-run` on the respective
commands. Here `--yes` belongs to npx before the package name. No Supabase
confirmation bypass is needed. Stop for a cold cache or version change and
revalidate separately. [Supabase repair semantics](https://supabase.com/docs/reference/cli/supabase-migration-repair)
describe adding or removing history rows. [The CLI v3 transition](https://supabase.com/changelog/supabase-cli-v3)
changes targeting defaults. Keep the tested v2 pin for this procedure.

### 3. Save this verification helper as `check.cjs` in the isolated workspace

The SQL file returns three result sets. The helper compares every original
row, aggregate fingerprints for each set of additions, final-state catalogue
evidence and absence checks. It stores a single aggregate data digest locally
on the first successful preflight. Keep that file unchanged through recovery.
Row hashes are computed inside PostgreSQL for ordinary public/private tables,
including partition leaves. No application rows are downloaded. Setting
`row_security=off` in this read-only session makes incomplete RLS-filtered reads
fail. It does not grant a bypass. A timeout or concurrent write requires review.
The helper covers the affected schema and application tables. It does not hash
Auth users, Storage payloads, platform internals or unrelated code.

```javascript
const fs = require('node:fs')
const { createHash } = require('node:crypto')
const { Client } = require('pg')
const sha = s => createHash('sha256').update(s).digest('hex')
const host = 'db.vcddtypptyktdcfnkkia.supabase.co'
const pin = '26e1811483fff7b58ba9902a8b4b4dfa7f5ab5763c5d7675b6bb13bbf9923559'
const phase = process.argv[2]
const check = (ok, label) => { if (!ok) throw Error(label) }
const db = new Client({
  host, port: 5432, user: 'postgres', database: 'postgres',
  password: process.env.PGPASSWORD, connectionTimeoutMillis: 15000,
  ssl: { ca: fs.readFileSync(process.env.PGSSLROOTCERT), rejectUnauthorized: true, servername: host }
})
async function run() {
  check(['0','1','2','3'].includes(phase), 'phase')
  await db.connect()
  const batches = await db.query(fs.readFileSync('checks.sql','utf8'))
  const [m, flags, cat] = batches.filter(x => x.command === 'SELECT').map(x => x.rows[0])
  check(+m.n === [31,36,43,38][phase], 'count')
  check(m.base_hash === '0180ce71d511304491550aec7cbc65e1aa0c157ffb5bfc3bc7757a2ac1b5c705', 'prefix')
  check(m.october_hash === (phase === '3' ? null :
    '245a417234e9d19cd3e9102775cdc057ffc713d2839cf561426723d0c9e24bc6'), 'October')
  const additions = 'cc8fb75a0a3f49fad658286b6d1a9cccc5b2302ea6befbe775cdc717a61d229c'
  check(m.added_hash === [null,'d41542360becae53f585b1d1cadb4ae7dfc329816015e0e76400379acf1b13ca',
    additions,additions][phase], 'canonical rows')
  check(phase !== '0' || m.full_hash === pin, 'starting snapshot')
  check(Object.keys(flags).length === 10 &&
    Object.entries(flags).every(([k,x]) => +x === (k === 'guarded' ? 1 : 0)), 'invariants')
  check(+cat.checks === 311 && cat.digest ===
    'db9b37e14e335b519b060cfc8a7cecd0b3ce3793a8dc1d43dd66b3534dc6bd71', 'catalogue')
  const rows = async sql => (await db.query(sql)).rows
  await db.query('begin isolation level repeatable read read only')
  await db.query("set local statement_timeout='30s'")
  await db.query("set local timezone='UTC'")
  await db.query("set local row_security=off")
  const totals = []
  const tables = await rows(`select n.nspname as ns, c.relname as name
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname in ('public','private') and c.relkind in ('r','p')
    order by 1,2`)
  for (const { ns, name } of tables) {
    check(/^[a-z_][a-z0-9_]*$/.test(name), 'table identifier')
    const [x] = await rows(`select count(*) n,encode(sha256(convert_to(
      coalesce(string_agg(h,'' order by h collate "C"),''),'UTF8')),'hex') h
      from (select encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') h
        from only "${ns}"."${name}" t) x`)
    totals.push([ns,name,x.n,x.h])
  }
  await db.query('rollback')
  const data = sha(JSON.stringify(totals))
  if (phase === '0' && !fs.existsSync('before.sha256'))
    fs.writeFileSync('before.sha256', data, { flag: 'wx' })
  check(data === fs.readFileSync('before.sha256','utf8'), 'application data')
  console.log('Verified', phase, m.n, m.full_hash, cat.digest, data)
}
run().catch(e => {
  console.error('STOP', e.code || 'verification failed')
  process.exitCode = 1
}).finally(() => db.end())
```

### 4. Verify the snapshot and inventory

The fresh phase 0 digest covers every field in the backup, so an identical
current digest verifies the snapshot is current. If it differs, stop and take
a new protected export for separate review. Use the same Windows profile.
Keep the direct database password out of files, URLs, arguments and transcripts.
Run only the supplied command arrays. The CLI and verifier both use the direct
QA endpoint. The CLI may describe even a loopback URL as a remote connection.

```powershell
$snapshot = Join-Path $env:USERPROFILE 'Documents\ChatGPT\Coverly - Home & Contents App\Coverly-QA-20261228-ledger.json.dpapi'
$pin = '26e1811483fff7b58ba9902a8b4b4dfa7f5ab5763c5d7675b6bb13bbf9923559'
function Test-LedgerBackup {
  $buf = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes($snapshot), $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
  try {
    if ([Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($buf)) -ne $pin) { throw 'Backup mismatch' }
    if (([Text.Encoding]::UTF8.GetString($buf) | ConvertFrom-Json).Count -ne 31) { throw 'Backup count' }
  } finally { [Array]::Clear($buf,0,$buf.Length) }
}
Test-LedgerBackup
$ref = 'vcddtypptyktdcfnkkia'
$uri = "postgresql://postgres@db.$ref.supabase.co:5432/postgres?sslmode=verify-full"
$env:PGSSLROOTCERT = (Resolve-Path -LiteralPath (Read-Host 'Path to approved QA CA certificate')).Path
$qaPassword = Read-Host 'QA database password' -AsSecureString
function Assert-CoverlyQA {
  if ((Get-Location).Path -ne $work -or (Test-Path supabase/.temp/project-ref) -or
      (Test-Path supabase/.temp/linked-project.json) -or $ref -cne 'vcddtypptyktdcfnkkia' -or
      $uri -cne 'postgresql://postgres@db.vcddtypptyktdcfnkkia.supabase.co:5432/postgres?sslmode=verify-full') {
    throw 'Unverified QA target'
  }
  Test-LedgerBackup
}
function Test-QAPhase([int]$Phase) {
  Assert-CoverlyQA
  try {
    $env:PGPASSWORD = [Net.NetworkCredential]::new('', $qaPassword).Password
    node check.cjs $Phase
    if ($LASTEXITCODE) { throw "Stop at phase $Phase" }
  } finally { $env:PGPASSWORD = $null }
}
function Invoke-QAHistory([int]$Phase, [string[]]$Command) {
  Test-QAPhase $Phase
  Assert-CoverlyQA
  try {
    $env:PGPASSWORD = [Net.NetworkCredential]::new('', $qaPassword).Password
    npx.cmd --offline --yes supabase@2.114.0 @Command --db-url $uri
    if ($LASTEXITCODE) { throw 'Stop. Re-inventory before any retry.' }
  } finally { $env:PGPASSWORD = $null }
}
$owned = '20260927190405 20260927232224 20260928073851 20260928180830 20260929070806' -split ' '
$older = '20260729000000 20260729010000 20260806000000 20260806010000 20260806020000 20260806030000 20260809000000' -split ' '
$aliases = '20261004044303 20261004044306 20261004044310 20261004044314 20261004044317' -split ' '
Invoke-QAHistory 0 @('migration','list')
# Expect 26 pairs, 13 local-only and 5 remote-only versions. Stop for any other list.
```

Check that the 13 local-only entries are exactly the seven historical versions,
the outstanding notification version and five September versions. The five
remote-only entries must be precisely the October aliases. Confirm the SQL
invariant output has one enforced settings row and zero for all other flags.
Confirm access to the encrypted backup before proceeding.

### 5. Repair history only, after approval

Execute one phase at a time. Save the verified result of each checkpoint. An
error, timeout, unexpected prompt or guard failure stops the sequence. Each
command is a distinct operation. Do not assume an interrupted operation made
no changes. Do not replay SQL or invoke a migration runner.

```powershell
# 1. Keep October rows available while adding their canonical replacements.
Invoke-QAHistory 0 (@('migration','repair','--status','applied') + $owned)
Test-QAPhase 1
# 2. Add only the seven verified historical versions.
Invoke-QAHistory 1 (@('migration','repair','--status','applied') + $older)
Test-QAPhase 2
# 3. Remove only the five duplicate October records.
Invoke-QAHistory 2 (@('migration','repair','--status','reverted') + $aliases)
Test-QAPhase 3
```

| Phase | Rows | Expected result |
| --- | ---: | --- |
| 0 | 31 | Frozen 26-row prefix and five exact October entries |
| 1 | 36 | Five canonical September rows added, October retained |
| 2 | 43 | All seven historical gaps recorded, both sets of ownership timestamps temporarily present |
| 3 | 38 | Only the immutable prefix, seven historical entries and five canonical ownership entries |

The CLI reads the local SQL files to populate history. It does not run their
contents during repair. Newly recorded rows have the canonical names and
statement arrays. A `reverted` repair removes a history row without undoing
schema changes. Adding replacements first avoids an ownership history gap.
Never use a bare repair, wildcard, reset, squash, `migration up` or real push.

### 6. Verify and close

```powershell
Invoke-QAHistory 3 @('migration','list')
Invoke-QAHistory 3 @('db','push','--dry-run','--include-all')
Test-QAPhase 3
$qaPassword.Dispose()
```

Expected ledger = all 39 canonical files except
`20260816215401_admin_signup_notifications.sql`. The 38 effective versions are
paired by the list command, with one local-only row and no remote-only row.
Require all preflight invariants, the same 311-record catalogue digest and the
same application data digest. Record the final full ledger digest, operator,
UTC time, version lists and redacted outputs. Preserve recovery material until
the change window is signed off. Close the dedicated shell in all cases.

If any check fails, close the shell to clear the password and handle recovery
in a new validated session. Retain the original data digest and workspace.

**The full dry run must offer only the notification migration.** In the local
rehearsal, `db push --dry-run` without `--include-all` failed with
`LegacyDbPushMissingRemoteError` because this is an older gap. Only the
`--include-all` dry run ran on QA. Any existing ownership, analytics or admin change in the plan is
a stop condition. Never remove `--dry-run` or accept a suggestion to perform
a real push. Keep automated pushes on hold until the separate notification
decision. The [notification guide](admin-signup-notifications.md) covers
the tables, queue trigger, Edge Function, webhook, device registration and
tests. No part of that deployment is included in this repair.

## Failure handling and recovery

Stop writers and release jobs. Keep the last verified output, identify the QA
project afresh and run the read-only queries again. Compare exact versions,
names and row hashes to the snapshot and proposed rows. Prefer finishing a
known phase under approval. Never blindly retry, remove the original 26, or
declare success on row count alone. A partial set, third-party change, unknown
failure or application difference requires a new recovery plan. An application
difference cannot be fixed with ledger repair.

**Before the October removals**, a separately authorised rollback from a known
phase can use the guarded inverse commands below. From phase 2 first remove the
seven additions, verify phase 1, then remove the five additions. From phase 1
use only the last pair. Require the original full hash at phase 0.

```powershell
Invoke-QAHistory 2 (@('migration','repair','--status','reverted') + $older)
Test-QAPhase 1
Invoke-QAHistory 1 (@('migration','repair','--status','reverted') + $owned)
Test-QAPhase 0
```

**After the October removals**, preserve the 38 canonical records while
preparing recovery. The first choice is to keep the verified forward result.
If a complete reversal is necessary, obtain separate approval for exact
metadata recovery with the database owner. Recreate the five aliases in a
new, unlinked temporary folder using only the five corresponding source files
with their October filenames. This does not rename any file in Git.

```powershell
New-Item -ItemType Directory -Path restore/supabase/migrations | Out-Null
for ($i=0; $i -lt 5; $i++) {
  $f = @(Get-ChildItem "supabase/migrations/$($owned[$i])_*.sql")
  if ($f.Count -ne 1) { throw 'Bad alias mapping' }
  $dest = $aliases[$i] + $f[0].Name.Substring(14)
  Copy-Item -LiteralPath $f[0].FullName -Destination "restore/supabase/migrations/$dest"
}
if (Test-Path restore/supabase/.temp) { throw 'Unexpected CLI state' }
Invoke-QAHistory 3 (@('migration','repair','--workdir','restore','--status','applied') + $aliases)
```

The CLI reconstructs the five identifiers and names, but splits the SQL into
38, 20, 33, 25 and 3 statements and loses the original actor values. The
October digest will intentionally fail until exact restoration. CLI repair
alone cannot restore those metadata fields. Keep operations frozen.

Emergency recovery is **outside the proposed Batch 8B authority**. The
database owner must approve and supervise any direct metadata restoration.
Verify the 43-row set, unchanged prefix and canonical additions, and the five
recreated name/statement arrays against the five canonical equivalents. Bind
the verified original JSON as parameter `$1` in a trusted PostgreSQL client
without logging it. In a single transaction lock only the history table with
`ACCESS EXCLUSIVE NOWAIT`, recheck the state and use the following bounded
restore. No recorded SQL string is ever executed.

```sql
with snapshot as (
  select * from jsonb_populate_recordset(null::supabase_migrations.schema_migrations,$1::jsonb)
)
update supabase_migrations.schema_migrations as m
set (statements,created_by,idempotency_key,rollback) =
    (s.statements,s.created_by,s.idempotency_key,s.rollback)
from snapshot as s
where m.version=s.version and m.name=s.name
  and m.version in ('20261004044303','20261004044306','20261004044310','20261004044314','20261004044317');
```

Require exactly five affected rows and the original October digest
`245a417234e9d19cd3e9102775cdc057ffc713d2839cf561426723d0c9e24bc6`.
Re-run the ledger SELECT inside the transaction, without the surrounding
transaction controls. Roll back on any mismatch. Commit only that authorised
recovery, verify phase 2, then follow the pre-removal rollback. Verify the
complete original snapshot digest, application digest, catalogue and list.
If direct recovery is unavailable, involve Supabase support before removing
any canonical entries. Never reload unrelated schemas or customer data.

## Local rehearsal record

Two forward passes used a password-protected loopback-only PostgreSQL 17.12
fixture with 31 synthetic history rows and a separate 38-migration reference
schema. The test used the actual pinned npx CLI, copied migrations, a
password-free URL and an ephemeral password via the process environment.
The helper was exercised with loopback transport and synthetic starting hashes.
A deliberately incorrect phase was rejected. The second pass verified the
catalogue and application data fingerprints at each checkpoint and after
the dry run. Hosted TLS, privileges, network reachability and concurrent
activity were checked separately during the QA maintenance window.

The first inverse repair experiment restored the original version/name list and
removed the 12 additions. It failed the full metadata comparison as expected.
The parameterised five-row restoration then recovered the complete synthetic
31-row digest. A second reversal tested the recommended order. It restored
the five alias rows, recovered their exact metadata while all replacements
remained in place, verified 43 rows, then verified 36 and finally the original
31 with identical application fingerprints. The QA export was verified
separately and was never imported into the test database.

## Batch 8B approval boundary

The three approved forward calls in step 5 on `vcddtypptyktdcfnkkia`,
their verification and the dry run are complete. That approval is closed.
It excluded emergency restoration, live database pushes, notification
deployment, production access and configuration changes. Any further
operation, including recovery writes, requires separate approval.
