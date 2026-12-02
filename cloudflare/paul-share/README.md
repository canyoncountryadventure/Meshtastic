# Paul watershed export (temporary)
 
**Status:** Worker deployed as `cces-paul-share`, with workers.dev and preview URLs disabled. No public endpoint. The initial restricted backfill was committed directly in Neon on December 2, 2026; the restricted database login and encrypted Worker secret are configured, and the hourly cron `0 * * * *` was registered on December 2, 2026 at 12:11 PM MST. The first scheduled end-to-end invocation is still pending verification; an authenticated temporary manual invocation could not be reached during setup. Public and preview URLs are disabled, and the temporary verification route and token are removed.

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
3. Verify the first real scheduled invocation or test using the Worker dashboard or Wrangler authenticated local tooling. Confirm `paul_share.sync_status.last_success_at` advances, and query the three shared tables as `paul_bigquery`. Confirm no raw-table permission, no writes, no excluded records, and no duplicates.
4. The UTC cron trigger `0 * * * *` is registered. Verify actual successful scheduled invocation in Worker logs, and repeat the reader role check. Do not describe cron registration alone as a verified successful export.
5. To stop sharing new records, remove only this Worker cron; never modify the production ingestion Worker.

The worker source is [worker.js](./worker.js). Do not store credentials in this repository. No field firmware changes are required.
