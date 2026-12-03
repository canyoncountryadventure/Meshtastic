# SE Utah Watersheds public address

Public entry point: **https://seutwatersheds.pro/** and **https://www.seutwatersheds.pro/**. Both custom hostnames are attached to the `se-utah-watersheds` Worker. As of setup on December 2, 2026 (Mountain Time), Cloudflare activation and certificate issuance are pending the nameserver change reported saved in Hostinger. A public lookup still returned the former nameservers and parking page; do not report the custom domain live until activation, HTTPS, and dashboard data are verified.

The immediate alternate address is **https://se-utah-watersheds.raspy-lake-a7f4.workers.dev/**. Browser verification confirmed that it opens the public watershed dashboard directly, loads Pack Creek measurements and historical data, and omits private sign-in links and business branding. Existing public and private addresses remain intact.

`worker.js` deploys as `se-utah-watersheds`, compatibility date `2026-11-24`, with exactly one service binding:

| Binding | Type | Service |
| --- | --- | --- |
| `PUBLIC_PORTAL` | service | `cces-monitor-public` |

The existing public gateway remains responsible for station filtering, its read-only API allowlist, and removing visitor credentials. This entry point additionally rejects writes, strips visitor cookies and authorization, rejects redirects, and does not offer private sign-in routes. It has no database, secret, ingestion or private-dashboard bindings. Syntax validation passed. Host shell HTTP checks were blocked by its network route and do not count as application endpoint verification.

## Domain configuration

Cloudflare zone: `310a086eb1ea34f3f4e0b4a3734ac7eb` (Free). Assigned nameservers: `elma.ns.cloudflare.com` and `garret.ns.cloudflare.com`. The former nameservers were `aurora.dns-parking.com` and `nebula.dns-parking.com`.

The three email records shown in Hostinger were copied and verified in Cloudflare. The full DKIM public key was retrieved from public DNS to avoid screenshot transcription errors. Both email CNAMEs remain DNS-only.

| Type | Name | Destination / purpose |
| --- | --- | --- |
| TXT | `resend._domainkey.alerts` | Existing DKIM public key, unchanged |
| CNAME | `rsend.alerts` | `rsend.forge.rmta.net` |
| CNAME | `send.alerts` | `send.forge.rmta.net` |

The pending zone's scanned parking A record and www CNAME were replaced by Cloudflare-managed Worker hostname records. The original Hostinger DNS records were not modified. Preserve the email records and keep the private dashboard's authentication and addresses unchanged.

After propagation, verify zone activation, valid TLS, dashboard data, private-station denial and rejection of writes at both custom addresses. No extra email has been sent during this setup.

## Private domain separation

`monitor.canyoncountryecological.com`, `watersheds.canyoncountryecological.com`, `castlevalley.canyoncountryecological.com` and `fishlake.canyoncountryecological.com` all target the private `cces-monitor` Worker and retain Cloudflare Access. Only the public viewing entry point uses the SE Utah domain. `PUBLIC_ORIGIN` in `worker.js` is an internal request URL passed through the `PUBLIC_PORTAL` service binding; it is not an external fetch or browser redirect and does not select the private Worker by DNS. Public Pack Creek data was verified in the browser after reassignment.

## Public email alerts (December 2)
The public dashboard includes **Subscribe to email alerts**. The standalone `/notifications` page exposes only the email verification and personal rule forms. A second service binding, `SUBSCRIPTIONS` → `cces-watersheds`, forwards only `/api/watershed-public` with a strict action allowlist, same-origin JSON writes, an 8 KiB body cap, and the public session cookie; it never forwards owner cookies or authorization. Public stations are allowlisted. All other public routes retain read-only behavior and owner routes remain blocked. Verification links use the neutral `https://seutwatersheds.pro/notifications` address. Owner management shares the existing D1 alert_rules table. The workers.dev fallback rendered the signup and dashboard link, rejected unauthenticated rule access, and denied `/admin`. Custom-domain browser connection failed during verification despite an active zone; do not claim full end-to-end email verification until HTTPS and a real email sign-in have been tested.

## Moab public air monitoring — December 2, 2026

The public dashboard now includes Moab under Water and Environmental Sensors. Native public reads expose only wired AHT20 temperature and humidity and PMS5003 PM1, PM2.5 and PM10 concentrations, including timestamps and the PM screening indicators. The public relay independently filters Moab to `air_quality` with `source: heltec_wired`; other Moab observations, historical HOBO data, radio metadata, particle-count diagnostics and private station data remain restricted. Owner access is unchanged. The shared private station policy remains intact for subscriptions and other applications; public email subscription eligibility is unchanged. No firmware, ingest, alert configuration or sensor interval changes were made.
