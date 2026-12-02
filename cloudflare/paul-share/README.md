# Paul watershed export (temporary)
 
**Status:** Worker deployed as `cces-paul-share`, with workers.dev and preview URLs disabled. No public endpoint. The initial restricted backfill was committed directly in Neon on December 2, 2026; the restricted database login and encrypted Worker secret are configured, and the hourly cron `0 * * * *` was registered on December 2, 2026 at 12:11 PM MST. The first real scheduled export is verified: Neon reports success at **1:00:49 PM MST on December 2** (`2026-12-02T20:00:49.956Z`), inserting three new rows and advancing the cursor to `2000000000216`. Its 42 exported observations exactly match all approved source rows through that cursor. The earlier temporary manual verification route is not required. Public and preview URLs are disabled, and the temporary verification route and token are removed.

## Destination
- Neon project MeshtasticDB, database `moab_watersheds`, schema `paul_share`.
- Paul keeps his existing `paul_bigquery` read-only account. Select `paul_share.observations`, `paul_share.rating_curves`, and `paul_share.rating_points` in BigQuery; raw public telemetry/station tables are no longer granted. Existing historical water-quality permissions are untouched.
- BigQuery recurring transfer: every hour, preferably 10 minutes after the Cloudflare job. For incremental upsert use `updated_at` and primary key `source_id` for observations, `station, version` for curves, and `station, curve_version, stage_ft` for points. Full transfers also work for these small tables; avoid repeated full historical water-quality imports.

## Scope
- Pack Creek and Mill Creek: MX2001 stage and water temperature, stage-derived CFS, active rating version and extrapolation flag.
- South Cottonwood Creek: ultrasonic distance, calibrated stage, estimated CFS, quality flags, rating.
- Matheson: MX2001, environmental temperature and Rugged Troll scientific groundwater/pressure measurements. No soil.
- No raw packets, battery, mesh/radio/relay data, pH from Pack Creek, or unrelated stations.
- Mill Creek excludes measurements from December 2, 2026, 08:00–21:00 UTC inclusive (1 AM–2 PM MST), including delayed uploads.
- Only Cloudflare-native observation IDs >= 2000000000000; no historical reimport.
- Cloudflare D1 remains authoritative and is queried read-only. Insert by stable source ID, with transactionally advanced cursor. The active rating curves and approved calibration points are upserted independently. Prior records are not retroactively recalculated or deleted.

## Activation and verification
1. In Neon SQL Editor, use a newly generated strong password from your password manager to set the existing limited role `cf_paul_sync` LOGIN with that password. The role is now LOGIN-enabled; never use the owner or Paul's reader credential for this task. Do not paste credentials into GitHub or chat.
2. For a future credential rotation, in the Cloudflare dashboard, open Workers & Pages → cces-paul-share → Settings → Variables and Secrets. Add an encrypted secret named `NEON_URL` containing the connection string for `cf_paul_sync` to the existing Neon host and `moab_watersheds`, SSL required. The Worker checks destination role, host, and database. Keep the existing D1 SOURCE binding.
3. For subsequent checks, inspect the real scheduled invocation or test using the Worker dashboard or Wrangler authenticated local tooling. Confirm `paul_share.sync_status.last_success_at` advances, and query the three shared tables as `paul_bigquery`. Confirm no raw-table permission, no writes, no excluded records, and no duplicates.
4. The UTC cron trigger `0 * * * *` is registered. Verify actual successful scheduled invocation in Worker logs, and repeat the reader role check. Do not describe cron registration alone as a verified successful export.
5. To stop sharing new records, remove only this Worker cron; never modify the production ingestion Worker.

The worker source is [worker.js](./worker.js). Do not store credentials in this repository. No field firmware changes are required.

## Verified reader and data boundaries

The December 2 follow-up connected as `paul_bigquery` and successfully read the 42 exported observations. That login can read the three approved export tables, cannot read raw `public.creek_observations` or `public.creek_stations`, and has no export write privileges. Actual BigQuery destination-job execution was not inspected by this check.

At the verified cursor, Pack Creek has 21 MX2001 observations and Matheson has 21 scientific observations (14 environmental and seven MX2001). Mill Creek has no observations during the user-excluded window, and South Cottonwood has no new eligible native observations. Their active rating tables are present: Pack v7 / three points, Mill v2 / three points, and South Cottonwood v2 / two points. There are zero duplicate source IDs, zero out-of-scope observations, and zero unapproved scientific-measurement keys.

Five regression tests exercise sharing scope, the inclusive Mill Creek exclusion and delayed uploads, temperature zero values and discharge linkage, Matheson field restrictions, and ultrasonic quality flags. They run in the native Cloudflare CI workflow:

```sh
node --test cloudflare/paul-share/worker.test.mjs
```

Execution logging was not enabled during the first scheduled run; its success is verified from the destination timestamp, inserted-row count and cursor reconciliation. Worker execution logs are now enabled at full sampling for the small hourly workload. Preserve this observability setting on future deployments; never log the Neon connection string.

See [scheduled verification receipt](verification-2026-12-02.json). This export is a separate hourly downstream feed; native ingestion, alerts and KV replay remain independent of Neon. CatMate remains in Neon and unrelated Vercel projects are unchanged.
