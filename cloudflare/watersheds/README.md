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

The earlier `cces-watershed-ingest-staging` and `cces-moab-staging` resources are retained. Existing `cces-monitor`, `cces-monitor-ingest`, `cces-mesh-remote`, firmware KV storage, and the alert scheduler are separate resources. The existing Cloudflare alert scheduler was verified live with HTTP 200, two consecutive successful runs and no current error during this migration. Its existing production alert flow remains active.

## What the replica preserves

`schema.sql` and `catalog.json` describe all 20 base tables in the source watershed database. `telemetry_readings` is a view over `creek_observations`, not a second telemetry copy. Primary keys, supported unique indexes, JSON contents, packet IDs, original source IDs, station assignments, temperature zero values, boolean fields, and UTC timestamp microseconds survive import. Historical observations with 1970 sensor dates remain in the archive. SQL constraints are translated to SQLite; the PostgreSQL GIN index is omitted. This schema is a replica schema, not a claim of compatibility with every PostgreSQL application query.

The transfer includes telemetry, current station rating curves, calibration measurements, manual discharge records, water quality, QA/QC, control state, the deletion archive, alert rules/deliveries and email verification records. Sensitive records are reachable only through the migration authentication key. The public comparison endpoint uses the repository's stricter public-station policy, including private Moab, and never returns raw packets or subscriber data. It returns 503 until baseline verification completes. Owner/private station APIs and the full dashboard have not been cut over.

The source Neon project also contains other databases, including the legacy archive and CatMate. Those are not retired by this watershed replica.

## Build and verify

```sh
node cloudflare/watersheds/build.mjs
node --test cloudflare/watersheds/worker.test.mjs
(cd cloudflare/watersheds && python3 transfer_test.py)
```

No bundler or extra package is required. The build inlines the checked-in catalog and existing rating/privacy functions. `dist/` is generated and ignored. The seven Worker tests and three transfer-verifier tests cover identity-preserving replay, exact JSON and zero values, invalid input, authentication, private station filtering, pH, calibrated discharge, batch upserts and streaming request bounds. Live checks must additionally exercise the deployed D1 binding and bridge.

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
4. Enable R2 in the account if Cloudflare requires billing/terms acceptance. Move and verify firmware/backup objects without breaking existing OTA URLs or rollback firmware. R2 was not enabled when this migration began; existing firmware KV remains in use.
5. Coordinate the writer transition and final reconciliation, then deploy the tested Heltec endpoint update with its current automatic-DM, recovery, station allowlist, OTA and rollback features preserved. Update its README and download links if firmware is changed.
6. Observe the independent route for at least 72 hours. Keep both Vercel projects available during December. A bridge that still forwards to Vercel does not satisfy this test.
7. Check every remaining Vercel/Neon dependency, including CatMate. Pause only after zero active dependencies are verified; observe the planned pause window before any user-approved permanent deletion.

Rollback during the replica phase is straightforward: disable the new Worker's cron and stop using its comparison/bridge URL. Existing production ingest, databases, dashboards and firmware are still the primary and need no rollback deployment.
