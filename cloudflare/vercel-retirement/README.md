# Retired Meshtastic Vercel deployment

Deploy only this directory's `package.json`, `vercel.json` and `api/watershed-heartbeat.js` to existing project `meshtastic` (`prj_I8GhzpgMirxH0f4L75Idfc0jMfro`), production, with framework/root/output/build overrides cleared. Its production deployment on December 2 is `dpl_2PzsLLH2zdzDMC1yU9T7gMyd8mCM`.

There are no cron jobs or database clients. The old heartbeat returns HTTP 410 before evaluating alerts. Other API paths forward to the native Cloudflare API; page paths temporarily redirect to its production origin. The old Vercel URLs continue to work as compatibility routes while the original deployment and project remain retained for rollback.

A short-lived authenticated, recipient-encrypted credential handoff was used only to identify the old Google backup workbook. That helper is absent from this permanent deployment. Google credentials were not committed or added to native production bindings. All future emergency replay is native KV to D1.

Only the `meshtastic` Vercel project changed. CatMate, Athlete Tracker, CCA Booking and the separate `seutahwatersheds` compatibility redirect were untouched by this retirement. CatMate remains in its existing Neon database and Vercel project.
