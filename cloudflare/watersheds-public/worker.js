// Neutral public entry point. Keep station filtering and the API allowlist in
// cces-monitor-public; this binding cannot access the private application.
const PUBLIC_ORIGIN = 'https://watersheds.canyoncountryecological.com';
const SECURITY = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!['GET', 'HEAD'].includes(request.method)) {
      return Response.json({ ok: false, error: 'Public access is read only' }, { status: 405, headers: SECURITY });
    }
    if (['/admin', '/login', '/notifications'].includes(url.pathname)) {
      return Response.json({ ok: false, error: 'Not found' }, { status: 404, headers: SECURITY });
    }
    const upstream = await env.PUBLIC_PORTAL.fetch(new Request(PUBLIC_ORIGIN + url.pathname + url.search, {
      method: request.method,
      headers: { accept: request.headers.get('accept') || '*/*' },
      redirect: 'manual',
    }));
    const headers = new Headers(upstream.headers);
    for (const name of ['set-cookie', 'location', 'content-length', 'etag']) headers.delete(name);
    for (const [name, value] of Object.entries(SECURITY)) headers.set(name, value);
    if (upstream.status >= 300 && upstream.status < 400) {
      return Response.json({ ok: false, error: 'Not found' }, { status: 404, headers: SECURITY });
    }
    if (request.method === 'HEAD' || !(headers.get('content-type') || '').includes('text/html')) {
      return new Response(request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers });
    }
    let html = await upstream.text();
    if (url.pathname === '/') {
      html = html.replace("location.hostname.startsWith('watersheds.')", 'true');
    }
    const result = new Response(html, { status: upstream.status, headers });
    return new HTMLRewriter()
      .on('a.login, .masthead, footer, #about, #logout', { element(element) { element.remove(); } })
      .on('a[href*="canyoncountryecological.com"]', { element(element) { element.remove(); } })
      .on('p.muted', { element(element) { if (url.pathname === '/') element.remove(); } })
      .transform(result);
  },
};
