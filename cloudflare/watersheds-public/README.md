# SE Utah Watersheds public address

The neutral public entry point is **https://se-utah-watersheds.raspy-lake-a7f4.workers.dev/**. It opens the watershed dashboard directly and omits private sign-in links and business branding from the rendered HTML. Existing public and private addresses remain intact.

`worker.js` deploys as `se-utah-watersheds`, compatibility date `2026-11-24`, with exactly one service binding:

| Binding | Type | Service |
| --- | --- | --- |
| `PUBLIC_PORTAL` | service | `cces-monitor-public` |

The existing public gateway remains responsible for station filtering, its read-only API allowlist, and removing visitor credentials. This entry point also rejects writes, does not forward visitor cookies or authorization, rejects redirects, and does not offer private sign-in routes. It has no database, secret, ingestion or private-dashboard bindings.

`seutwatersheds.pro` currently resolves to a Hostinger parking page and is not an active zone in the connected Cloudflare account. The custom domain is **not connected**. Completing that address requires access to its authoritative DNS configuration while preserving its email records. Do not replace all DNS records or change mail routing to connect the website.

After domain configuration becomes available, attach the custom hostname to this Worker and verify its TLS certificate, the dashboard and data endpoints, read-only behavior, and denial of private station requests. The existing private dashboard must retain its current authentication and addresses.
