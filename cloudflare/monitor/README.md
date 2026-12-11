# Fishlake Operations — December 10, 2026 MST

The dedicated Fishlake hostname now serves its own Operations workspace, including overview, alarms, pump data and owner administration. See ../fishlake/README.md for deployment, provisioning and notification setup. The host rejects legacy Moab administrative routes; authorized owners can still manage Moab from its existing monitor address. Existing client assignments and Access policy are retained.

The monitor source is reconciled with the deployed December 10 snapshot before adding Fishlake routes, preserving on-demand state gauge and V21 DM controls. watershed-data.js preserves the exact previously deployed monitor pH read helper independently of the newer standalone watershed application's data module. No watershed Worker was redeployed.

# CCES monitor watershed integration

## Castle Valley workspace retirement — December 7, 2026 MST

The standalone Castle Valley workspace is retired from the dashboard navigation and Overview, including its old client and pump hash routes and branded-host default route. The dedicated `cces-castlevalley-entry` Worker and `castlevalley.canyoncountryecological.com` custom domain were subsequently deleted, including its managed DNS record and Access destination. Cloudflare readback confirmed their absence; the shared monitor Worker, remaining domains, Access audience, policies and other settings were preserved. Client/site/station records, telemetry, polling, administrative setup and SE Utah Watersheds station visibility remain intact. Overview counts reflect only visible client workspaces. The production Worker was updated with a content-only deployment preserving existing bindings and settings.

## South Cottonwood replacement — December 7, 2026 MST

- Active station: **South Cottonwood**, former DYP 2, RAK4631/DYP-A08, `!636eb002` (1668198402). Private view only; automatic 60-minute telemetry continues via the existing DYP ingestion path in `cces-monitor`. No R14 rescue-poll or scheduled-DM support is claimed for this node.
- Retired station: **South Cottonwood (historical)**, `!65165646` (1695962694), destroyed in the flash flood. Preserve all 581 original telemetry rows and the original version 2 rating and two field points (0.85 ft → 6.6 cfs; 7.8 ft → 4,000 cfs). The old radio is blocked from new dashboard polling schedules and native ingestion is paused. Archive is private; no old observations are copied to the new node.
- Reassignment cutoff: 2026-12-08 01:52:26 UTC (December 7, 6:52:26 PM MST). Pre-cutover DYP2 bench/previous-site observations are retained in the DYP database but excluded from the new creek record. The Castle Valley Diversion station remains, with the DYP2 link removed.
- Replacement rating: `creek_stations.rating_curve` is NULL; no calibration points for 1668198402. New field points belong to this node's separate `creek_rating_measurements` record. Only explicitly valid calibrated DYP stage is converted to feet; discharge remains unavailable until a new active rating exists. Raw distance is not stage. The original rating never transfers to the replacement. The historical view defaults to 90 days to include the old record.
- Dashboard, registry, private API filters and monitoring source were updated. No radio flash, physical radio-name change, or external partner export expansion was performed. Existing archived partner-share scope is unchanged. Native watershed alert rules do not yet evaluate the separate DYP feed; no replacement notification rule was enabled.

## Station identity update — December 7, 2026 (MST)

| Current display name | Previous display name | Node ID | Decimal node number |
| --- | --- | --- | ---: |
| Castle Creek at Castleton | Castle Valley 3 | `!26966f7a` | 647393146 |
| Small Seed | Castle Valley 1 | `!6459c5bf` | 1683604927 |
| DYP01 | Castle Valley 2 | `!55ca0677` | 1439303287 |

Display names changed only; node identity, telemetry history, rating configuration, polling modes and intervals, and public/private visibility remain unchanged. Existing Heltec V20 R14 radio command aliases such as `CV3` remain valid; use `POLL CV3 READ ALL` or `SCHED 1 CV3 1HR HOBO` as documented. The rename does not require a firmware flash. The Castle Valley client/workspace and Castleton site name are unchanged.

`worker.js` preserves the deployed CCES dashboard, client workspaces, Cloudflare Access authentication, firmware controls and device polling controls. The watershed overview and Pack Creek pH chart read the native watershed D1 database. They no longer query Neon or Vercel. This is a server deployment; no radio flash is required.

`watershed-feed.js` rejects every identity except an authenticated administrator before accessing the watershed database. Private stations remain administrator-only, and responses use `Cache-Control: no-store`. Client workspace permissions continue to use the existing monitor database. The SE Utah Watersheds tab opens the full original watershed dashboard immediately: station selector, independent reading cards, discharge/temperature/pH/battery charts, time ranges, historical measurements, rating tables, CSV downloads, water quality and mesh routes. The duplicate summary-card page and unassigned DYP sensor panel were removed. Switching away and back retains the current station and chart range. Saved legacy `#mesh` links are normalized to `#watersheds` before the first view renders; the DYP-only screen cannot masquerade as the watershed tab. `watershed-view.js` owns only this dashboard frame, so background portfolio responses cannot replace it with another network's sensor cards. `watershed-dashboard.js` serves those details through `/watershed-app/` after administrator authorization. It forwards an internal owner session to the native service, validates mutation origins and strips internal cookies from responses. Clients cannot access that route.

