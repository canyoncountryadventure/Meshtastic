# Native Cloudflare watershed monitoring

## Castle Creek comparison — December 7, 2026 MST

The public and private station selectors group Castleton, Above Diversion and Daystar Diversion together under Castle Creek. The read-only comparison view preserves individual station pages, shows latest discharge and local stage with observation times, and charts available discharge on a common time axis (12 h, 24 h, 7, 14 or 30 days). Missing discharge is not zero; gaps over three hours remain disconnected. Castleton stage is not a substitute for an established discharge rating. External state gauge requests use existing on-demand endpoints and do not persist observations. No radio, polling, database or access changes were made. The deployed asset readback and source-level zero, missing-value, daily-series and gap checks passed; no authenticated visual browser test was performed.

## Puff Daddy — December 7, 2026 MST

Private battery-only Heltec V4 client, node `!1ba56484` (463824004). Registered in D1; native device telemetry accepted, other packet types rejected for this node. Dashboard uses the battery-only layout; installed firmware unverified. Public station filters exclude the node. No gateway firmware update or DM polling configuration was made; actual receipt remains unverified.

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

## Production status — December 3, 2026

Production ingestion, monitoring, owner administration, public subscriptions, alerts and emergency replay run on Cloudflare. The current Moab application is **Heltec V20 R1**, manually flashed over local Wi-Fi on December 2 after the verified V18 endpoint migration and V19 elapsed-time rescue scheduler. The operator received `AQ V20` replies and native storage now contains real `heltec_wired` air-quality observations. No additional flash was performed by the December 3 maintenance.

