# Cloudflare watershed migration

This is the isolated Cloudflare shadow replica for the existing Meshtastic watershed system. Vercel and Neon remain the production primary. This release does not update or reboot a radio, replace a dashboard, change a rating curve, send replica-generated emails, or retire a service.

## Deployed resources

| Resource | Identity |
| --- | --- |
| Worker | `cces-watershed-ingest` |
| Health | <https://cces-watershed-ingest.raspy-lake-a7f4.workers.dev/health> |
| Public D1 comparison API | <https://cces-watershed-ingest.raspy-lake-a7f4.workers.dev/api/watershed-readings?hours=24> |
| Dedicated D1 database | `cces-watersheds` / `63994aa2-c701-433c-8321-d2ea62564a04` |
| Source Neon project | `MeshtasticDB` / `bold-darkness-87270381` |
| Source branch / database | `main` / `moab_watersheds` |
| Existing ingest | <https://meshtastic-ecru.vercel.app/api/ingest> |
| Existing dashboard | <https://seutahwatersheds.vercel.app/> |
| Source baseline commit | `15a7d4ac813f1a777f0cd0084df11165dcccb88a` |
| Independent writer test Worker | `cces-watershed-native-staging` |
| Writer test health | <https://cces-watershed-native-staging.raspy-lake-a7f4.workers.dev/health> |
| Isolated writer test D1 | `cces-watersheds-native-test` / `7f48067f-accd-4d7e-8b6c-3e165d453862` |

The earlier `cces-watershed-ingest-staging` and `cces-moab-staging` resources are retained. Existing `cces-monitor`, `cces-monitor-ingest`, `cces-mesh-remote`, firmware KV storage, and the alert scheduler are separate resources. The existing Cloudflare alert scheduler was verified live with HTTP 200, two consecutive successful runs and no current error during this migration. Its existing production alert flow remains active.

## What the replica preserves

`schema.sql` and `catalog.json` describe all 20 base tables in the source watershed database. `telemetry_readings` is a view over `creek_observations`, not a second telemetry copy. Primary keys, supported unique indexes, JSON contents, packet IDs, original source IDs, station assignments, temperature zero values, boolean fields, and UTC timestamp microseconds survive import. Historical observations with 1970 sensor dates remain in the archive. SQL constraints are translated to SQLite; the PostgreSQL GIN index is omitted. This schema is a replica schema, not a claim of compatibility with every PostgreSQL application query.

The transfer includes telemetry, current station rating curves, calibration measurements, manual discharge records, water quality, QA/QC, control state, the deletion archive, alert rules/deliveries and email verification records. Sensitive records are reachable only through the migration authentication key. The public comparison endpoint uses the repository's stricter public-station policy, including private Moab, and never returns raw packets or subscriber data. It returns 503 until baseline verification completes. Owner/private station APIs and the full dashboard have not been cut over.

The source Neon project also contains other databases, including the legacy archive and CatMate. Those are not retired by this watershed replica.

## Build and verify

```sh
node cloudflare/watersheds/build.mjs
node --test cloudflare/watersheds/worker.test.mjs cloudflare/watersheds/native.test.mjs tests/emergency-telemetry-backup.test.mjs
(cd cloudflare/watersheds && python3 transfer_test.py)
```

No bundler or extra package is required. Use Node 24 or another Node version supporting `node:sqlite` for tests. The build produces `dist/worker.mjs` (replica/bridge) and `dist/native.mjs` (independent staging writer); `dist/` is generated and ignored. The combined command runs 22 JavaScript tests, and the Python command runs three transfer-verifier tests. They cover identity-preserving replay, exact JSON and zero values, invalid input, authentication, private station filtering, pH, calibrated discharge, transactional batch rollback, ID allocation, streaming request bounds, unchanged-row write suppression, pause behavior and production-compatible packet hashes. Live checks additionally exercise deployed Workers and D1.

## Independent D1 writer: isolated acceptance stage

`native.js` implements `/api/ingest` directly against D1. Its bundle has no Vercel or Neon networking code, connection string, provider configuration or email sender. It uses the same `lib/ingest-packet.js` validation and normalization as the existing Vercel handler; those functions were extracted without changing their production logic. `http.js` provides shared constant-time key checks and streaming body limits.

The separate test database contains copied station metadata and **synthetic test observations**, not production history. Its ingest key is a separate staging-only secret; it is not the Heltec's production key. The endpoint rejects writes unless `NATIVE_STAGING_ONLY=true`. It deliberately has no public readings, owner interface, or migration import/export routes. Its health response explicitly says `production_ready: false`.

