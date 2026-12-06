// Smoke test of a running copy of the site (local or public). Runs INSIDE a page of that site, so it
// needs no installed tools: paste "(<this file>)({ })" into the browser console of any page of the site,
// or let tests/smoke-local.mjs run it through Playwright. It returns a plain object (JSON) with every
// problem found, so the same check can be saved as evidence for the local copy and for the public URL.
// Options: canonicalOrigin (origin that canonical links must use; default: the origin being tested);
//          manifest ({ 'en/index.html': '<sha256 hex>', ... } of the tested build; every file that is fetched
//          is compared with it, so the check proves that the host serves exactly the tested release).
async (opts = {}) => {
  const origin = location.origin;
  const canonicalOrigin = opts.canonicalOrigin || origin;
  const out = { origin, protocol: location.protocol, date: new Date().toISOString(), pages: 0, links: 0, problems: [], info: {} };
  const bad = (m) => { if (out.problems.length < 40) out.problems.push(m); };
  const sha = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const get = async (path) => {
    const r = await fetch(origin + path, { cache: 'no-store', redirect: 'follow' });
    const buf = await r.arrayBuffer();
    if (r.status === 200 && /src="\/aes\.js"/.test(new TextDecoder().decode(buf).slice(0, 400))) throw new Error('HOST_ROBOT_CHECK');
    return { status: r.status, type: (r.headers.get('content-type') || '').toLowerCase(), url: r.url, redirected: r.redirected, text: new TextDecoder().decode(buf), hash: await sha(buf) };
  };
  const man = opts.manifest || null;
  let compared = 0;
  const sameAsBuild = (p, r) => { // only for answers of status 200
    if (!man || r.status !== 200) return;
    const key = p.endsWith('/') ? p.slice(1) + 'index.html' : p.slice(1);
    if (!(key in man)) return;
    compared++;
    if (man[key] !== r.hash) bad(`${p}: the file on the host is not the tested build (checksum differs)`);
  };
  const doc = (t) => new DOMParser().parseFromString(t, 'text/html');

  // 1. root page and sitemap
  let root;
  try { root = await get('/'); } catch (e) {
    if (e.message !== 'HOST_ROBOT_CHECK') throw e;
    out.problems.push('The host answered with its robot-check page because this client has no cookie yet. Open any page of the site in a browser tab first, then run the check from that tab.');
    out.ok = false;
    return out;
  }
  if (root.status !== 200) bad(`/ answers ${root.status}`);
  const rd = doc(root.text);
  for (const l of ['en', 'ru', 'kk']) if (![...rd.querySelectorAll('a')].some((a) => a.getAttribute('href') === l + '/')) bad(`root page has no link to ${l}/`);
  const sm = await get('/sitemap.xml');
  if (sm.status !== 200) bad(`/sitemap.xml answers ${sm.status}`);
  sameAsBuild('/sitemap.xml', sm);
  const paths = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  out.info.sitemapUrls = paths.length;

  // 2. every sitemap URL, requested directly: status, type, language, canonical, CSP, no third-party references
  const assets = new Set();
  const internal = new Set();
  let headerCharset = 0;
  for (const p of paths) {
    const r = await get(p);
    out.pages++;
    if (r.status !== 200) { bad(`${p}: status ${r.status}`); continue; }
    sameAsBuild(p, r);
    if (!r.type.includes('text/html')) bad(`${p}: content type ${r.type}`);
    if (r.type.includes('charset=utf-8')) headerCharset++;
    if (location.protocol === 'https:' && !r.url.startsWith('https://')) bad(`${p}: ended on ${r.url}`);
    const d = doc(r.text);
    const L = p.split('/')[1];
    if (!d.querySelector('meta[charset]')) bad(`${p}: no meta charset`);
    if (p !== '/') { // the root page is the language chooser, not a page of one language
      if (d.documentElement.lang !== L) bad(`${p}: lang="${d.documentElement.lang}"`);
      const canon = [...d.querySelectorAll('link[rel=canonical]')].map((l) => l.getAttribute('href'));
      if (canon.length !== 1 || canon[0] !== canonicalOrigin + p) bad(`${p}: canonical ${JSON.stringify(canon)}`);
    }
    if (!d.querySelector('meta[http-equiv="Content-Security-Policy"]')) bad(`${p}: no CSP meta`);
    for (const e of d.querySelectorAll('link[href], script[src], img[src]')) {
      const u = new URL(e.getAttribute('href') || e.getAttribute('src'), origin + p);
      if (u.origin !== origin && !(e.tagName === 'LINK' && /alternate|canonical/.test(e.getAttribute('rel') || ''))) bad(`${p}: third-party reference ${u.href}`);
      if (u.origin === origin && !/alternate|canonical/.test(e.getAttribute('rel') || '')) assets.add(u.pathname);
    }
    for (const a of d.querySelectorAll('a[href]')) {
      const u = new URL(a.getAttribute('href'), origin + p);
      if (u.origin === origin && !/^(mailto|tel):/.test(a.getAttribute('href'))) internal.add(u.pathname);
    }
  }
  out.info.pagesWithUtf8InHeader = headerCharset;

  // 3. assets and internal links resolve
  for (const a of assets) { const r = await get(a); out.links++; if (r.status !== 200) bad(`asset ${a}: status ${r.status}`); sameAsBuild(a, r); }
  for (const a of internal) { if (assets.has(a)) continue; const r = await get(a); out.links++; if (r.status !== 200) bad(`internal link ${a}: status ${r.status}`); }

  // 4. unknown URLs: real HTTP 404, styled, all three languages, at several depths
  for (const p of ['/no-such-page.html', '/en/no-such-page.html', '/ru/no/such/page/', '/kk/no-such-folder/x.html']) {
    const r = await get(p);
    if (r.status !== 404) { bad(`${p}: status ${r.status}, want 404`); continue; }
    const d = doc(r.text);
    for (const l of ['en', 'ru', 'kk']) if (![...d.querySelectorAll('a')].some((a) => new URL(a.getAttribute('href'), origin).pathname === '/' + l + '/')) bad(`${p}: 404 page has no link to /${l}/`);
    const css = [...d.querySelectorAll('link[rel=stylesheet]')].map((l) => new URL(l.getAttribute('href'), origin + p).pathname);
    for (const c of css) { const cr = await get(c); if (cr.status !== 200) bad(`${p}: 404 page stylesheet ${c} answers ${cr.status}`); }
  }

  // 5. a language folder without the trailing slash, and the server configuration file
  const ns = await get('/en');
  out.info.noTrailingSlash = { status: ns.status, finalUrl: ns.url, redirected: ns.redirected };
  if (location.protocol === 'https:' && !(ns.status === 200 && new URL(ns.url).pathname === '/en/')) bad(`/en without slash ended on ${ns.url} (${ns.status})`);
  const nf = await get('/404.html');
  sameAsBuild('/404.html', nf);
  let ht;
  try { ht = await get('/.htaccess'); } catch (e) { ht = { status: 0, text: '' }; } // the public host drops the connection for this file (status 0): good
  if (location.protocol === 'https:' && ht.status === 200 && /ErrorDocument|Options/.test(ht.text)) bad('/.htaccess is served to visitors'); // the local dev server is not Apache and does serve it
  out.info.htaccess = ht.status;
  if (man) { out.info.filesComparedWithBuild = compared; if (compared < Object.keys(man).length - 1) bad(`only ${compared} of ${Object.keys(man).length} files could be compared with the build manifest (.htaccess cannot be read from outside)`); }
  // cookies visible to scripts: only the one the free host sets for its robot check is expected
  const cookieNames = document.cookie ? document.cookie.split('; ').map((c) => c.split('=')[0]) : [];
  out.info.cookies = cookieNames;
  for (const n of cookieNames) if (n !== '__test') bad(`unexpected cookie ${n}`);
  out.ok = out.problems.length === 0;
  return out;
}