The [branded watershed workspace](https://watersheds.canyoncountryecological.com/) opens the original watershed dashboard directly, with its station dropdown, independent instrument readings, graphs, time ranges, historical measurements, calibration tables, CSV export and mesh routes. The current values share one station card with internal metric sections; every value, timestamp, trend, warning and source note remains available. Metrics use up to three columns on desktop and two on phones; the graph and subsequent sections are unchanged. It preserves station/range selection across tab visits and does not render the unrelated unassigned DYP sensor panel. Its overview and pH chart now read D1. The former Neon overview connection and external dashboard shortcut were removed. See [portal source and deployment](../monitor/README.md).

The [native application](https://cces-watersheds.raspy-lake-a7f4.workers.dev/) and [health endpoint](https://cces-watersheds.raspy-lake-a7f4.workers.dev/health) remain the service origin. Public data excludes private stations, except for the explicitly approved Moab wired-air observation feed. The branded workspace retains Cloudflare Access and restricts watershed details to its existing administrator.

## Resources

| Resource | Identity |
| --- | --- |
| Native application/writer | `cces-watersheds` |
| Watershed D1 | `63994aa2-c701-433c-8321-d2ea62564a04` |
| Emergency telemetry KV | `942a9e6dd6144b82bbb30fbbea27784c` |
| Branded monitoring portal | `cces-monitor` |
| Gateway remote control and sensor 1/2 ingest | `cces-mesh-remote` |
| Monitor D1 | `850bb203-caac-4695-bcc9-7ac10f97ad49` |
| Isolated acceptance D1 | `7f48067f-accd-4d7e-8b6c-3e165d453862` |
| Retained legacy source | Neon `bold-darkness-87270381` / `moab_watersheds` |
| Installed gateway application | [Heltec V20 R1](https://github.com/canyoncountryadventure/firmware/tree/Heltec-Gateway-v20) |

Sensors 1 and 2 retain their independent Cloudflare route. `mesh-remote.js` retains the deployed gateway Worker, including its native D1 pH route. Device identity, PKI, channels, Wi-Fi, calibration, allowlist, polling, watchdog and recovery settings are preserved. The firmware's `HELTEC-GATEWAY-V14` string identifies its retained protocol. After a manual Wi-Fi update, the cloud applied-OTA label can retain the previous signed deployment; use the verified application artifact, `AQ V20` reply and received wired packets to identify this V20 installation.

## Preserved data and alerts

The restored backup verified **36,659 source rows across all 20 watershed tables** by full normalized content hashes: 30,187 observations, 5,991 water-quality records and 481 support/configuration rows. Original IDs, exact timestamps, raw payloads, zero values, station identities, ratings, calibration, QA/QC, alert state and deleted-observation tombstones are retained. Three legacy Mill Creek calibration points are separately retained in `archived_rating_points`. No curve was refitted.

Native IDs advance above imported IDs without reusing deleted IDs. Stable packet identities make gateway retries idempotent. Direct Heltec BLE identities also include observation time because their sequence-based packet IDs restart after gateway boots. Existing legacy retries still deduplicate, and deletion tombstones remain enforced. Whole valid batches commit with their durable alert work. The live acceptance replayed an actual native MX2001 packet and confirmed that it still had exactly one stored observation.

Use PostgreSQL `row_to_json(t)` for exports through connectors that otherwise round timestamps. The legacy importer remains paused; do not reactivate source synchronization against native high-water IDs. Preserve the independent ZIP and restored SQLite backup.

The previously authorized real Resend migration test was accepted. Provider acceptance does not confirm inbox delivery; the connected mailbox differs from the test recipient. No additional email was sent by the December 2 checks. Credentials remain in secret bindings. The gateway Worker’s existing `GATEWAY_KEY` was converted atomically from a plain setting to `secret_text` during the December 2 audit, without changing its value or the device configuration.

Alerts preserve strict crossings, hysteresis, freshness limits, offline resets, subscriber ownership, separate MX2501 handling, durable outbox entries, recipient claims, bounded retries and existing Resend idempotency keys. Native cron runs every minute and records its outcome and timestamp in `scheduler_health`. Production `/health` now returns HTTP 503 when that execution is missing, failed, more than five minutes old or implausibly future-dated, or when ingestion, alerts or backup are disabled. Staging does not require production cron.

D1 outages are acknowledged only after durable KV storage succeeds. Each scheduled pass replays at most 25 packets; backups are removed only after confirmed storage or a deletion tombstone. KV is the selected emergency buffer, separate from the independent historical backup. The real deployed isolated acceptance passed 12 checks for outage storage, retry safety, failed-replay retention, recovery into D1, exact raw/zero preservation and removal only after confirmed recovery. Its D1 and KV are isolated from production, alerts are disabled, and its temporary credential and public route were removed after acceptance. See `backup-final-verification-2026-12-02.json`. The December 2 audit also verified D1 Time Travel bookmarks for both production databases at cutover (`2026-12-02T06:45:00Z`) and at the time of the audit. This confirms recovery checkpoints are available; no production restore was performed.

## Build and verification

```sh
node cloudflare/watersheds/build.mjs
node cloudflare/watersheds/build-app.mjs
node cloudflare/watersheds/build-backup-acceptance.mjs
node cloudflare/monitor/build.mjs
node --test cloudflare/watersheds/worker.test.mjs cloudflare/watersheds/native.test.mjs cloudflare/watersheds/app.test.mjs cloudflare/monitor/watershed-feed.test.mjs cloudflare/monitor/watershed-dashboard.test.mjs cloudflare/monitor/watershed-view.test.mjs cloudflare/monitor/workspace-navigation.test.mjs tests/emergency-telemetry-backup.test.mjs cloudflare/vercel-retirement/retirement.test.mjs tests/watershed-rating-catalog.test.mjs
python3 cloudflare/watersheds/transfer_test.py
python3 tools/check_cloudflare_test.py
python3 tools/check_cloudflare.py --ratings
```

Use Node 24 for real SQLite transaction tests. **53 JavaScript checks (including the two legacy catalog regression checks) and 5 Python checks pass**, including initial dashboard entry, tab-return state retention and refresh behavior. CI repeats the checks and builds, including changes to the packaged dashboard assets. The manual health workflows share the same scheduler-aware checker. Production rating verification uses Cloudflare and its currently published curve and point catalog, rather than the retired Vercel endpoint or a hard-coded old Pack Creek curve version. Earlier isolated deployed writer and app runs each passed 19 checks. The December 2 live production run passed **24 checks**: health/scheduler, water quality/ratings, privacy, existing owner credentials, CSRF, ingest/control auth, real-packet replay, current portal overview/pH and embedded private history. Its sanitized receipt is `cutover-verification-2026-12-02.json`; the original is in isolated `native_acceptance_runs` under `production-cutover-20261202-v2`.

Temporary verification bindings, production credentials and cron were removed from staging after the successful run. Unrelated legacy tests contain separate historical assumptions; these results do not imply every legacy repository test passes.

## Operations and rollback

Production settings: `APP_MODE=production`, `INGEST_ENABLED=true`, `ALERTS_ENABLED=true`, `ADMIN_WRITE_ENABLED=true`, `RUN_APP_ACCEPTANCE=false`. Preserve `DB`, `BACKUP`, owner/ingest/email secrets, compatibility date `2026-12-01`, 100 ms CPU limit and sampled logs. Cron is `* * * * *`. Staging remains on isolated test D1. Never enable destructive acceptance on production history.

The retained Vercel URLs are compatibility/rollback resources. Their automatic GitHub heartbeat/backfill workflows and Git-triggered deployments are retired. The later [dependency audit](dependency-audit-2026-12-02.md) found a separate daily Vercel heartbeat. It is now retired: root cron configuration is empty, the old endpoint returns HTTP 410, and the production Meshtastic deployment uses the [compatibility-only source](../vercel-retirement/README.md). API requests forward to Cloudflare and pages redirect there. No Vercel, Neon or Google service is required for native ingestion or emergency replay. The four obsolete legacy notices remain historical source records and were not sent or replayed. The old Cloudflare alert proxy and source importer have no cron, and `SYNC_PAUSED=true` stays set. **Retain Vercel, Neon and backups throughout the December observation period.** The required 72-hour independent observation cannot be declared complete on December 2.

The existing paid Workers plan and $5 monthly budget target remain. No R2 or extra subscription was enabled. Deployment settings do not create an account-wide invoice cap.

**CatMate stays in Neon by the user’s December 2 instruction.** Its `catmate_control` database shares the `MeshtasticDB` project and main branch with the legacy databases. Keep that project, branch and compute. The remaining legacy history now has verified snapshots in D1 `legacy_migration_archive`: nine curve versions, 53 point-version records, 40 sent-email records, five disabled old rule snapshots, seven migration markers and all 32 Google Sheet backup rows. SHA-256 verification passed for all 146 records. Archived snapshots do not activate curves or dispatch messages. The old Google queue had no pending rows, but two Moab packets marked synced had collided with older sequence IDs. Those two measurements were recovered with original observation/reception times and raw JSON; the server fix prevents the same loss after future gateway restarts. Google Sheets is retained as a historical archive, not a live ingestion dependency. Do not claim account-wide deletion readiness. Rollback requires coordinating alert ownership and reconciling Cloudflare-only records before restoring the exact V17 R5 endpoint build. Never factory erase the gateway or discard new measurements.

## Downstream hourly export

The separate [restricted hourly Neon export](../paul-share/README.md) is active and its first scheduled run was verified on December 2 at 1:00 PM MST. Preserve this Worker, its limited database role and `paul_share` schema while the external connection is needed. It shares only the explicitly approved station/measurement fields and enforces the Mill Creek time exclusion. Neon remains a downstream copy; it is not required for native ingestion, alert processing or KV recovery.

## Moab wired air sensors — December 2, 2026

Moab now displays the Heltec V20 wired AHT20 air temperature in °F, relative humidity in %, and PMS5003 atmospheric PM1, PM2.5 and PM10 in µg/m³. Each value has its observation time; charts, recent measurements and CSV exports include the new fields. The current temperature never falls back to the retired HOBO. Historical HOBO temperature remains labeled separately and chart lines never join the two sensors. Moab's wired air observations are now public; other Moab telemetry remains private.

The existing firmware emits `type: air_quality`, `source: heltec_wired`, `temperature_c`, `relative_humidity`, and `pm1_ug_m3` / `pm25_ug_m3` / `pm10_ug_m3`. Native ingest validates complete PMS or AHT groups independently, preserving genuine zeros and partially available instruments. Celsius is retained in storage and converted only for display/export. No firmware change is needed. Send `AQ AUTO 60` to Heltec Hub to save the operator's requested hourly upload interval; `AQ AUTO OFF` stops uploads. `AQ READ` only returns a DM reading and does not itself store an observation.

Verification: 29 native application, ingest, Moab frontend and authenticated dashboard tests passed, including source isolation, zero preservation, duplicate retries and public privacy. Run `node --test cloudflare/watersheds/air-quality.test.mjs cloudflare/watersheds/native.test.mjs cloudflare/watersheds/app.test.mjs cloudflare/monitor/watershed-dashboard.test.mjs`. Production service health and scheduled alert processing were healthy after deployment. Real automatic wired uploads are now verified in D1. The December 3 audit inspected a 9:17 AM MST observation containing 14.05 °C (57.29 °F), RH 60.54% and PM1/PM2.5/PM10 of 0/0/0 µg/m³.

### Moab particulate screening indicators

The private Moab station now shows green/yellow/orange/red/purple/maroon PM2.5 and PM10 indicators against the [EPA AQI concentration breakpoints](https://aqs.epa.gov/aqsweb/documents/codetables/aqi_breakpoints.html) (40 CFR 58 Appendix G, 2024 revision). Each card includes an expandable full reference scale in µg/m³. PM1 uses the same concentration bands as PM2.5 for an explicitly non-regulatory local screening proxy; its labels are Low, Moderate, Elevated, High, Very high and Extreme. No official PM1 AQI is claimed. These are comparisons of the latest sensor snapshot, not official 24-hour AQI or NowCast values. Missing or invalid measurements and readings older than two hours are neutral gray. The recorded concentration, timestamps, upload intervals and private-station rules are unchanged. This is a frontend-only change and needs no firmware update.

## Moab public air monitoring — December 2, 2026

The public dashboard now includes Moab under Water and Environmental Sensors. Native public reads expose only wired AHT20 temperature and humidity and PMS5003 PM1, PM2.5 and PM10 concentrations, including timestamps and the PM screening indicators. The public relay independently filters Moab to `air_quality` with `source: heltec_wired`; other Moab observations, historical HOBO data, radio metadata, particle-count diagnostics and private station data remain restricted. Owner access is unchanged. The shared private station policy remains intact for subscriptions and other applications; public email subscription eligibility is unchanged. No firmware, ingest, alert configuration or sensor interval changes were made.

## Maintenance state — December 3, 2026

The authorized re-audit and maintenance pass disabled the unused `cces-monitor-ingest` five-minute cron and closed workers.dev/preview access for the retired watershed importer and acceptance/staging services. Their code, credentials and storage remain retained for rollback during the migration observation period. Do not reactivate the importer or its sync, or re-enable lift-station scheduling, as part of an ordinary deployment.

`cces-monitor`, `cces-mesh-remote`, `cces-monitor-public` and `se-utah-watersheds` now retain **1% sampled execution logs with query-string redaction**; traces are off for these four services. Preserve those settings on deployment. Sampling is not a complete error census and is not an account-wide cost cap. The authoritative minute scheduler, hourly restricted export, daily state-gauge sync, active service bindings, custom domains and Access policy remain intact.

See [maintenance policy and rollback](../maintenance/README.md) and the [December 3 audit](../platform-audit-2026-12-03.md).

## Mill Creek replacement radio — December 6, 2026

The operator reassigned Spare RAK `!4aab9211` (`1252758033`) to Mill Creek / Power Dam, using RAK V12 with MX2001 + MX2501 and ultrasonic disabled. The current dashboard, public station policy, pH ingest/read whitelist, notifications and DM controls use the replacement node. Existing Mill Creek rating coefficients and accepted calibration points are retained. The retired node `!6459c5bf` (`1683604927`) and its measurements remain archived in D1; no observations are deleted or reassigned. Earlier Spare RAK observations are excluded from the new station view using a December 6, 5:00 PM MST (`2026-12-07T00:00:00Z`) display boundary. Publication does not prove a logger BLE connection or delivery of new water readings.

### Public and private radio visibility (December 7)

The replacement RAK remains **Mill Creek** on both watershed dashboards. **Old Mill Creek** remains disabled for ingestion, and is selectable only by the owner for historical observations. **Mom's Radio** (formerly Mini Me) is also owner-only. The authenticated private-station endpoint supplies their labels; neither radio is part of the public selector or telemetry API.

**DYP 1** and **DYP 2** appear in both watershed dashboards. Bind `DYP_TELEMETRY` to the existing monitor D1 database when deploying this application. The dashboard reads only these two nodes' raw distance, validity, battery estimate, and voltage from that database; it does not reroute ingestion, expose packet payloads, or report the test distance as stream stage or discharge. No historical data are copied or deleted.

The same day, the former Old Mill Creek radio became **Castle Valley 1** (owner only), and DYP 1 became **Castle Valley 2** (public and owner). Both retain their node numbers. The previous Power Dam readings remain stored under their original radio ID, but the Castle Valley 1 dashboard excludes readings before December 7 UTC and does not apply the old Mill Creek rating to the relocated radio. The active **Mill Creek** remains node 1252758033. DYP 2 is unchanged.

Later that morning the owner made **Castle Valley 1** public as well. Both Castle Valley radios appear with hardware labels in both views. The old Power Dam history and rating remain excluded from Castle Valley 1's public responses, including the pH endpoint. The station header shows the radio separately from the instrument; out-of-date inventory is not guessed. Mom's Radio remains private.

### South Cottonwood unified history (December 7, 2026 MST)

The private selector now lists a single **South Cottonwood** station (`!636eb002`). The application merges all 581 original observations from `!65165646` with post-reassignment observations from the replacement in the history, plots and CSV. The source node and installation epoch remain explicit. Historical rating V2 is applied before the history is merged; its two calibration points are displayed separately from the new, empty rating table. Historical values never populate replacement live-status cards. The original physical records remain under their original database node IDs; this is a read-time station merge, not a destructive rekey. No firmware change is required.

### Instrumentation audit — December 7, 2026 MST

All 17 selectable stations and the retired South Cottonwood record have an Instrumentation identity block: hardware, sensor inventory, last established installed firmware, intended firmware target where applicable, and verification evidence. Live gateway heartbeat confirms Heltec V20 R14 (phase 4); newer archived R17 is not installed merely because it exists. Pack Creek V11 is last documented; South Cottonwood V11 is last operator-confirmed. V12 and Seeed V9 are deployment targets where field VERSION evidence is unavailable. Conflicting Thousand Lake Mountain board records and uncertain relay hardware are explicitly unverified. State gauges 9920/9921 have no local mesh firmware. Both Small Seed and Castleton reported identical HOBO logger IDs; current physical pairing requires confirmation. Public proxy strips private station metadata; no sensor assignment, rating, polling, or firmware was changed. Inventory is an as-of audit, not automatic firmware discovery.

### Compare stations — December 7, 2026 MST

The **Compare stations** button at the upper right of the stream-monitoring hero opens the multi-station comparison workspace. Choose two to six authorized stations, one parameter and a shared 12-hour to 30-day window. Presets include Castle Creek, stream discharge, stream temperature, pH, ambient temperature, stage change and state daily discharge. Source data are requested only for selected stations; state gauge series remain on-demand and are not persisted. Station choices come from the authorization-filtered station selector; private stations are not offered by the public proxy or accepted by its telemetry API.

Methods: local rated discharge versus state-published hourly discharge; Pack Creek discharge uses MX2001 only. Water temperature uses stream MX2001 measurements, excluding groundwater and ambient readings. pH requires valid MX2501 observations. Ambient HOBO and wired AHT20 measurements remain independent; the existing public/owner data policy is unchanged. Stage change is relative to each instrument's first valid reading in the window, not a common vertical datum. State daily means remain distinct from hourly observations. The chart breaks across long gaps and instrument/epoch/rating changes. No missing values are replaced with zero. Summaries use observed-sample medians, ranges and counts; overlap is common UTC hour/day bins, not exact paired samples or time-weighted averages. Shared logger IDs trigger a non-independence warning. The CSV retains timestamps, source node, installation, sensor, rating version, original values and stage baseline. No firmware, polling or station assignments changed.

Validation: JavaScript syntax and 13 functional checks (authorization-filtered choices, sensor/metric eligibility, no uncalibrated flow, source separation, pH validity, stage baseline, daily means, gaps, median, chart/table/export, and missing-data behavior). Production deployment confirmed; authenticated browser visual QA not performed.

### Watershed Analytics workspace — December 7, 2026 MST

One upper-right **Watershed Analytics** button opens seven collapsible, read-only research tools: Scientific Analysis Lab, Hydrologic Event Explorer, Diurnal Heat Maps, Rating Curve Laboratory, Hydrologic Calendar, Station Health Score and Historical Replay. The public/owner station catalog is inherited from the existing authorized selector, including the three Castle Creek stations. Data is fetched on demand through existing authorized history and rating endpoints, and external state observations remain on-demand, without local persistence. The workspace clears cached private results on close or loss of owner access; no firmware, polling, rating or telemetry records are modified.

Methods: correlation/regression use common UTC-bin medians (hourly or coarser in sampled windows); Spearman uses average ranks for ties. Positive lag means X precedes Y; lag scans are exploratory, require at least eight pairs and do not establish causation or travel time. Rolling 24-hour means require at least half the expected bins. Before/after split uses Mountain Time dates. Event candidates are contiguous threshold exceedances, with an automatic median + robust deviation threshold or manual threshold; gaps split events, volume integrates only above-threshold intervals via trapezoids and is not total runoff or baseflow-separated volume. Heat maps use Mountain Time date/hour medians and leave missing cells gray. Calendar displays observed-sample statistics. Rating curves are read-only, candidate power curves use a fixed stage offset and log-linear fit with at least three distinct positive included stages; historical and new installations remain separate. Rating versions, residuals and candidate RMSE are displayed. Health is an observational heuristic: daily presence (50%), freshness declining linearly over 48 hours (30%), fresh battery percentage (20% when available); missing battery renormalizes weights, failed requests are unscored, external gauges are scored for source availability only. Replay uses the last observation at or before the cursor, marks stale values and never interpolates. Long windows of 90 days and one year use existing sampled local histories; heat maps and event detection require 7–30 days. Public/owner access and data availability remain authoritative. Verification: syntax and 19 deterministic functional checks passed; deployment readback confirmed. Full authenticated browser visual and end-to-end live request testing not performed.

### Independent scientific analysis axes

The Scientific Analysis Lab has separate X and Y station and variable controls, and its own analysis window and optional Mountain Time before/after date. Shared controls are hidden while the lab is open. Both axes inherit the authorized station catalog and preserve independent selections. New variables include MX2001 stage, explicitly valid calibrated ultrasonic stage, state-published gauge height and environmental temperature (exposure/medium may be unverified). Raw sensor distance is separate. Stage values retain their local datums and instrument/installation provenance; correlation is not proof of causation or datum agreement. Both axes are checked for access before displaying results. JavaScript syntax and ten deterministic functional checks passed; production deployment confirmed; authenticated browser visual verification not performed.

### Extended historical analytics

All time-dependent Watershed Analytics tools now support 7, 14, 30, 90 and 180 days, one year, two years, the local archive beginning November 25, 2025, and custom inclusive Mountain Time dates (up to a two-year window). The lab has its own date controls. Rating calibration records are not subject to the observation date range. Station health evaluates reporting presence over the selected period and freshness/battery as of its end. The station-specific history endpoint accepts `analytics_start` and `analytics_end` ISO timestamps; it validates range and authorization, preserves native-resolution observations and existing station/installation cutovers, and rejects oversized local queries instead of truncating them silently (25,000 native observations or 12,000 per DYP telemetry type). Two erroneous pre-2025 local timestamps are excluded from analytics without deleting original data. External gauge history is retrieved on demand in 90-day blocks, deduplicated and clipped to the requested range; unavailable blocks/series are flagged. The local archive option is not a claim of full state-gauge history. No new database storage or firmware changes. Deployment readback, JavaScript syntax and twelve deterministic functional checks passed; full authenticated browser and live external-gauge end-to-end testing were not performed.

### Six additional research tools — December 7, 2026 MST

Watershed Analytics now includes 13 collapsed panels. The new tools reuse the authorized station catalog and native-resolution date-range endpoint; no new persistence, polling or firmware is required. **Sensor agreement** pairs hourly medians of calibrated HOBO and ultrasonic stage within an installation epoch/source node, and reports ultrasonic minus HOBO bias, MAE, RMSE, sample SD and descriptive Bland–Altman limits (bias ± 1.96 SD). Datum offsets and serial dependence may affect agreement. **Flow duration** uses interval-average discharge weighted by observed consecutive intervals of at most three hours; uncovered gaps are excluded, coverage and Q10/Q50/Q90 reported, not a climatological curve. **Hysteresis** detects threshold-based discharge candidates from hourly bins and compares pH or stream temperature before/after observed peaks. Incomplete boundaries and sparse limb pairs are flagged; no causal interpretation or hysteresis index is inferred. **Groundwater** applies existing Matheson U18 sensor-depth/casing-elevation corrections, separates TROLL and MX2001 installations, reports adjacent local-day median changes and exploratory streamflow correlation/lag using UTC-day medians. Rising water level is not proof of recharge. **Water quality** separates continuous pH/temperature from the public field archive (5,991 records at audit), supports all archived sampling dates or selected window, uses catalog units and user-defined screening limits; unspecified units disable screening, nonnumeric/censored observations are not substituted, positive numeric E. coli samples can yield a descriptive geometric mean, not a regulatory criterion. **Reports** generate self-contained local HTML and a printable browser view (Print / Save as PDF); include selected series, instrumentation, methods, limitations and optional completed same-session panel results, with timestamps and access scope. Private reports can contain authorized private measurements and are not uploaded. Changes to relevant controls clear stale results; closing analytics or losing owner access clears results/cache. Long-range axes and report timestamps include years. Verification: 16 numerical/structural checks passed, final syntax and deployment readback confirmed. Authenticated browser interactions, full report printing and external data end-to-end were not independently tested.
