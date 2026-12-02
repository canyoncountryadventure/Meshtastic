# Neon, Vercel and Cloudflare audit — December 2, 2026

Audit performed approximately 1:28–1:36 PM MST. This is a read-only platform audit; live services, credentials, routes, schedules and stored records were not changed. Documentation and a source snapshot of the existing public portal were saved. CatMate and the approved hourly external feed must remain operational.

## Findings requiring attention

| Priority | Finding | Evidence | Recommended disposition |
| --- | --- | --- | --- |
| First | Unused lift-station alert cron | `cces-monitor-ingest` runs every five minutes, but all three direct-ingest stations are uncommissioned, `readings` has zero rows, and `alerts` has zero rows. The cron scans these legacy tables, independently of working mesh sensors. | Disable this unused schedule until a direct-ingest station is commissioned. Keep its Worker if future lift-station ingestion is planned. This removes 288 no-op invocations per day. |
| First | Lift-station email delivery is not configured | Deployed code requires `RESEND_API_KEY`, but this Worker has only DB, MODE and ALERT_FROM bindings. | Configure and verify delivery before commissioning lift-station alerts, or retire the unused feature. This does not affect the working native watershed email system. No test email was sent. |
| First | Old migration importer is still reachable | `cces-watershed-ingest` has workers.dev enabled, production D1 binding, INGEST_KEY, MIGRATION_KEY and NEON_SOURCE_DSN. Its scheduled synchronization is paused and it has no cron, but authenticated import/write routes remain present. | Disable its public endpoint or retire this path after checking rollback needs. Remove obsolete credentials only when migration/rollback retention permits. It is not a current unauthenticated-write finding. |
| Later | Six retired or test Workers remain | Full inventory below. They have no cron, and the old source synchronization is paused. | Cleanup candidates after migration observation and rollback review; retain source snapshots first. |
| Later | Two test D1 databases and one test KV namespace remain | `cces-moab-staging`, `cces-watersheds-native-test`, and the isolated backup-acceptance KV. Test KV pending queue is empty. | Remove only after all attached test Workers are retired. Keep the two production D1 databases and production backup/firmware KV. |
| Later | Legacy Neon leftovers | Old `neondb` tables have not advanced since the earlier audit; `moab_watersheds.public.creek_observations` stops at the cutover. Four stale failed-first-attempt offline notices remain pending in the retired Neon queue. Three old branches and their compute endpoints are archived/idle. | Preserve December rollback retention. Later archive/cancel obsolete notices and retire redundant historical storage at database/table level, without deleting the shared Neon project. |
| Low | Empty duplicate Vercel project | `catmate-dual-remote` has no deployment or domain. | It is unnecessary, but outside the permitted Meshtastic-only Vercel change scope. Leave it unchanged. |
| Low | CatMate SSL configuration warning | Vercel reports a pg connection-string SSL-mode deprecation warning on `/api/remote`. The device has a fresh V7.0 heartbeat and is idle, not failed. | Future maintenance can explicitly select `sslmode=verify-full`. CatMate is outside the Vercel change scope and was not modified. |
| Monitoring | Some active Workers lack saved execution-log configuration | `cces-monitor`, `cces-monitor-public`, and `cces-mesh-remote` have no observability configuration. Native watershed and hourly export logging are enabled. | Consider low-volume sampled logging for these active services. Current data-path probes passed, but this limits historical error inspection. |

## Services verified working