Build with `node cloudflare/monitor/build.mjs` and test with `node --test cloudflare/monitor/watershed-feed.test.mjs cloudflare/monitor/watershed-dashboard.test.mjs cloudflare/monitor/watershed-view.test.mjs cloudflare/monitor/workspace-navigation.test.mjs`. Upload the manifest's module files to the existing `cces-monitor` Worker. Preserve existing settings and bindings, add `WATERSHED_DB` for D1 `63994aa2-c701-433c-8321-d2ea62564a04`, add service binding `WATERSHEDS` to `cces-watersheds` and secret `WATERSHED_OWNER_PASSWORD` using the existing native owner password, and remove obsolete `WATERSHED_PORTAL_DSN`. Never put that password in source or a plain variable. Preserve the existing daily state-gauge schedule. Do not replace `DB`, Cloudflare Access configuration, firmware KV or token-vault credentials.

The source snapshot was captured from the live Worker on December 2, 2026 before making this change. Its unrelated client, pump, station comparison and firmware management behavior is retained.

## Private addresses restored — December 2, 2026

The private dashboard uses `monitor.canyoncountryecological.com`; its watershed workspace uses `watersheds.canyoncountryecological.com`. Both hostnames now target `cces-monitor`, alongside the existing Castle Valley and Fishlake hostnames. All five destinations, including the retained legacy workers.dev address, are covered by the same Access application. The application's primary domain is the branded monitor address. Its audience, identity provider, 24-hour session settings and existing allow-policy rules were preserved.

Legacy workers.dev browser GET/HEAD page requests redirect to the branded monitor address with their path and query intact. API requests and non-GET actions are not redirected. Internal service origins and firmware download endpoints remain unchanged. The public proxy's sign-in destination also uses the branded monitor address.

Browser checks confirmed all four branded private addresses reach the existing Access sign-in page for their own hostname. Public readings still load through the separate public Worker. All 12 monitor regression checks pass, along with direct redirect/path/query/API assertions. Authenticated browser sessions were not available for a post-login visual check.

## Manual firmware installation tracking — December 2, 2026

The Moab gateway was locally updated over Wi-Fi from VS Code to [Heltec V20 R1](https://github.com/canyoncountryadventure/firmware/tree/Heltec-Gateway-v20). The exact application image and SHA-256 are documented in that release README. The operator confirmed the local flash; its AQ V20 responses confirmed basic wired sensor operation. The gateway's retained cloud OTA marker can still be V19 because the local transfer did not perform a signed cloud deployment.

The firmware manager now reports the installed revision from the latest installation evidence, separately displaying the raw last cloud OTA marker. An audited `manual-install` action records the registered release and previous marker without rewriting historical heartbeats or authorizing OTA. A subsequent verified cloud boot or a changed reported marker supersedes the older manual record. The release's installation button and server-side duplicate-install check use the same resolved revision. Manual records are operator-confirmed, not remotely attested firmware hashes. Configuration revision 41 remains OTA-disabled. No device flash, reboot, credential change or telemetry mutation was performed to reconcile the display.

The production monitor Worker was updated using content-only deployment, preserving all ten bindings and its daily schedule. A live D1 readback resolved V20 R1 and the separate V19 OTA marker; the deployed module was checked for the new logic. An authenticated post-login visual check was not available.

## Notifications and public subscriber management
The owner-only Administrative workspace now contains a Notifications & Alerts card linking to `/watershed-app/notifications` in a new tab behind the existing Access policy. The private watershed toolbar contains only its title and Refresh measurements; notifications are no longer shown there. Notification rules include both owner-created alerts and public-subscriber rules, labeled with their verified email. Administrators can edit thresholds, public stations, enabled state or delete public rules. A public rule must retain its verified recipient and cannot target private stations. The native D1 alert engine and existing rules remain intact; no firmware update is required.

## Maintenance state — December 3, 2026

The authorized re-audit and maintenance pass disabled the unused `cces-monitor-ingest` five-minute cron and closed workers.dev/preview access for the retired watershed importer and acceptance/staging services. Their code, credentials and storage remain retained for rollback during the migration observation period. Do not reactivate the importer or its sync, or re-enable lift-station scheduling, as part of an ordinary deployment.

`cces-monitor`, `cces-mesh-remote`, `cces-monitor-public` and `se-utah-watersheds` now retain **1% sampled execution logs with query-string redaction**; traces are off for these four services. Preserve those settings on deployment. Sampling is not a complete error census and is not an account-wide cost cap. The authoritative minute scheduler, hourly restricted export, daily state-gauge sync, active service bindings, custom domains and Access policy remain intact.

See [maintenance policy and rollback](../maintenance/README.md) and the [December 3 audit](../platform-audit-2026-12-03.md).
