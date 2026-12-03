# SE Utah Watersheds public address

Public entry points: **https://seutwatersheds.pro/** and **https://www.seutwatersheds.pro/**. Both custom hostnames are attached to `se-utah-watersheds`. The zone is active and both addresses returned HTTP 200 over HTTPS on December 3, 2026. The dashboard, public Moab wired-air data and `/notifications` page were verified; private station requests remain denied.

The immediate alternate address is **https://se-utah-watersheds.raspy-lake-a7f4.workers.dev/**. Browser verification confirmed that it opens the public watershed dashboard directly, loads Pack Creek measurements and historical data, and omits private sign-in links and business branding. Existing public and private addresses remain intact.

`worker.js` deploys as `se-utah-watersheds`, compatibility date `2026-11-24`, with two service bindings:

| Binding | Type | Service |
| --- | --- | --- |
| `PUBLIC_PORTAL` | service | `cces-monitor-public` |
| `SUBSCRIPTIONS` | service | `cces-watersheds` |

The existing public gateway remains responsible for station filtering, its read-only API allowlist, and removing visitor credentials. This entry point rejects general data writes, strips visitor credentials from measurement requests, rejects redirects, and does not offer private sign-in routes. Public subscription writes are the explicit exception described below. It has no direct database, secret or ingestion binding; `SUBSCRIPTIONS` is restricted in code to the public subscription API. The original setup's failed host-shell probes were superseded by successful December 3 HTTPS checks.

## Domain configuration

Cloudflare zone: `310a086eb1ea34f3f4e0b4a3734ac7eb` (Free). Assigned nameservers: `elma.ns.cloudflare.com` and `garret.ns.cloudflare.com`. The former nameservers were `aurora.dns-parking.com` and `nebula.dns-parking.com`.

The three email records shown in Hostinger were copied and verified in Cloudflare. The full DKIM public key was retrieved from public DNS to avoid screenshot transcription errors. Both email CNAMEs remain DNS-only.

| Type | Name | Destination / purpose |
| --- | --- | --- |
| TXT | `resend._domainkey.alerts` | Existing DKIM public key, unchanged |
| CNAME | `rsend.alerts` | `rsend.forge.rmta.net` |
| CNAME | `send.alerts` | `send.forge.rmta.net` |

The zone's original scanned parking A record and www CNAME were replaced by Cloudflare-managed Worker hostname records. The original Hostinger DNS records were not modified. Preserve the email records and keep the private dashboard's authentication and addresses unchanged.

Zone activation, HTTPS page/data access and a remaining private-station denial were verified December 3. DNS, mail records and private Access settings were preserved. This maintenance did not send a test email or complete a new email verification cycle.

## Private domain separation

`monitor.canyoncountryecological.com`, `watersheds.canyoncountryecological.com`, `castlevalley.canyoncountryecological.com` and `fishlake.canyoncountryecological.com` all target the private `cces-monitor` Worker and retain Cloudflare Access. Only the public viewing entry point uses the SE Utah domain. `PUBLIC_ORIGIN` in `worker.js` is an internal request URL passed through the `PUBLIC_PORTAL` service binding; it is not an external fetch or browser redirect and does not select the private Worker by DNS. Public Pack Creek data was verified in the browser after reassignment.

## Public email alerts (December 2)
The public dashboard includes **Subscribe to email alerts**. The standalone `/notifications` page exposes only the email verification and personal rule forms. A second service binding, `SUBSCRIPTIONS` → `cces-watersheds`, forwards only `/api/watershed-public` with a strict action allowlist, same-origin JSON writes, an 8 KiB body cap, and the public session cookie; it never forwards owner cookies or authorization. Public stations are allowlisted. All other public routes retain read-only behavior and owner routes remain blocked. Verification links use the neutral `https://seutwatersheds.pro/notifications` address. Owner management shares the existing D1 alert_rules table. The workers.dev fallback rendered the signup and dashboard link, rejected unauthenticated rule access, and denied `/admin`. The initial custom-domain browser connection failed before the completed HTTPS check. December 3 probes now return HTTP 200 for the public signup page; a fresh end-to-end email sign-in was not exercised by this maintenance.

## Moab public air monitoring — December 2, 2026

The public dashboard now includes Moab under Water and Environmental Sensors. Native public reads expose only wired AHT20 temperature and humidity and PMS5003 PM1, PM2.5 and PM10 concentrations, including timestamps and the PM screening indicators. The public relay independently filters Moab to `air_quality` with `source: heltec_wired`; other Moab observations, historical HOBO data, radio metadata, particle-count diagnostics and private station data remain restricted. Owner access is unchanged. The shared private station policy remains intact for subscriptions and other applications; public email subscription eligibility is unchanged. No firmware, ingest, alert configuration or sensor interval changes were made.

## Maintenance state — December 3, 2026

The authorized re-audit and maintenance pass disabled the unused `cces-monitor-ingest` five-minute cron and closed workers.dev/preview access for the retired watershed importer and acceptance/staging services. Their code, credentials and storage remain retained for rollback during the migration observation period. Do not reactivate the importer or its sync, or re-enable lift-station scheduling, as part of an ordinary deployment.

`cces-monitor`, `cces-mesh-remote`, `cces-monitor-public` and `se-utah-watersheds` now retain **1% sampled execution logs with query-string redaction**; traces are off for these four services. Preserve those settings on deployment. Sampling is not a complete error census and is not an account-wide cost cap. The authoritative minute scheduler, hourly restricted export, daily state-gauge sync, active service bindings, custom domains and Access policy remain intact.

See [maintenance policy and rollback](../maintenance/README.md) and the [December 3 audit](../platform-audit-2026-12-03.md).