- Native watershed health, minute-by-minute alert evaluation and KV replay pass. Production backup queue is empty; alert work is processed; no pending/sending/failed native email jobs were found.
- Pack Creek v7, Mill Creek v2 and Cottonwood v2 live rating checks pass. Active curves were not changed.
- Both DYPA08 sensors continue delivering distance and device telemetry: distance packets at approximately 1:03 and 1:06 PM MST; device packets at approximately 1:08 PM. Their mesh ingestion is separate from the unused direct-ingest lift-station service.
- Heltec heartbeat at 1:23:44 PM MST shows uptime 49,709 seconds, queue zero and HTTP 200 for its latest successful request. A successful control/health request can be HTTP 200; observation storage returns HTTP 201.
- Public portal shell, embedded page, CSS, JavaScript and Pack Creek data return HTTP 200. Private Moab requests and administrative GETs return HTTP 403; public POSTs return HTTP 405. Admin, Castle Valley and Fishlake URLs redirect to Cloudflare Access. Public access did not expose private station data.
- State-gauge synchronization succeeded at approximately 8:00 AM MST and remains scheduled daily. Its age is expected for a daily task.
- The restricted hourly export last succeeded at 1:00:49 PM MST and remains fresh for an hourly job. Paul can read the approved export and historical water-quality tables, cannot read raw telemetry/station tables, and has no SELECT permission on the inspected `neondb` or CatMate tables.
- CatMate continues updating `catmate_control`. Keep the shared Neon main branch and active compute.
- No runtime errors were returned for the two Meshtastic Vercel compatibility projects, Athlete Tracker or CCA Booking in the requested 24-hour error view. Current Vercel production deployments report READY. No recent log output alone is not evidence that an app is unused.

## Cloudflare inventory

| Worker | Current role | Disposition |
| --- | --- | --- |
| `cces-watersheds` | Authoritative app, ingestion, alerts, minute-by-minute replay | Keep |
| `cces-mesh-remote` | Heltec controls, mesh sensor telemetry and firmware delivery | Keep |
| `cces-monitor` | Access-protected administrator/client portal; daily state-gauge sync | Keep |
| `cces-monitor-public` | Public monitoring/watershed custom domains | Keep; [source snapshot](monitor-public/README.md) now saved |
| `cces-paul-share` | Restricted hourly D1-to-Neon downstream feed | Keep |
| `cces-monitor-ingest` | Unused direct-ingest lift-station service and five-minute alert cron | Disable unused cron; retain or retire separately |
| `cces-watershed-ingest` | Retired source importer and transitional API | Cleanup candidate; publicly reachable and credentialed |
| `cces-watershed-alert-scheduler` | Retired Vercel alert proxy; no cron; public endpoint off | Cleanup candidate |
| `cces-watershed-ingest-staging` | Original tiny D1 prototype; public endpoint off | Cleanup candidate |
| `cces-watershed-native-staging` | Isolated writer acceptance; acceptance flag off; no cron | Cleanup candidate |
| `cces-watershed-app-staging` | Isolated app acceptance; acceptance flag off; no cron | Cleanup candidate |
| `cces-watershed-backup-acceptance` | Completed isolated outage/replay acceptance; credential removed; public endpoint off | Cleanup candidate |

Production D1: `cces-watersheds` and `cces-monitor`. Test D1: `cces-moab-staging` and `cces-watersheds-native-test`. Production KV: telemetry backup and Heltec firmware. Test KV: backup acceptance. Test resources are not current production dependencies.

## Neon retention boundaries

The only active compute serves the shared main branch. Three older branches/endpoints are archived or idle; no audit queries were run against those old branches. The main branch must remain for CatMate, the hourly `paul_share` feed and historical water-quality access.

The following legacy public water-quality tables are still readable by Paul's account: `water_quality_parameters`, `water_quality_records`, `water_quality_samples`, and `water_quality_sites`. Do not classify the entire `moab_watersheds.public` schema as disposable. Historical raw telemetry and old alert tables are separate from these current dependencies.

The 146 legacy archive snapshots remain in native D1. The four pending notices in the old Neon table are obsolete retained records; their dispatcher is retired. They are not four failures in the native alert queue.

## Scope and limits

All 12 Cloudflare Workers, four D1 databases, three KV namespaces, six Vercel projects, one Neon project, four branches and four compute endpoints were inventoried. Vercel runtime logs were inspected for the previous 50 minutes, and its error view was requested for 24 hours; the service controls actual retention and aggregation. Empty logs are not a full request census. Current data-path probes do not prove absence of every historical failure. BigQuery's destination transfer job and a real CatMate motor operation were not exercised. No service or storage was deleted, no alert was dispatched by the audit, and no firmware was flashed.