Packet storage validates the entire batch first, then commits its observations and durable alert work in one D1 transaction. A materialized ID starting point supports all 64 packets in one atomic batch with two statements. Encoding the normalized rows in one JSON parameter stays within D1's per-query binding limit. A durable sequence stays above imported source IDs and prevents reuse after deleting the newest row. Packet IDs match production, including `mx2501:<node>:<packet>` for pH. Archived packet identities are skipped on replay. MX2501 temperature is retained but does not enter the existing MX2001 temperature-alert queue. Storage failure returns 503, so the gateway must retry the same packet; failed storage is never acknowledged as successful.

The existing `?control=cc01` GET, applied-state report and sensor-event request formats are implemented against the test D1, with header authentication and event deduplication. These are isolated acceptance checks, not delivered changes to a field node. Automatic-DM scheduling, mesh remote control, OTA, and existing firmware KV storage remain on their current services.

Deploy `dist/native.mjs` to **only** `cces-watershed-native-staging`, using `native.mjs` as its module entry point, compatibility date `2026-12-01`, D1 binding `DB` to the isolated test UUID above, `NATIVE_STAGING_ONLY=true`, and a dedicated secret `INGEST_KEY`. Initialize this empty test database with `schema.sql`, `native-schema.sql`, copied station rows, and a singleton `cc01_gateway_control` row. Never bind this acceptance Worker to the replica or a production database.

`native-acceptance.js` exercises the deployed runtime and actual D1 transactions when `RUN_NATIVE_ACCEPTANCE=true`. In that explicit validation mode only, a health request starts the one-time suite in `waitUntil`; its scheduled handler can also run it. It resets observations **in the dedicated test database only**, then tests authentication, invalid mixed batches, imported ID ranges, raw/zero/radio preservation, replay, 64-packet batches, oversize rejection, independent pH identity, logger MAC rejection, retired stations, control reports/events, real transactional rollback, deleted-packet suppression, ID non-reuse, concurrent retries and durable alert work. It makes zero outbound HTTP requests. The local suite also checks that this acceptance run fits within 50 D1 statements.

Receipts are stored in `native_acceptance_runs` as a version, success flag, check names and completion time. A successful version is skipped on subsequent invocations. Remove its temporary cron and set `RUN_NATIVE_ACCEPTANCE=false` after inspecting a successful receipt. A health response alone is not proof of acceptance completion.

**Production cutover remains gated.** The durable alert queue is ready for an evaluator, but evaluation/delivery, owner authentication, dashboard/admin API parity and emergency backup/recovery still need implementation and verification. Do not point a Heltec at this staging URL, install its triggers in the continuously synchronized replica, or treat a passing acceptance run as a completed production migration. Coordinate and stop replica synchronization before installing any final production writer; synchronization must never use the native writer's high-water IDs as a Neon replication cursor.

### Current acceptance blocker: daily free write allowance

On December 1, 2026 at 9:41 p.m. MST, the deployed suite passed unauthorized-request and invalid-batch checks, then D1 rejected the next write because the account's Free-plan daily row-write allowance was exhausted. `native_acceptance_runs` records `native-writer-v2` with `ok=0` and the quota error. This is **not** a successful live packet acceptance run. D1's daily allowance is shared across account databases; index maintenance also counts as row writes. Its next daily reset is December 2 at 5 p.m. MST (December 3 at 00:00 UTC). No paid plan, R2 subscription or billing checkout was enabled.

The temporary native test cron is removed and `RUN_NATIVE_ACCEPTANCE=false`. The replica cron is paused and `SYNC_PAUSED=true` disables sync attempts from the bridge as well. The last successful replica synchronization completed at `2026-12-02T04:40:18.356Z`. Production telemetry ingestion remains on Vercel/Neon. Cloudflare D1 writes in other account applications are subject to the same exhausted daily allowance until reset; the API's SQL editor is not evidence that a Worker's free allowance is available.

The replica upsert now uses a null-safe `IS NOT` predicate to skip unchanged rows instead of rewriting every configuration and recent observation on each poll. Local tests prove unchanged replays cause zero row updates and actual corrections still apply. After the reset, enable the native acceptance flag, call its health URL once, inspect a successful D1 receipt, then disable the flag again. Verify the updated replica on D1 before clearing `SYNC_PAUSED` and restoring the five-minute cron. Reconcile the paused backlog before any cutover, and stop if account writes again approach the free allowance. Existing independent backups and final cutover gates remain required.

Some unrelated tests already fail on the unchanged baseline: old private-node expectations, old asset-version assertions, old routing expectations, and equality of the two previously divergent watershed implementations. The migration does not change those production files. Do not interpret the passing migration suite as a clean full-repository test run.

