# Neon and Vercel dependency audit — December 2, 2026

Follow-up: the Vercel heartbeat is retired, all 146 remaining historical records are archived and verified in D1, and the Google queue check is complete. Two incorrectly synced Moab readings were recovered. KV remains the selected emergency buffer after 12 real Cloudflare acceptance checks. See [final verification](backup-final-verification-2026-12-02.json). The findings below describe the earlier inventory before those fixes.

This inventory inspected the connected Vercel team (six projects), the single connected Neon project and its main application databases. Runtime log observations cover the previous 50 minutes and are application log entries, not a complete request or visitor census. PostgreSQL write counters were sampled twice; inspector reads also create connections and transactions.

## Current services

| Resource | Evidence and disposition |
| --- | --- |
| Vercel `meshtastic` | No runtime output in the sampled window, but deployed source still configures a daily `/api/watershed-heartbeat` cron at `0 12 * * *`. Neon contains four pending offline notices created at approximately 05:15 AM MST today, after native cutover. Each failed its first email attempt; none was sent. Disable this legacy schedule. Preserve its old deployment for rollback. |
| Vercel `seutahwatersheds` | Its deployed two-file site temporarily redirects all paths to the production `cces-watersheds` Cloudflare origin. It is already a compatibility redirect, not another live telemetry database. |
| Vercel `catmate-feeder` | Active `/api/remote` runtime output and fresh Neon device heartbeats. V7.0 device heartbeat verified at 09:25 AM MST. Presets and command history remain in `catmate_control`. Keep its current service; a hosting move would be separate from keeping its database on Neon. |
| Vercel `catmate-dual-remote` | No deployments or domains returned. Unused project shell; no runtime data transfer identified. |
| Vercel `athlete-tracker` | Deployed Next.js app. Its deployed README identifies Google Sheets storage, Strava integration and Garmin sync through GitHub Actions. Hosting has not moved to Cloudflare. No runtime output in the sampled window does not establish that it is unused. |
| Vercel `cca-booking` | Deployed booking service with Google Sheets/Calendar and PayPal configuration. Its deployed Git commit defines nightly paid-booking reconciliation at `0 3 * * *`. Hosting and scheduled reconciliation have not moved to Cloudflare. Preserve this booking job. |
| Neon `catmate_control` | Live device polling; three application tables, 90 command records and two saved feeder presets. Explicitly remains on Neon. |
| Neon `moab_watersheds` | 30,189 observations; last legacy receive at 23:15 MST December 1. Telemetry count and table write counters did not advance during this audit. Cloudflare continued receiving new observations. Four obsolete pending alert deliveries remain here from the separate Vercel cron. |
| Neon `neondb` | Historical telemetry and disabled legacy alert configuration. Telemetry last received October 28. Table write counters did not advance during this audit. Remaining archive material is listed below. |

All three databases share Neon project `bold-darkness-87270381` (`MeshtasticDB`) and main branch `br-wispy-hill-aus1gynb`. **CatMate stays in Neon. Keep the shared project, branch and compute.** Three older Neon branches are already archived snapshots; this audit did not activate them.

## Telemetry preservation

All **5,294** remaining `neondb.telemetry_readings` rows were checked individually against native D1 by canonical packet identity, node ID, exact six-digit UTC observation timestamp and telemetry type. All matched, with zero metadata mismatches. For the 5,284 old rows without a packet ID, the existing `archive:neondb:<id>` import identity matched. The ten original packet IDs matched as well. This is an identity/metadata check, not a new full-payload hash comparison.

The prior full-content verification of the watershed database and the two final source packets remains recorded separately. Current native scheduler health was successful, with no pending replay or delivery jobs at the time of the check.

## Remaining historical archive transfer

Native operational curves are correct: Pack Creek v7, Mill Creek v2 and Cottonwood v2. The legacy `neondb` holds nine curve versions and 53 point-version records. Native versioned storage represents 15 of those point-version keys; **38 historical point-version records** are absent from its current rating archive/measurement tables:

- Mill Creek v1: three points.
- Pack Creek v2–v5: 30 point-version records.
- Former Pack Creek node `4241345683`, v1: five points.

The six corresponding inactive curve versions also remain in Neon. Preserve these as historical archives without changing active curves or reintroducing retired station behavior. The 40 historical sent-email records, five disabled old alert-rule snapshots and seven old migration markers also remain in `neondb`; archive them if complete Meshtastic database retirement is intended. Neon Auth has no user records to move.

The four newly generated obsolete offline notices in `moab_watersheds` are not missing telemetry. Do not enqueue or send them from Cloudflare.

## Unresolved checks and control access

The old Google Sheets emergency-backup queue was not independently inspected: the deployed Sheet ID is a non-readable sensitive Vercel setting, and the connected Drive search did not identify that workbook. Native KV was independently checked and empty. Do not infer the old Sheet queue is empty from that result.

The connector exposes no dedicated Vercel cron-control tool. The browser settings route reached Vercel sign-in, so this audit did not disable the live legacy schedule. A signed-in cron-control action or an explicit production deployment with the cron removed is still required. Root `vercel.json` remains unchanged in this audit.

No databases, projects, branches or notices were deleted, no emails were sent, and no firmware was changed by this inventory. Existing December retention and the scheduled 72-hour review still apply.
