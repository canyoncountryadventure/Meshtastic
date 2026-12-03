# Public watershed gateway

`worker.js` deploys as `cces-monitor-public` and retains its `WATERSHEDS` service binding to `cces-watersheds`. It exposes only the read-only public watershed application, filters station IDs, rejects writes, and never forwards visitor cookies or credentials to the native service.

It is now an internal service dependency of the neutral `se-utah-watersheds` public entry point. The public entry point uses `seutwatersheds.pro` and `www.seutwatersheds.pro`, active and verified over HTTPS on December 3; its workers.dev alternate remains available. Preserve both Workers and their service bindings.

By the user's December 2 instruction, `monitor.canyoncountryecological.com` and `watersheds.canyoncountryecological.com` now point to the private `cces-monitor` application and are covered by its existing Cloudflare Access policy. They no longer point to this public gateway. The retained Sign in target in this gateway is `https://monitor.canyoncountryecological.com/`, with no workers.dev address in that browser link.

The neutral public entry point strips sign-in links and business chrome. Browser verification after restoring the private custom domains confirmed public Pack Creek measurements still load. Domain reassignment does not change service-binding invocation of this gateway.

## Moab public air monitoring — December 2, 2026

The public dashboard now includes Moab under Water and Environmental Sensors. Native public reads expose only wired AHT20 temperature and humidity and PMS5003 PM1, PM2.5 and PM10 concentrations, including timestamps and the PM screening indicators. The public relay independently filters Moab to `air_quality` with `source: heltec_wired`; other Moab observations, historical HOBO data, radio metadata, particle-count diagnostics and private station data remain restricted. Owner access is unchanged. The shared private station policy remains intact for subscriptions and other applications; public email subscription eligibility is unchanged. No firmware, ingest, alert configuration or sensor interval changes were made.

## Maintenance state — December 3, 2026

The authorized re-audit and maintenance pass disabled the unused `cces-monitor-ingest` five-minute cron and closed workers.dev/preview access for the retired watershed importer and acceptance/staging services. Their code, credentials and storage remain retained for rollback during the migration observation period. Do not reactivate the importer or its sync, or re-enable lift-station scheduling, as part of an ordinary deployment.

`cces-monitor`, `cces-mesh-remote`, `cces-monitor-public` and `se-utah-watersheds` now retain **1% sampled execution logs with query-string redaction**; traces are off for these four services. Preserve those settings on deployment. Sampling is not a complete error census and is not an account-wide cost cap. The authoritative minute scheduler, hourly restricted export, daily state-gauge sync, active service bindings, custom domains and Access policy remain intact.

See [maintenance policy and rollback](../maintenance/README.md) and the [December 3 audit](../platform-audit-2026-12-03.md).