## Deploy

Deploy `dist/worker.mjs` as a module Worker through the connected Cloudflare API. Use compatibility date `2026-12-01`, D1 binding `DB` pointing to the dedicated UUID above, and observability with logs and traces enabled. Enable the Worker's `workers.dev` route; preview routes remain disabled. Do not upload credentials as plain variables or put them in this repository.

Required secret bindings:

| Secret | Purpose |
| --- | --- |
| `MIGRATION_KEY` | Separate random key for import, export, verification and synchronization |
| `NEON_SOURCE_DSN` | Temporary source connection used only for SELECT queries in replication |
| `INGEST_KEY` | Existing gateway key, for compatibility with the transitional ingest bridge |

The bridge forwards only to the fixed existing ingest URL, rejects redirects, preserves upstream storage/backup/alert results, and never acknowledges a measurement just because a replica write succeeded. It remains dependent on Vercel. It is not the final independent D1 writer. The Heltec continues using its existing URL.

## Copy and content verification

Create a private JSON file outside the repository with `dsn`, `migrationKey`, and `ingestKey`, using the corresponding configured secrets. Then run:

```sh
python3 -u cloudflare/watersheds/transfer.py /absolute/private/connection.json /absolute/private/watershed-baseline
```

The script first saves each source table as a consistent per-table snapshot. It uploads independent bounded batches with stable upserts, reads every destination row back, and compares row counts plus SHA-256 over normalized complete row contents. JSON object order, SQL numeric formatting and timezone spelling normalize; microsecond timestamps and every actual value remain significant. A mismatch stops the transfer. `--resume` reuses privately saved source snapshots and verified manifest checkpoints after an interrupted transfer; it does not silently recapture a different source baseline. The private `manifest.json` records each table's source count, destination count and both hashes. Keep snapshots and manifests out of this public repository. Save a compressed backup independently before retiring either database.

The baseline is not a single cross-table transaction. Production continues ingesting while the baseline is copied. Final cutover requires a new source/destination reconciliation, including mutable and deleted rows, after writers are coordinated. Content verification of the baseline alone does not prove future replication or final application parity.

## Continuous observation

Only after every baseline table passes verification, `/internal/verified` records the readiness flag. A five-minute Worker cron can then call `synchronize()`: copy new telemetry by source ID, reconcile recent telemetry, refresh current station/control/rating/QA state, and apply the source's explicit deletion tombstones to the replica while retaining their archive. No replica alert engine runs. This sync is bounded to 200 new rows per invocation and 500 rows per configuration table. It is a transition tool, not general change-data capture; large backlogs or older edits outside the reconciliation window require another verified transfer. Alert subscription changes and water-quality edits after the baseline require reconciliation before their cutover.

Migration endpoints use `x-migration-key` and no wildcard CORS. `/internal/status` reports counts and synchronization state. No endpoint accepts arbitrary SQL or unlisted table/column names. Do not publish the migration key. Remove import/export endpoints and the temporary Neon connection after the final cutover and restore checks.

## Gates before final retirement

1. Save independent Neon and D1 backups and verify that they restore.
2. Finish the independent D1 writer, owner authentication, admin/QA/QC, public subscriptions, alert outbox/delivery, and dashboard APIs with end-to-end comparisons. Preserve current rating curves and private-node behavior explicitly.
3. Supply the existing `ALERTS_ENCRYPTION_KEY`, or reconfigure the email provider on Cloudflare. Vercel does not export sensitive values. Keep production alerts operational until replacement delivery is verified.
4. Keep existing firmware in Cloudflare KV and verify current OTA URLs and rollback downloads. R2 activation is not a migration requirement: the owner chose to avoid an additional billing subscription. If firmware hosting later needs to change, evaluate Workers Static Assets for deployment-managed files up to 25 MiB each, and test the actual OTA client's download behavior before switching URLs. Static Assets do not replace writable backup storage; retain independently saved database snapshots and verify restoration as required by gate 1.
5. Coordinate the writer transition and final reconciliation, then deploy the tested Heltec endpoint update with its current automatic-DM, recovery, station allowlist, OTA and rollback features preserved. Update its README and download links if firmware is changed.
6. Observe the independent route for at least 72 hours. Keep both Vercel projects available during December. A bridge that still forwards to Vercel does not satisfy this test.
7. Check every remaining Vercel/Neon dependency, including CatMate. Pause only after zero active dependencies are verified; observe the planned pause window before any user-approved permanent deletion.

Rollback during the replica phase is straightforward: disable the new Worker's cron and stop using its comparison/bridge URL. Existing production ingest, databases, dashboards and firmware are still the primary and need no rollback deployment.
