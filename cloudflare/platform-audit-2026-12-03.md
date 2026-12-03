# Cloudflare application and Worker audit — December 3, 2026

## Maintenance applied after a second audit

**Completed December 3, 2026, approximately 10:03–10:05 AM MST**, following the operator's instruction to re-audit and make the edits.

- Disabled the unused five-minute direct-ingest lift-station cron (288 scheduled runs/day).
- Closed the retired importer's public endpoint and the two still-public staging endpoints. All six retained migration/test Workers now have workers.dev/preview access off and no scheduled, domain, zone-route or configured service-binding callers.
- Added 1% sampled execution logging with query-string redaction to four active Workers; traces off.
- Refreshed the portal/native/public READMEs for active DNS, current service bindings, current V20 application and confirmed wired AQ uploads.
- Verified all Worker bindings and runtime settings were preserved and all 13 HTTPS probes passed. The three production schedules remain enabled.
- Retained code, credentials and databases/KV/backups during the migration observation period. No firmware update or storage deletion was performed.

[Applied policy, verification and rollback](maintenance/README.md) · [Before snapshot](maintenance/2026-12-03-before.json) · [Verified after receipt](maintenance/2026-12-03-after.json)

**The read-only findings below are the pre-maintenance snapshot.** References there to missing logging, open retired endpoints or unused active cron describe the earlier state; the completion record above supersedes those items.


Read-only audit refreshed approximately **9:43–9:46 AM MST**. This updates the December 2 inventory. No Worker, route, schedule, binding, credential, database or KV namespace was deleted, disabled or modified. Only this audit document was added to the repository.

## Findings and recommended action

| Priority | Finding | Evidence and action |
| --- | --- | --- |
| First | Unused lift-station alert cron | `cces-monitor-ingest` still runs `*/5 * * * *`. Its direct-ingest tables contain zero readings and zero alerts. Doctor Creek, Castleton and Diversion have `commissioned=0`. Disable this schedule until a direct-ingest station is commissioned: 288 scheduled runs/day currently scan unused tables. These are not the working mesh sensor tables. |
| First | Lift-station alert delivery incomplete | The Worker has DB, MODE and ALERT_FROM bindings but lacks the RESEND_API_KEY required by its deployed delivery code. Configure and test before commissioning this legacy feature, or retire it. Native watershed email uses a separate, configured service and is unaffected. |
| First | Retired migration importer retains production access | `cces-watershed-ingest` has workers.dev enabled, production watershed D1 access, INGEST_KEY, MIGRATION_KEY and NEON_SOURCE_DSN. SYNC_PAUSED=true and no cron prevent scheduled synchronization, but do not remove the authenticated import/write routes. Close its public endpoint or retire it after preserving rollback/export requirements. No unauthenticated-write vulnerability was established. |
| Later | Five additional migration/test Workers remain | Old alert scheduler, ingest-staging, native-staging, app-staging and backup-acceptance have no cron and no production service-binding callers in the enumerated account. Keep only the staging tools still needed for testing or rollback; otherwise archive and retire them after the migration observation period. They are candidates, not proof of zero external callers. |
| Later | Test storage can follow Worker cleanup | `cces-moab-staging`, `cces-watersheds-native-test` and the isolated backup-acceptance KV are attached only to the test services in the current inventory. Remove only after their dependent Workers are retired and useful acceptance evidence is retained. Keep production D1, telemetry-backup KV and firmware KV. |
| Improvement | Execution logging missing on four active Workers | `cces-monitor`, `cces-mesh-remote`, `cces-monitor-public` and `se-utah-watersheds` have no enabled observability setting. Consider low-rate sampled execution/error logging with query-string redaction. Do not log credentials or bodies. No account-wide request/error census was available from these settings. |
| Documentation | Several application READMEs describe the old topology | Earlier portal documentation associates the business domains with the public Worker or says the neutral domain is not connected. The domain is now active, the four business subdomains are private, and the public site uses the two-Worker service chain below. Update those descriptions before the next deployment. Older statements that V18 is the installed application or wired AQ receipt is pending are also historical. |

The migration's previously documented 72-hour independent observation period has not elapsed as of this audit. Preserve rollback data and backups; do not treat old services as permission to delete production storage.

## What must remain

