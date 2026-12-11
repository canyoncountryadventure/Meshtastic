# Fishlake Operations

Dedicated private workspace at https://fishlake.canyoncountryecological.com/. Cloudflare Access and existing client assignments protect it; administrator mutations require same-origin POST. Fishlake host rejects legacy Moab administration endpoints.

POS Seed !c22d7fec is the Doctor Creek station radio. RAK !48d70845 is retired from Fishlake intake and polling. Run promote-seeed.sql once against existing deployments; former assignment and event tables are archived, and original bench records remain archived and their measured observations are carried into station history with a commissioning label and original timestamps. New Seeed reports drive the overview, alarm history and assigned-client view. Real automatic packets enter fishlake_events; UNKNOWN and diagnostic DM replies cannot clear an alarm. Backlogged packets retain gateway observation time. Separate gateway and station offline conditions are evaluated every minute by cces-fishlake-sentinel. No synthetic production observations are inserted.

Use schema.sql as an additive D1 migration in cces-monitor. Deploy receiver.js and data.js to cces-fishlake-sentinel; deploy monitor/build.mjs output to cces-monitor preserving all bindings, Access settings and schedules. Both Workers require the same separate FISHLAKE_GATEWAY_KEY secret. Provision it locally on the Heltec using the owner-only Administration > Show USB setup command. No credential belongs in source. Existing Moab credential/configuration is retained.

The receiver supports the installed dual-node V1 firmware during migration and the Seeed station gateway. The protocol-3 Seeed station gateway adds a persisted, one-time cloud Read now request for the Seeed. Requests expire after ten minutes if not fetched, normally at the five-minute config poll. The page requires fresh capability evidence before enabling Read now. Radio POLL FISHLAKE / POLL SEEED remain available.

Firmware releases require an immutable raw GitHub Fishlake application URL and a checked SHA-256, application magic, size and identity marker. Install approval is one-shot and requires a recent loader-ready heartbeat. Matching verified-boot reports disable OTA and append an audit record. No image is automatically installed by deploying this workspace.

Email notifications remain disabled until RESEND_API_KEY and ALERT_FROM are configured on the receiver and monitor. The existing client recipient is prefilled, editable, and visible only to owners. Dashboard conditions remain available without mail. No test emails are sent during deployment.

Pump views read existing scoped pump telemetry when present. Current V1 alarm nodes do not measure current/runtime/starts; the page says awaiting instrumentation.

Validation: node --test cloudflare/fishlake/fishlake.test.mjs plus the existing monitor integration tests.
