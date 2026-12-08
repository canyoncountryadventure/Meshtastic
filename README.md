# Meshtastic Environmental Network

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

Production monitoring runs on Cloudflare: [SE Utah Watersheds workspace](https://watersheds.canyoncountryecological.com/). The Heltec installed V18 by signed OTA and writes directly to D1. The familiar station selector, reading cards, charts, time ranges, calibration, CSV downloads and mesh routes open directly within the branded workspace.

See [current operations and verification](cloudflare/watersheds/README.md) and [portal deployment](cloudflare/monitor/README.md). The migration passed 24 cutover checks; the latest audit passed 53 JavaScript checks and 5 Python checks. Vercel/Neon remain retained rollback resources during observation. No manual Heltec flash is required.

The sections below retain the historical Vercel/Neon implementation record. The current Cloudflare operations record takes precedence for production settings and data paths.

## Email alerts

Open [Email alerts](https://meshtastic-ecru.vercel.app/alerts) from the dashboard header. Owner access uses the dedicated `ALERTS_ADMIN_KEY` environment variable, not the radio's ingest credential. Sessions last eight hours in a Secure, HttpOnly, SameSite cookie. `ALERTS_ENCRYPTION_KEY` encrypts the email provider credential in Neon; preserve it when redeploying.

The Meshtastic notification page is scoped to **Hidden Valley, Moab, Fishlake Hightop, and SMLA**, with station-specific temperature, battery, radio-signal, and delayed-station options. Creek and relay alerts are configured separately through [Moab Watersheds notifications](https://seutahwatersheds.vercel.app/notifications). Older Pack Creek defaults in the historical 20261014 migration no longer appear in the Meshtastic alert interface. Connect Resend using a sending API key and a verified sender email in the Email service section, then use Send test. Credentials never appear in the public page, GET response, or repository. No emails are sent until a provider and recipients are configured.

Each successful ingest evaluates fresh, calibrated measurements using the existing active rating curve, and atomically records a threshold crossing plus one queued email per recipient. Exactly 10 cfs does not trigger. A reading must fall below 9 cfs before another high-flow alert. Missing values, uncalibrated ultrasonic measurements, readings over three hours old, future timestamps beyond five minutes, and readings at or before the last evaluated timestamp are ignored. Discharge emails include the stage, rating version and extrapolation status. Saving settings rearms that rule for the next measurement observed after the save.

Email delivery uses a durable outbox, row locking, independent recipient retries and Resend idempotency keys. Up to four queued deliveries are attempted on each ingest or test request. Failed deliveries retry on subsequent telemetry after five minutes, with at most ten attempts and a 23-hour expiry to stay inside provider deduplication limits. Delivery does not depend on someone opening the dashboard. The legacy Meshtastic-only heartbeat is retired from automatic scheduling: its five active rules were migrated to `moab_watersheds` and the old rules disabled on November 28, 2026. The watershed heartbeat checks offline rules and dispatches the durable email outbox using `WATERSHED_DATABASE_URL` for alert state and `WATERSHED_ALERT_CONFIG_DATABASE_URL` for email configuration. Recovered stations cancel pending offline messages. The authenticated GitHub 30-minute schedule remains the fallback while the isolated Cloudflare scheduler is validated; the latter uses its own production-only `CCES_WATERSHED_SCHEDULER_SECRET` (not an ingestion or backfill credential). History labels `sent` as accepted by the provider, not confirmation of inbox delivery. Disabled/deleted rules or removed recipients cancel unsent messages. Alert errors do not reject stored telemetry.

Apply `migrations/20261014-email-alerts.sql` before deploying this feature. Run `node --test tests/alerts.test.mjs` for validation and auth checks. Run `ALERT_TEST_DATABASE_URL=<isolated branch URL> node tests/alerts-integration.mjs` only on a disposable Neon branch: it changes alert tables in that branch and mocks outbound email. It tests the real rating curve, strict crossing, concurrency, hysteresis, stale packets, encryption, delivery retry and cancellation.

## Active station identities

| Display name | Node ID | Decimal node number | Data |
|---|---|---:|---|
| Mini Me (formerly SMLA) | !fccdcc93 | 4241345683 | RAK4631 client and device telemetry |
| Cottonwood Relay 2 | !48d70845 | 1222051909 | RAK4631 router and device telemetry |
| Hidden Valley | !b57d051f | 3044869407 | Formerly Revived; temperature (°F) and battery (%) card |
| Moab (Heltec) | !a35a4bf4 | 2740603892 | Local HOBO BLE temperature and gateway |
| Fishlake Hightop | !5e021e35 | 1577197109 | HOBO temperature |
| It's a Swell Day | !742ecff5 | 1949224949 | MX2001 stage/temperature and SEN0313 stage |
| Cottonwood Creek (CC01) | !65165646 | 1695962694 | MB water stage and MX2001 stage/temperature |
| Cottonwood Relay (CC02) | !9093c167 | 2425602407 | Device battery and radio-link telemetry |
| Mill Creek | !6459c5bf | 1683604927 | Power Dam MX2001 stage/temperature and device telemetry |
| Thousand Lake Mountain | !9df66d7e | 2650172798 | HOBO temperature |

The former Soil Moisture / Rock Moisture radio `!77788479` has been repurposed as **Matheson Groundwater** on Moab Watersheds. The main Meshtastic dashboard no longer shows its old soil-moisture card or comparison option. This UI change does not modify historical observations, ingestion routing, or Matheson Groundwater data.

Pack Creek telemetry is retired. Its node `!c9f9f6e7` is acknowledged without storing new readings. Historical Pack Creek telemetry is deleted, while the stage–discharge curve and five rating points remain in `rating_curves` and `rating_curve_points`. SMLA's repurposed-node readings are retained. The former Revived radio is now Hidden Valley; the old Hidden Valley `!4aab9211` is hidden from the dashboard while stored history is retained. Readings before its October 5 repurposing are excluded from current health checks.

## Packet path

Field-node measurements → Meshtastic LoRa mesh → Heltec Gateway v4 → HTTPS POST to \`/api/ingest\` → Neon, based on the source node number:

- **Pack Creek** (1949224949), **Cottonwood Creek / CC01** (1695962694), and **Cottonwood Relay / CC02** (2425602407) write **only to \`moab_watersheds.creek_observations\`**. This table preserves original raw packets, sensor and radio metadata; the site reads it directly. The main Meshtastic history and station-health APIs use a read-only compatibility view in \`moab_watersheds\` for explicitly requested creek stations.
- **All other authorized radios** write to **\`neondb.telemetry_readings\`**.

The two databases belong to the same Neon project. There is no telemetry mirroring or background reconciliation. A database CHECK constraint prevents accidentally writing the three watershed nodes into \`neondb.telemetry_readings\`. Watershed-specific alerts, station settings and water-quality results remain in \`moab_watersheds\`. Main alert/rating **configuration** is preserved; it is not a second copy of sensor measurements. Swell Day MX2001 and SEN0313 readings are kept as separate sensor series. Pack Creek rating records remain available for future use.

The Heltec accepts these source packets **only from approved nodes**:

- HOBO standard environmental temperature (\`TELEMETRY_APP\`) and MX2001 custom \`MX\` stage/temperature packets.
- Device/battery telemetry.
- RAK SEN0308 soil raw \`SM\` version 1: 8 bytes, moisture %, ADC10, sequence. The soil firmware additionally broadcasts standard soil-moisture telemetry; the gateway stores the raw \`SM\` packet to avoid duplicating each measurement.
- Water-distance \`DS\` version 1: 24 bytes including raw distance, calibrated-stage validity, stage in millimeters, and sequence. **An uncalibrated or invalid stage is not presented as a measured creek level.**
- Legacy \`RK\` moisture/PIR packets from the previously approved nodes, where present.

The Heltec does not have to be renamed to track the field-node names. It uploads the numeric \`from\` identifier and sensor values; Vercel assigns \`station_name\` from its authoritative mapping.

The current Heltec branch is [Heltec-Gateway-v4](https://github.com/canyoncountryadventure/firmware/tree/Heltec-Gateway-v4). It is built by the GitHub Actions workflow [Build Heltec Gateway v4](https://github.com/canyoncountryadventure/firmware/actions/workflows/build_cca_heltec_gateway.yml). A completed successful run publishes \`downloads/Heltec-Gateway-v4.zip\` on the firmware repository's \`field-self-recovery\` branch. **Do not flash a binary from an older run** expecting it to have the new station allowlist.

The production gateway build injects \`HOBO_HTTP_GATEWAY_INGEST_KEY\` from the GitHub Actions secret. Keep that secret out of source control. For a normal Wi-Fi Unified OTA update, use the regular non-factory Heltec V4 application image; do not erase Meshtastic NVS and do not use the factory image.

## Dashboard behavior

Cottonwood Creek and Swell Day each have independent ultrasonic stage, MX2001 stage, and MX2001 temperature controls. The comparison graph keeps sensor stage series separate. Cottonwood Relay displays battery and radio-link status without requiring a temperature logger. Pack Creek has no live telemetry card; its rating records are retained. The former Soil Moisture card was removed after its radio was repurposed as Matheson Groundwater on Moab Watersheds.

Pack Creek rating curve version 1 is \`Q = 6.07187614 × (H − 0.22259098)^1.04237977\`, where \`H\` is calibrated stage in feet and \`Q\` is discharge in cubic feet per second. Its measured stage range is 0.2444–0.6904 ft; API responses identify values outside that range as extrapolated.

Known existing map coordinates are preserved. Precise locations for Pack Creek1, Wingate Moisture, and Cliff Sensor must be confirmed before they are added to the station map; no location is inferred from an informal node name.

The [watershed presentation page](https://meshtastic-ecru.vercel.app/watershed) is separate from the live telemetry dashboard; its example upper/lower creek dataset is not production sensor data.

## Verification

After installing the updated Heltec binary, check:

1. Hidden Valley uses !b57d051f (formerly Revived); !4aab9211 is excluded from dashboard cards and comparisons.
2. Cottonwood Creek and Swell Day temperature and calibrated stage reach \`/api/readings\` as \`environment\`/\`mx2001\` and \`water_distance\` as appropriate.
3. Soil's \`SM\` packet becomes a single \`soil\` record containing \`soil_moisture_percent\`; approved HOBO temperature becomes an \`environment\` or \`mx2001\` record.
4. \`/api/station-health\` shows the ten configured stations; the dashboard labels reflect those node IDs.

## Rating catalog repair (2026-11-29)

[Production readings API](https://meshtastic-ecru.vercel.app/api/readings?node=1949224949&hours=24) reads the active watershed curves from `moab_watersheds.creek_stations.rating_curve`, not the stale active curve flag in `neondb.rating_curves`. Pack Creek v6 calibration records are read from `creek_rating_measurements` (duplicate representations are deduplicated for display); Cottonwood Creek v2 field points are read from `creek_rating_points`. Mill Creek v2's three archived accepted calibration points remain in the central database, accessed via the dedicated email/config database connection rather than the replaceable integration connection. No stored coefficients, measurement records or historical telemetry are modified. The GET handler no longer invokes the old runtime migration routine. If the Mill calibration archive is unavailable, discharge calculations still use the authoritative active watershed equation and the response includes a warning. Ingest alert evaluation and the watershed history use the same active curves with explicit station IDs.

Verification: `node --test tests/watershed-rating-catalog.test.mjs`; [live production verification workflow](https://github.com/canyoncountryadventure/Meshtastic/actions/workflows/rating-catalog-verify.yml). Discharge is modeled from calibrated stage, with extrapolation status retained.

### South Cottonwood unified history (December 7, 2026 MST)

The private selector now lists a single **South Cottonwood** station (`!636eb002`). The application merges all 581 original observations from `!65165646` with post-reassignment observations from the replacement in the history, plots and CSV. The source node and installation epoch remain explicit. Historical rating V2 is applied before the history is merged; its two calibration points are displayed separately from the new, empty rating table. Historical values never populate replacement live-status cards. The original physical records remain under their original database node IDs; this is a read-time station merge, not a destructive rekey. No firmware change is required.