| Worker | Current responsibility | Disposition |
| --- | --- | --- |
| `cces-watersheds` | Authoritative watershed application/ingest, email rules, subscriptions, minute scheduler and emergency replay | Keep |
| `cces-mesh-remote` | Heltec control, sensor 1/2 mesh ingest, diagnostics and firmware delivery | Keep; firmware targets its workers.dev address |
| `cces-monitor` | Private administration, Castle Valley/Fishlake and daily state-gauge synchronization | Keep |
| `cces-monitor-public` | Public station/API filtering; service-bound by the neutral public Worker | **Keep even though it has no custom domain or public workers.dev endpoint** |
| `se-utah-watersheds` | Neutral public domain, public presentation and subscription routing | Keep |
| `cces-paul-share` | Approved hourly restricted D1-to-Neon export | Keep; `0 * * * *` remains configured |
| `cces-monitor-ingest` | Currently unused direct-ingest lift-station interface and alert cron | Disable unused cron; separately decide whether to retain future ingestion |
| `cces-watershed-ingest` | Retired shadow importer/transitional API | Archive/close/retire after rollback review |
| `cces-watershed-alert-scheduler` | Retired Vercel alert proxy | Cleanup candidate; no cron/public endpoint |
| `cces-watershed-ingest-staging` | Original small D1 prototype | Cleanup candidate; no cron/public endpoint |
| `cces-watershed-native-staging` | Isolated writer acceptance | Retain for intentional tests or retire; no cron, acceptance flag off |
| `cces-watershed-app-staging` | Isolated application acceptance | Retain for intentional tests or retire; no cron, acceptance flag off |
| `cces-watershed-backup-acceptance` | Completed isolated outage/replay acceptance | Cleanup candidate; no cron/public endpoint |

Inventory: **13 Workers, zero Cloudflare Pages projects, six custom hostnames, four D1 databases and three KV namespaces**. The visible websites are served by Workers, so there are no separate Pages projects to delete.

The public read path is `se-utah-watersheds → cces-monitor-public → cces-watersheds`. Public subscriptions additionally use `se-utah-watersheds → cces-watersheds`. These service bindings are internal calls; their origin strings are not user-facing redirects. Do not remove a required intermediate Worker because its workers.dev endpoint is disabled.

## Domains and access

Both Cloudflare zones are now **active**. Only the public viewing site uses `seutwatersheds.pro`; the registered name is plural.

| Hostname | Worker / role | Unauthenticated probe |
| --- | --- | --- |
| https://seutwatersheds.pro/ | Neutral public site | HTTP 200 |
| https://www.seutwatersheds.pro/ | Same public site | HTTP 200 |
| https://monitor.canyoncountryecological.com/ | Private monitor | HTTP 302 to sign-in flow |
| https://watersheds.canyoncountryecological.com/ | Private watershed workspace | HTTP 302 to sign-in flow |
| https://castlevalley.canyoncountryecological.com/ | Private client workspace | HTTP 302 to sign-in flow |
| https://fishlake.canyoncountryecological.com/ | Private client workspace | HTTP 302 to sign-in flow |

The Access application covers all four business subdomains plus the private monitor workers.dev address. The public notifications page returns HTTP 200. Moab's public reading endpoint returns HTTP 200, matching the operator's subsequent instruction to expose Moab. A remaining private Whitepine request returns HTTP 403. These probes confirm routing and this privacy boundary; they are not a full authenticated UI or subscriber workflow test.

The workers.dev addresses remain legitimate firmware ingest/service origins. Renaming or disabling them to hide the account suffix would break clients unless all dependent device and service configuration is migrated first.

## Live operational evidence

- Native `/health` returned HTTP 200.
- Scheduler health at **9:43:00 AM MST** reports successful execution, no pending emergency replay, zero newly pending alert work and configured email delivery.
- All **477** recorded native alert-queue entries are `processed`; zero are pending. Historical processed rows are not a backlog.
- Email delivery records: 84 sent and seven cancelled; no pending, sending or failed rows in the inspected grouping. No email was sent by this audit.
- Latest watershed receipt was **9:40:17 AM MST**.
- Heltec report at **9:43:17 AM MST**: uptime 42,389 seconds (about 11 h 46 min), upload queue zero, last HTTP 201, config revision 41.
- Latest inspected wired AQ observation at **9:17 AM MST**: 14.05 °C (**57.29 °F**), RH 60.54%, PM1/PM2.5/PM10 = 0/0/0 µg/m³. This confirms that real V20 wired packets reach storage; zeros are stored values, not missing values.
- Castle Valley state-gauge sync succeeded at **8:00:34 AM MST** and reported updated flow, stage and daily series.
- Active schedules remain native alerts/replay every minute, restricted export hourly, state-gauge sync daily at 15:00 UTC, plus the unused five-minute lift-station cron.

The hourly export's schedule and source/destination bindings were verified; a new destination-side Neon reconciliation was not performed during this Cloudflare-only refresh.

## Limits and next maintenance order

1. Disable the confirmed-unused lift-station cron while retaining its configuration if future direct ingestion is intended.
2. Preserve migration snapshots and confirm rollback requirements; close the retired importer's public endpoint before removing its credentials or Worker.
3. Retire approved test/migration Workers, then their isolated databases/KV.
4. Add modest sampled logging to the active services and refresh topology/deployment documentation.
5. Recheck public station filtering, private Access redirects, native health, real telemetry and hourly downstream export after any cleanup.

No destructive cleanup is included in this audit. No firmware was flashed. Native ingestion, alert scheduling, public/private routes, existing email settings and the approved downstream feed were left intact.
