# Cloudflare maintenance state and rollback

Updated December 3, 2026 after the user's authorized re-audit and edits. [Applied policy](policy.json) records configuration, not an automatic deploy controller. [Before snapshot](2026-12-03-before.json) and [verified completion receipt](2026-12-03-after.json) contain no credential values.

## Applied changes

- Disabled the unused `cces-monitor-ingest` five-minute cron: zero direct readings, zero direct alerts and zero commissioned direct-ingest stations at re-audit. This removes 288 scheduled no-op runs per day. The future lift-station ingest Worker and its configuration remain available.
- Disabled workers.dev and preview access on `cces-watershed-ingest`, `cces-watershed-native-staging` and `cces-watershed-app-staging`. The old scheduler, original ingest prototype and backup-acceptance Worker already had those endpoints disabled. All six retained migration/test services now have no public endpoints, cron, custom domains, zone routes or configured service-binding callers.
- Enabled 1% sampled persistent execution logs with query-string redaction on `cces-monitor`, `cces-mesh-remote`, `cces-monitor-public` and `se-utah-watersheds`. Traces are disabled for those four services.
- Corrected application READMEs for the active public domain, two public service bindings, current V20 application, confirmed wired AQ receipt and hourly `AQ AUTO 60` command.

The authoritative minute scheduler, restricted hourly export and daily state-gauge sync remain configured. All 13 Workers' binding values/types and runtime compatibility/limits were compared with the before state and preserved. No application code, device settings, email rules, Access policy, DNS, mail record or database content was changed by this maintenance.

The public path remains `se-utah-watersheds → cces-monitor-public → cces-watersheds`, with a separate constrained `SUBSCRIPTIONS → cces-watersheds` path. Keep the intermediate public Worker even without a custom domain. Keep the gateway's existing workers.dev ingest/control URLs; they are firmware dependencies.

## Retention and future commissioning

The migration observation period and rollback requirements still apply. Worker code, inactive-service credentials, production databases/KV, isolated test storage and existing backups were retained. Do not interpret disabled public access as deletion of those resources. No future deletion is scheduled by this document.

The dormant direct-ingest lift-station feature lacks RESEND_API_KEY. Do not turn its alert cron back on until a station is intentionally commissioned and its separate email delivery is configured and tested. It is independent of the working native watershed alert service.

Normal deployments must preserve `policy.json` settings and the currently enabled production bindings/secrets. Settings updates should inherit existing bindings, omit any credential values from source/logs and verify the readback. A staging test needing a public endpoint should be explicitly enabled for that isolated test and closed afterward; do not casually reactivate production shadow writes.

## Independent rollback operations

Use the Cloudflare API with existing authorized account credentials; no credential is stored here.

| Change | Independent rollback |
| --- | --- |
| Unused direct-ingest cron | After intentional commissioning, PUT the before snapshot's cron list to `/workers/scripts/cces-monitor-ingest/schedules`. Original cron: `*/5 * * * *`. |
| Retired importer / staging public endpoint | Only for a planned isolated test or coordinated rollback, POST that Worker's original `enabled` / `previews_enabled` values to `/workers/scripts/{name}/subdomain`. Do not enable stale source synchronization against production native IDs. |
| Sampled execution logs | PATCH only observability to its prior disabled state, inheriting bindings and preserving runtime settings. Existing code and secrets do not need replacement. |

All paths are account-scoped under `/accounts/{account_id}`. Re-enabling an endpoint does not restore an erased database; no database was erased. A full Worker/partition/firmware rollback is unnecessary for these configuration changes.

## Verification performed

Thirteen HTTPS checks passed: public apex/www, notifications page, restricted Moab wired-air feed, private Whitepine denial, four private Access entry redirects, native health and three newly closed service endpoints. The public signup page loading does not constitute a new email verification or delivery test. No test email was sent.

Post-change native scheduler state was healthy with no pending emergency replay or alert work; all 485 recorded queue rows were processed at that check. Native receipt and wired AQ records remained present. The next gateway heartbeat should be checked independently of HTTP page availability; these edits do not reboot the Heltec.

No full authenticated UI login, new subscriber email flow or Neon destination reconciliation was exercised during this metadata-only maintenance.
