# Public watershed portal

`worker.js` is a source snapshot of the live `cces-monitor-public` Worker taken during the December 2 platform audit. No live code or settings changed during the snapshot.

This Worker serves `monitor.canyoncountryecological.com` and `watersheds.canyoncountryecological.com`. It is required even though its workers.dev and preview endpoints are disabled. Preserve its `WATERSHEDS` service binding to `cces-watersheds` and its two custom domains.

It exposes only the read-only public watershed application, filters station IDs, rejects writes, and never forwards visitor cookies or credentials to the native service. The Sign in link points to the separate private `cces-monitor` Worker, whose workers.dev domain, Castle Valley domain and Fishlake domain are covered by the existing Cloudflare Access application. No Access policies were changed by the audit.

The audit confirmed public pages, assets and Pack Creek data return HTTP 200; private Moab requests and administrative GET requests return HTTP 403; public POST requests return HTTP 405. Private portal URLs redirect to Cloudflare Access sign-in. This snapshot provides a reproducible deployment source for the previously dashboard-managed public Worker. Its trailing newline is normalized.
