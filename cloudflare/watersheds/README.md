# Cloudflare watershed migration

## Current status — December 1, 2026, Mountain Time

The native application is deployed as a **read-only migration preview** at <https://cces-watersheds.raspy-lake-a7f4.workers.dev/>. It renders copied production observations from D1, including Pack Creek pH, MX2001 stage/temperature, rating tables, history and mesh routes. A visible preview banner explains that live uploads and alerts still use the existing service. The existing Vercel/Neon primary remains available. No field radio has been flashed by this change.

The user upgraded to Workers Paid and set a $5 total monthly budget. No R2 or extra subscription was activated. The connected API cannot read/change account billing controls, and a universal $5 invoice cap has not been installed. Keep migration and traffic within the existing paid plan's included allowances; an account-wide invoice guarantee cannot be inferred from this deployment.

## Resources

| Resource | Identity |
| --- | --- |
| Native application / preview | `cces-watersheds` |
| Preview health | <https://cces-watersheds.raspy-lake-a7f4.workers.dev/health> |
| Production-history replica D1 | `cces-watersheds` / `63994aa2-c701-433c-8321-d2ea62564a04` |
| Emergency telemetry KV | `cces-watershed-telemetry-backup` / `942a9e6dd6144b82bbb30fbbea27784c` |
| Paused replica/bridge Worker | `cces-watershed-ingest` |
| Independent test writer | `cces-watershed-native-staging` |
| Full application test Worker | `cces-watershed-app-staging` |
| Synthetic acceptance D1 | `cces-watersheds-native-test` / `7f48067f-accd-4d7e-8b6c-3e165d453862` |
| Source Neon project / database | `bold-darkness-87270381` / `moab_watersheds` |
| Existing production ingest | <https://meshtastic-ecru.vercel.app/api/ingest> |
| Existing production dashboard | <https://seutahwatersheds.vercel.app/> |
| Firmware candidate | [Heltec Gateway V18](https://github.com/canyoncountryadventure/firmware/tree/Heltec-Gateway-v18) |

Existing monitor, mesh remote, sensor 1/2 ingest, firmware KV and scheduler resources are separate and retained. The firmware candidate changes the primary upload URL and preserves the existing sensor 1/2 Cloudflare route, automatic-DM behavior, remote control, watchdog, TLS and signed OTA loader. Its dated BIN/ZIP download links are published only after build and compatibility checks pass. Publication is not authorization to skip writer and email gates.

## Data preservation and verification

The baseline covered all 20 watershed base tables: 36,629 distinct source rows. `schema.sql` and `catalog.json` preserve primary/source keys, packet IDs, JSON, zero values, routing, raw observations, station configuration, rating curves, calibration measurements, water quality, QA/QC, controls, alert rules/deliveries, deleted-observation tombstones and public email verification state. `telemetry_readings` is a view over the observations.

The independent ZIP backup was saved before cutover work. Its baseline manifest compares all destination rows to the original snapshots by normalized SHA-256. The latest reconciliation additionally verified all **18 configuration tables / 481 rows** by full content hash and copied the recent observation backlog with original source IDs. Three actual Mill Creek calibration rows from the legacy rating catalog are retained separately in `archived_rating_points` and exposed in the rating catalog and measurement table. No curve was refitted.

Use PostgreSQL `row_to_json(t)` when capturing records through a connector that converts timestamp columns to JavaScript dates. Direct typed-column serialization can lose microsecond precision. Never use a rounded export as final verification evidence. Final reconciliation still must run after coordinating writers; these snapshots do not freeze an active source.

The legacy `neondb` archive and CatMate database remain on Neon. Their retirement is outside the verified watershed replica. No claim of complete account-wide migration or deletion readiness is made.

## Native application

`app.js` serves the current watershed dashboard, owner administration, public subscriptions, QA/QC, pH, water quality, CSV-compatible observations, rating catalogs, visitor counting and the legacy mesh page from bundled assets. `build-app.mjs` emits 20 modules and 20 selected assets; no R2 bucket is required. The Cloudflare build moves Moab into the owner-only station list and removes Vercel Insights. Backend filtering independently enforces every private station.

Owner access uses the existing owner password with HMAC-signed secure cookies, origin checks and rate limits. Public email access uses one-time verification links, subscriber cookies and per-owner rule checks. API keys and passwords belong in secret bindings, never source or plain variables.

The D1 writer shares the existing packet validator and preserves production-compatible packet hashes, MX2501 identity, pH MAC validation, raw payloads and source labels. A whole valid batch commits atomically with a durable alert queue. Deleted packet identities are not resurrected. A monotonic sequence prevents source-ID reuse after deletion.

Emergency storage acknowledges a packet only after its KV write succeeds. Replay keeps the same packet identity and removes backup objects only after confirmed D1 storage or a matching deletion tombstone. KV is an outage spool, not the independent historical backup.

Alert evaluation preserves strict threshold crossings, hysteresis, offline resets, stale-reading rejection, subscriber ownership and separate MX2501 handling. Durable SQL triggers commit evaluations and outbox entries together. Dispatch claims each delivery, retains the existing Resend idempotency prefix, bounds retries and cancels ineligible pending deliveries. Mock provider tests are not proof that production email delivery works.

## Build and checks

```sh
node cloudflare/watersheds/build.mjs
node cloudflare/watersheds/build-app.mjs
node --test cloudflare/watersheds/worker.test.mjs cloudflare/watersheds/native.test.mjs cloudflare/watersheds/app.test.mjs tests/emergency-telemetry-backup.test.mjs
python3 cloudflare/watersheds/transfer_test.py
```

Node must support `node:sqlite`. The checks passed: **33 JavaScript tests and 3 Python tests**. Coverage includes real SQLite transactions, 64-packet atomic batches, stable replay, invalid input, request bounds, monotonic IDs, zero/raw/radio values, outage backup/replay, privacy, owner cookies/CSRF, subscriber ownership/token replay, QA comparisons/audit/raw preservation, threshold/hysteresis/stale/offline behavior and provider retry/idempotency.

The deployed independent writer and full application both passed their 19-check acceptance suite on the isolated synthetic D1. Receipts are in `native_acceptance_runs` (`native-writer-v2`, `app-writer-v3`). Only inspect a successful receipt as acceptance evidence; a health response alone is insufficient. Earlier Free-plan quota failures are historical, preceding the user's upgrade.

Some pre-existing repository tests fail on baseline asset versions, old privacy expectations and divergent historical implementations. Passing migration tests do not mean every baseline repository test passes.

## Deployment controls

For the preview, keep:

```text
APP_MODE=preview
INGEST_ENABLED=false
ALERTS_ENABLED=false
ADMIN_WRITE_ENABLED=false
RUN_APP_ACCEPTANCE=false
```

Bind `DB` to the history replica and `BACKUP` to the dedicated emergency KV. Preserve secret bindings `OWNER_PASSWORD` and `INGEST_KEY`. Configure `APP_ORIGIN` to the actual host. Use compatibility date `2026-12-01`, CPU limit 100 ms and sampled observability. No cron is enabled on the preview.

The staging writer must bind only the synthetic test D1 with its separate test ingest key. Keep `NATIVE_STAGING_ONLY=true` and `RUN_NATIVE_ACCEPTANCE=false` after a successful run. The full application acceptance hook additionally requires `APP_MODE=staging`; never enable it against production history. Its test suite resets only the isolated test observations.

Install `native-schema.sql` in the history database **only after final reconciliation and writer coordination**. Its station guard and observation trigger are inappropriate for a running historical importer. `app-schema.sql` is already installed for preview reads and application support.

## Remaining cutover gates

1. Obtain and validate the actual full Resend key. Supplied values were rejected, including an explicit provider response `API key is invalid`. Existing production email delivery stays on its current service. Vercel's sensitive encryption secret is not exportable; do not bypass that restriction.
2. Complete final mutable/deleted data and observation reconciliation after coordinating writes. Keep baseline backups, exact timestamps and verified hashes.
3. Configure `EMAIL_PROVIDER_KEY` / `EMAIL_SENDER`, validate real delivery, and coordinate alert ownership/outbox state so two engines do not send duplicates.
4. Install native writer triggers/sequence, enable the writer and settings changes, and add a bounded alert/backup cron only when the replacement is ready. Do not re-enable the source replica sync against native high-water IDs.
5. Finish and inspect V18 build/publication, then apply the verified signed application-only OTA through the existing loader. Confirm new native measurements, alerts, backup recovery, queues, health and sensor 1/2 continuity.
6. Observe the independent route for at least 72 hours. Retain old Vercel/Neon services and rollback files throughout December. Check remaining legacy/archive/CatMate dependencies separately before any retirement.

The shadow sync cron remains removed and `SYNC_PAUSED=true`. Import/export endpoints require `x-migration-key`, accept only catalogued tables and are temporary migration utilities. Remove them and the source connection secret after independent restore/cutover verification.

`transfer.py` snapshots, imports and compares a consistent per-table baseline through those endpoints. It requires a private connection file outside git; `--resume` reuses the saved snapshots rather than mixing baselines. Per-table consistency is not a single cross-table transaction.

Rollback before native cutover means keeping the current Vercel/Neon primary and stopping use of the preview. Rollback after native cutover requires reconciling Cloudflare-only records and coordinating alert ownership before restoring the old firmware endpoint. Never discard records or erase radio identity to roll back.
