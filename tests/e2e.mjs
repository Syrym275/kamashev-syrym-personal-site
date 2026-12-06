// End-to-end and static checks for the trilingual personal site.
//
//   node tests/e2e.mjs                       # against http://localhost:8080 (npm start)
//   BASE_URL=https://example.test node tests/e2e.mjs --label deployed
//   node tests/e2e.mjs --only TC-01,TC-17      # run selected tests
//
// Needs Playwright (Chromium) and axe-core. They are test tools only and are
// deliberately NOT listed in package.json (the site itself has no dependencies):
//   NODE_PATH=/path/to/node_modules node tests/e2e.mjs
//   AXE_PATH=/path/to/axe.min.js (optional, defaults to require.resolve('axe-core/axe.min.js'))
//
// Every test has an ID (TC-xx) and lists the acceptance criteria (AC-xx) it covers.
// Results are written to tests/results/<label>.json.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { SITE_URL } from '../src/config.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const label = (() => { const i = process.argv.indexOf('--label'); return i > -1 ? process.argv[i + 1] : 'local'; })();
const axeSource = readFileSync(process.env.AXE_PATH || require.resolve('axe-core/axe.min.js'), 'utf8');

const LANGS = ['en', 'ru', 'kk'];
const PAGES = ['index', 'education', 'subjects', 'activities', 'projects', 'plans', 'contact', 'privacy'];
const LANG_PAGES = LANGS.flatMap((l) => PAGES.map((p) => `/${l}/${p === 'index' ? '' : p + '.html'}`));
const ALL_PAGES = ['/', ...LANG_PAGES];
const filePart = (u) => (u.endsWith('/') ? 'index.html' : u.split('/').pop());
const langOf = (u) => u.split('/')[1];
const content = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(join(root, 'content', `${l}.json`), 'utf8'))]));

const results = [];
const only = (() => { const i = process.argv.indexOf('--only'); return i > -1 ? process.argv[i + 1].split(',') : null; })();
async function test(id, acs, title, fn) {
  if (only && !only.includes(id)) return;
  const problems = [];
  const fail = (m) => { if (problems.length < 12) problems.push(m); else if (problems.length === 12) problems.push('… more'); };
  const t0 = Date.now();
  let note = '';
  let skipped = false;
  try { const r = await fn(fail); if (r && r.skip) { skipped = true; note = r.skip; } else note = r || ''; } catch (e) { fail('EXCEPTION: ' + e.message.split('\n')[0]); }
  const status = skipped ? 'SKIP' : problems.length ? 'FAIL' : 'PASS';
  results.push({ id, acs, title, status, detail: problems.length ? problems.join(' | ') : note, ms: Date.now() - t0 });
  console.log(`${status}  ${id}  [${acs.join(',')}]  ${title}${problems.length ? '\n        ' + problems.join('\n        ') : note ? '  (' + note + ')' : ''}`);
}

const browser = await chromium.launch();
async function newPage(opts = {}) {
  const { viewport = { width: 1280, height: 800 }, js = true, scheme = 'light', motion = 'no-preference', init } = opts;
  const ctx = await browser.newContext({ viewport, javaScriptEnabled: js, colorScheme: scheme, reducedMotion: motion, locale: opts.locale });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.__ctx = ctx;
  page.__errors = [];
  page.__requests = [];
  page.on('pageerror', (e) => page.__errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.__errors.push('console: ' + m.text()); });
  page.on('request', (r) => page.__requests.push(r.url()));
  return page;
}
const go = (page, u) => page.goto(BASE + u, { waitUntil: 'load' });
const done = (page) => page.__ctx.close();

// ---------- TC-01 language switcher on every page ----------
await test('TC-01', ['AC-03', 'FR-09'], 'Language switcher on every language page leads to the same page in the chosen language; <html lang> matches', async (fail) => {
  const page = await newPage();
  for (const u of LANG_PAGES) {
    await go(page, u);
    const links = await page.$$eval('.lang-switch a', (as) => as.map((a) => ({ lang: a.getAttribute('lang'), href: a.getAttribute('href') })));
    if (links.length !== 3) { fail(`${u}: ${links.length} switcher links`); continue; }
    for (const l of links) {
      if (l.lang === langOf(u)) continue;
      await page.click(`.lang-switch a[lang="${l.lang}"]`);
      await page.waitForLoadState('load');
      const path = new URL(page.url()).pathname;
      const want = `/${l.lang}/${filePart(u) === 'index.html' ? '' : filePart(u)}`;
      const htmlLang = await page.getAttribute('html', 'lang');
      if (path !== want) fail(`${u} -> ${l.lang}: landed on ${path}, expected ${want}`);
      if (htmlLang !== l.lang) fail(`${path}: html lang="${htmlLang}", expected ${l.lang}`);
      await go(page, u);
    }
  }
  await done(page);
  return `${LANG_PAGES.length} pages x 2 switches`;
});

// ---------- TC-02 root redirect rules ----------
await test('TC-02', ['AC-04'], 'Root: remembered language wins, then browser language, otherwise English', async (fail) => {
  const cases = [
    { name: 'stored kk', locale: 'en-US', store: 'kk', want: '/kk/' },
    { name: 'stored ru beats browser kk', locale: 'kk-KZ', store: 'ru', want: '/ru/' },
    { name: 'no store, browser ru', locale: 'ru-RU', store: null, want: '/ru/' },
    { name: 'no store, browser kk', locale: 'kk-KZ', store: null, want: '/kk/' },
    { name: 'no store, unsupported fr', locale: 'fr-FR', store: null, want: '/en/' },
    { name: 'invalid stored value xx, browser ru', locale: 'ru-RU', store: 'xx', want: '/ru/' },
    { name: 'invalid stored value EN (upper case), browser kk', locale: 'kk-KZ', store: 'EN', want: '/kk/' },
    { name: 'invalid stored value toString, browser fr', locale: 'fr-FR', store: 'toString', want: '/en/' },
  ];
  for (const c of cases) {
    const page = await newPage({ locale: c.locale });
    if (c.store) await page.addInitScript((v) => { try { localStorage.setItem('lang', v); } catch (e) { /* ignore */ } }, c.store);
    await go(page, '/');
    await page.waitForURL(/\/(en|ru|kk)\//, { timeout: 4000 }).catch(() => {});
    const p = new URL(page.url()).pathname;
    if (p !== c.want) fail(`${c.name}: got ${p}, want ${c.want}`);
    await done(page);
  }
  return `${cases.length} cases`;
});

// ---------- TC-03 head metadata ----------
await test('TC-03', ['AC-05', 'AC-28', 'FR-12', 'NFR-09'], 'Every page: UTF-8, language-specific title and description, lang attribute, hreflang alternates, one self-referencing canonical link', async (fail) => {
  const page = await newPage();
  const titles = {};
  for (const u of ALL_PAGES) {
    await go(page, u);
    const m = await page.evaluate(() => ({
      charset: document.characterSet,
      metaCharset: !!document.querySelector('meta[charset]'),
      lang: document.documentElement.lang,
      title: document.title,
      desc: document.querySelector('meta[name=description]')?.content || '',
      hreflangs: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map((l) => l.hreflang),
      canonical: [...document.querySelectorAll('link[rel=canonical]')].map((l) => l.href),
    }));
    if (m.charset !== 'UTF-8' || !m.metaCharset) fail(`${u}: charset ${m.charset}`);
    if (!m.title.trim()) fail(`${u}: empty title`);
    if (!m.desc.trim()) fail(`${u}: empty description`);
    if (u !== '/') {
      const L = langOf(u);
      if (m.lang !== L) fail(`${u}: lang=${m.lang}`);
      for (const h of ['en', 'ru', 'kk', 'x-default']) if (!m.hreflangs.includes(h)) fail(`${u}: missing hreflang ${h}`);
      if (m.canonical.length !== 1 || m.canonical[0] !== SITE_URL + u) fail(`${u}: canonical link ${JSON.stringify(m.canonical)}, want exactly [${SITE_URL + u}]`);
      if (L !== 'en' && !/[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(m.title + m.desc)) fail(`${u}: title/description not in ${L}`);
      (titles[L] ||= []).push(m.title);
    }
  }
  for (const L of LANGS) if (new Set(titles[L]).size < PAGES.length) fail(`${L}: page titles are not unique per page`);
  await done(page);
  return `${ALL_PAGES.length} pages`;
});

// ---------- TC-04 internal links and assets ----------
await test('TC-04', ['AC-10', 'FR-11'], 'Every internal link, stylesheet, script and image on every page resolves (HTTP 200) and CSS/JS actually load', async (fail) => {
  const page = await newPage();
  const seen = new Map();
  for (const u of [...ALL_PAGES, '/404.html']) {
    const failed = [];
    page.on('response', (r) => { if (r.url().startsWith(BASE) && r.status() >= 400 && !r.url().endsWith('/favicon.ico') && !u.includes('404')) failed.push(`${r.status()} ${r.url().replace(BASE, '')}`); });
    await go(page, u);
    failed.forEach((f) => fail(`${u}: asset ${f}`));
    page.removeAllListeners('response');
    const hrefs = await page.$$eval('a[href], link[href], script[src], img[src]', (els) => els.map((e) => e.href || e.src).filter(Boolean));
    for (const h of hrefs) {
      if (!h.startsWith(BASE) || seen.has(h)) continue;
      const r = await page.request.get(h);
      seen.set(h, r.status());
      if (r.status() !== 200) fail(`${u}: ${h.replace(BASE, '')} -> ${r.status()}`);
    }
    const hasStyle = await page.evaluate(() => [...document.styleSheets].some((s) => { try { return s.cssRules.length > 20; } catch (e) { return false; } }));
    if (!hasStyle && !u.includes('404')) fail(`${u}: stylesheet not applied`);
  }
  await done(page);
  return `${seen.size} distinct URLs checked`;
});

// ---------- TC-05 external links ----------
await test('TC-05', ['AC-09', 'NFR-05'], 'External links open safely (rel noopener noreferrer) and point to the published profiles', async (fail) => {
  const page = await newPage();
  const urls = new Set();
  for (const u of ALL_PAGES) {
    await go(page, u);
    const ext = await page.$$eval('a[href^="http"]', (as) => as.map((a) => ({ h: a.href, rel: a.rel, t: a.target })));
    for (const a of ext) {
      if (a.h.startsWith(BASE) || a.h.startsWith('https://kamashev-syrym.freedev.app')) continue;
      urls.add(a.h);
      if (!/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)) fail(`${u}: ${a.h} rel="${a.rel}"`);
      if (!a.h.startsWith('https://')) fail(`${u}: non-HTTPS external link ${a.h}`);
    }
  }
  const allowed = [/^https:\/\/github\.com\/Syrym275(\/wrist-sleep-staging|\/Smart-Campus-Room-Availability-Checker)?$/, /^https:\/\/www\.linkedin\.com\/in\/syrym-kamashev-b7910634a$/];
  for (const h of urls) if (!allowed.some((r) => r.test(h))) fail(`unexpected external URL ${h}`);
  await done(page);
  return [...urls].join(' ');
});

// ---------- TC-06 contact form valid submit ----------
await test('TC-06', ['AC-11', 'AC-27', 'FR-10'], 'Contact form, valid input: builds a prefilled mailto draft in each language, sends no request, and tells the visitor that nothing is sent until they send the draft', async (fail) => {
  const js = readFileSync(join(root, 'assets/js/site.js'), 'utf8');
  const seam = 'window.location.href = href;';
  if (!js.includes(seam)) { fail('test seam not found in site.js (update the test)'); return; }
  const patched = js.replace(seam, 'window.__mailto = href;');
  for (const L of LANGS) {
    const page = await newPage();
    await page.route('**/assets/js/site.js', (route) => route.fulfill({ contentType: 'text/javascript', body: patched }));
    await go(page, `/${L}/contact.html`);
    const before = page.__requests.length;
    const sentBefore = await page.evaluate(() => { const e = document.querySelector('#contact-form .form-sent'); return e ? e.hidden : null; });
    if (sentBefore !== true) fail(`${L}: the "draft opened" message must exist and be hidden before submit (got ${sentBefore})`);
    await page.fill('#cf-name', 'Test Visitor');
    await page.fill('#cf-email', 'visitor@example.org');
    await page.fill('#cf-message', 'Hello! Привет! Сәлем! & more?');
    await page.click('#contact-form button[type=submit]');
    const href = await page.evaluate(() => window.__mailto || '');
    if (!href.startsWith('mailto:kamashevsyrym@gmail.com?')) fail(`${L}: mailto target wrong: ${href.slice(0, 60)}`);
    const body = decodeURIComponent((href.match(/body=([^&]*)/) || [])[1] || '');
    if (!body.includes('Test Visitor') || !body.includes('visitor@example.org') || !body.includes('Сәлем')) fail(`${L}: body missing fields/Unicode`);
    const subj = decodeURIComponent((href.match(/subject=([^&]*)/) || [])[1] || '');
    if (!subj.trim()) fail(`${L}: empty subject`);
    if (page.__requests.length !== before) fail(`${L}: network request fired on submit: ${page.__requests.slice(before).join(',')}`);
    const sent = await page.evaluate(() => { const e = document.querySelector('#contact-form .form-sent'); return e ? { hidden: e.hidden, text: e.textContent.trim(), live: e.getAttribute('role') } : null; });
    if (!sent || sent.hidden) fail(`${L}: no visible "draft opened, nothing sent yet" message after a valid submit`);
    else {
      if (sent.text !== content[L].pages.contact.form.afterSubmit) fail(`${L}: message text is not the ${L} text from the content file`);
      if (sent.live !== 'status') fail(`${L}: message is not announced (role=status)`);
    }
    if (new URL(page.url()).search) fail(`${L}: form data leaked into the URL`);
    await done(page);
  }
  return '3 languages';
});

// ---------- TC-07 form validation messages ----------
await test('TC-07', ['AC-12', 'FR-10', 'NFR-09'], 'Contact form, invalid input: field errors and summary in the page language, focus on first invalid field, ARIA state', async (fail) => {
  for (const L of LANGS) {
    const page = await newPage();
    await go(page, `/${L}/contact.html`);
    const d = await page.$eval('#contact-form', (f) => ({ req: f.dataset.required, em: f.dataset.emailInvalid, sum: f.dataset.summary }));
    await page.click('#contact-form button[type=submit]');
    const st = await page.evaluate(() => ({
      focus: document.activeElement.id,
      errs: ['cf-name', 'cf-email', 'cf-message'].map((i) => document.getElementById(i + '-error').textContent),
      hidden: ['cf-name', 'cf-email', 'cf-message'].map((i) => document.getElementById(i + '-error').hidden),
      invalid: ['cf-name', 'cf-email', 'cf-message'].map((i) => document.getElementById(i).getAttribute('aria-invalid')),
      described: ['cf-name', 'cf-email', 'cf-message'].map((i) => document.getElementById(i).getAttribute('aria-describedby')),
      summary: document.querySelector('.form-status').textContent,
      summaryHidden: document.querySelector('.form-status').hidden,
      role: document.querySelector('.form-status').getAttribute('role'),
    }));
    if (st.focus !== 'cf-name') fail(`${L}: focus on ${st.focus}`);
    if (st.errs.some((e) => e !== d.req) || st.hidden.some(Boolean)) fail(`${L}: required messages missing/wrong`);
    if (st.invalid.some((v) => v !== 'true') || st.described.some((v) => !v)) fail(`${L}: aria-invalid/describedby missing`);
    if (st.summary !== d.sum || st.summaryHidden || st.role !== 'alert') fail(`${L}: error summary not announced`);
    if (!(await page.$eval('#contact-form .form-sent', (e) => e.hidden).catch(() => false))) fail(`${L}: "draft opened" message is visible after an invalid submit`);
    if (L !== 'en' && !/[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(d.req + d.em + d.sum)) fail(`${L}: validation messages not in ${L}`);
    await page.fill('#cf-name', 'A'); await page.fill('#cf-message', 'B'); await page.fill('#cf-email', 'not-an-email');
    await page.click('#contact-form button[type=submit]');
    const em = await page.evaluate(() => ({ f: document.activeElement.id, t: document.getElementById('cf-email-error').textContent }));
    if (em.f !== 'cf-email' || em.t !== d.em) fail(`${L}: invalid-email message/focus wrong (${em.f})`);
    await done(page);
  }
  return '3 languages';
});

// ---------- TC-08 privacy: nothing sensitive is published ----------
await test('TC-08', ['AC-13', 'NFR-04'], 'No phone number, student ID, GPA/grades, home address or ALMA/NDA detail anywhere on the published pages', async (fail) => {
  const page = await newPage();
  const bad = [
    [/\+?\d[\d ().-]{8,}\d/, 'phone-like number'], // spaces only: digits on separate lines are not a phone number
    [/\b\d{2}[A-Z]\d{6}\b/, 'student ID'],
    [/\b(GPA|grade point|средний балл|орташа балл)\b/i, 'GPA'],
    [new RegExp(process.env.FORBIDDEN_TERMS ? process.env.FORBIDDEN_TERMS.split(',').map((t) => t.trim()).filter(Boolean).join('|') : '(?!)', 'i'), 'confidential term (list comes from the FORBIDDEN_TERMS environment variable and is kept outside the repository)'],
    [/(ул\.|улица|көшесі|street)\s+\S+\s*,?\s*\d+/i, 'street address'],
    [/@(?!\s*\()(?!example\.(com|org))[a-z0-9.-]+\.[a-z]{2,}/i, 'plain e-mail text (the documented example name@example.com is allowed)'],
  ];
  for (const u of [...ALL_PAGES, '/404.html']) {
    await go(page, u);
    const text = (await page.evaluate(() => document.body.innerText)) + '\n' + (await page.content());
    for (const [re, name] of bad) if (re.test(text.replace(/\d{4}-\d{2}-\d{2}/g, ''))) fail(`${u}: ${name} -> ${(text.match(re) || [''])[0].slice(0, 40)}`);
  }
  await done(page);
  return `${ALL_PAGES.length + 1} pages scanned`;
});

// ---------- TC-09 responsive: no horizontal scroll ----------
await test('TC-09', ['AC-14', 'NFR-01'], 'No horizontal scrolling or clipped header from 320 to 1920 px on every page', async (fail) => {
  const widths = [320, 360, 390, 414, 568, 640, 768, 844, 1024, 1280, 1920]; // 568 and 844: phones in landscape; 320 and 640: a 1280 px screen at 400% and 200% browser zoom
  const page = await newPage();
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const u of [...ALL_PAGES, '/404.html']) {
      await go(page, u);
      const o = await page.evaluate(() => {
        const de = document.documentElement;
        const bad = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > de.clientWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !e.closest('.visually-hidden') && !e.classList.contains('skip-link'); }).slice(0, 3).map((e) => e.className || e.tagName);
        return { sw: de.scrollWidth, cw: de.clientWidth, bad };
      });
      if (o.sw > o.cw + 1) fail(`${w}px ${u}: scrollWidth ${o.sw} > ${o.cw}`);
      else if (o.bad.length) fail(`${w}px ${u}: content outside viewport: ${o.bad.join(',')}`);
    }
  }
  await done(page);
  return `${widths.length} widths x ${ALL_PAGES.length + 1} pages`;
});

// ---------- TC-10 mobile menu ----------
await test('TC-10', ['AC-14', 'FR-11', 'US-06'], 'Mobile menu (390 px) opens and closes by tap, Escape closes it, current page is marked', async (fail) => {
  for (const L of LANGS) {
    const page = await newPage({ viewport: { width: 390, height: 844 } });
    await go(page, `/${L}/projects.html`);
    const nav = page.locator('#site-nav');
    if (await nav.isVisible()) fail(`${L}: nav visible before opening`);
    await page.click('.menu-btn');
    if (!(await nav.isVisible())) fail(`${L}: nav not visible after tap`);
    if ((await page.getAttribute('.menu-btn', 'aria-expanded')) !== 'true') fail(`${L}: aria-expanded not true`);
    const cur = await page.$$eval('#site-nav a[aria-current="page"]', (a) => a.map((x) => x.getAttribute('href')));
    if (cur.length !== 1 || !cur[0].includes('projects')) fail(`${L}: current page marking ${JSON.stringify(cur)}`);
    await page.keyboard.press('Escape');
    if (await nav.isVisible()) fail(`${L}: Escape did not close menu`);
    await page.click('.menu-btn'); await page.click('.menu-btn');
    if (await nav.isVisible()) fail(`${L}: second tap did not close menu`);
    await done(page);
  }
  return '3 languages';
});

// ---------- TC-11 tap targets ----------
await test('TC-11', ['AC-15', 'US-06'], 'Tap targets on a 390 px phone are at least 44x44 px (buttons, nav, switcher, footer links, form fields)', async (fail) => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  const seen = new Set();
  for (const u of ['/en/', '/ru/contact.html', '/kk/projects.html', '/en/subjects.html', '/ru/privacy.html']) {
    await go(page, u);
    await page.click('.menu-btn');
    const small = await page.evaluate(() => [...document.querySelectorAll('a, button, input, textarea, select')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.classList.contains('skip-link') && !e.closest('.visually-hidden'); })
      .filter((e) => !(e.tagName === 'A' && e.closest('p, .intro') && e.parentElement.textContent.trim().length > e.textContent.trim().length + 3))
      .map((e) => { const r = e.getBoundingClientRect(); return { n: (e.className || e.tagName) + ':' + (e.textContent || e.id).trim().slice(0, 14), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter((x) => x.w < 44 || x.h < 44));
    for (const s of small) { const k = `${s.n} ${s.w}x${s.h}`; if (!seen.has(k)) { seen.add(k); fail(`${u}: ${k}`); } }
  }
  await done(page);
});

// ---------- TC-12 keyboard ----------
await test('TC-12', ['AC-16', 'US-07'], 'Keyboard: first Tab shows the skip link, every focusable element shows a visible focus indicator', async (fail) => {
  const page = await newPage();
  for (const u of ['/en/', '/ru/', '/kk/', '/en/contact.html', '/ru/projects.html', '/kk/subjects.html']) {
    await go(page, u);
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); return { cls: e.className, top: r.top, h: r.height, href: e.getAttribute('href') }; });
    if (!/skip/.test(first.cls) || first.top < 0 || first.h < 10 || first.href !== '#main') fail(`${u}: first Tab -> ${first.cls} top=${first.top}`);
    const n = await page.$$eval('a[href], button, input, textarea', (e) => e.filter((x) => x.getBoundingClientRect().width > 0).length);
    for (let i = 1; i < n; i++) {
      await page.keyboard.press('Tab');
      const v = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { t: e.tagName + '.' + e.className, ok: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || (s.boxShadow && s.boxShadow !== 'none') }; });
      if (!v.ok) fail(`${u}: no visible focus on ${v.t}`);
    }
    await page.keyboard.press('Enter'); // skip link was first: activate from a fresh load
  }
  await done(page);
});

// ---------- TC-13 axe ----------
await test('TC-13', ['AC-17', 'NFR-03'], 'axe-core WCAG 2.x A/AA scan (light and dark): 0 serious or critical violations on every page; all images have alt', async (fail) => {
  let minor = 0;
  for (const scheme of ['light', 'dark']) {
    // reduced motion: no fade-in is running, so axe measures final colours and also sees below-the-fold content
    const page = await newPage({ scheme, motion: 'reduce' });
    for (const u of [...ALL_PAGES, '/404.html']) {
      await go(page, u);
      await page.evaluate(axeSource);
      const r = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }));
      for (const v of r.violations) {
        if (['serious', 'critical'].includes(v.impact)) fail(`${scheme} ${u}: ${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0].target.join(' ')}`);
        else minor++;
      }
      const imgs = await page.$$eval('img', (i) => i.filter((x) => x.getAttribute('alt') === null).length);
      if (imgs) fail(`${u}: ${imgs} img without alt`);
    }
    await done(page);
  }
  return `${minor} moderate/minor findings`;
});

// ---------- TC-14 reduced motion ----------
await test('TC-14', ['AC-18', 'FR-14'], 'prefers-reduced-motion: reduce disables every animation and transition; normal mode still animates', async (fail) => {
  const probe = () => [...document.querySelectorAll('*')].filter((e) => {
    const s = getComputedStyle(e);
    const d = (v) => Math.max(0, ...v.split(',').map((x) => parseFloat(x) * (x.includes('ms') ? 0.001 : 1)));
    return (s.animationName !== 'none' && d(s.animationDuration) > 0.01) || d(s.transitionDuration) > 0.01;
  }).length;
  const rm = await newPage({ motion: 'reduce' });
  for (const u of ['/en/', '/ru/projects.html', '/kk/contact.html']) {
    await go(rm, u);
    const n = await rm.evaluate(probe);
    if (n) fail(`reduce ${u}: ${n} elements still animate/transition`);
    const op = await rm.$$eval('.reveal', (e) => e.map((x) => getComputedStyle(x).opacity));
    if (op.some((o) => o !== '1')) fail(`reduce ${u}: reveal content hidden (${op})`);
  }
  await done(rm);
  const nm = await newPage({ motion: 'no-preference' });
  await go(nm, '/en/');
  if (!(await nm.evaluate(probe))) fail('normal mode: no animation present at all (FR-14 not implemented)');
  await done(nm);
});

// ---------- TC-15 404 ----------
await test('TC-15', ['AC-19', 'FR-13', 'NFR-10'], 'Unknown URLs (top level, inside a language folder, nested) return HTTP 404 with a styled page in all three languages linking to each home page', async (fail) => {
  const page = await newPage();
  const r = await page.goto(BASE + '/no-such-page.html');
  if (r.status() !== 404) fail(`status ${r.status()}`);
  const info = await page.evaluate(() => ({ links: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')), text: document.body.innerText, lang: [...document.querySelectorAll('[lang]')].map((e) => e.lang) }));
  for (const L of LANGS) {
    if (!info.links.some((h) => h && h.replace(/^https?:\/\/[^/]+/, '') === `/${L}/`)) fail(`no link to /${L}/`);
    if (!info.lang.includes(L)) fail(`no lang="${L}" block`);
  }
  if (!/[А-Яа-я]/.test(info.text) || !/[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(info.text)) fail('Russian/Kazakh text missing');
  const css = await page.evaluate(() => [...document.styleSheets].some((s) => { try { return s.cssRules.length > 20; } catch (e) { return false; } }));
  if (!css) fail('404 page is unstyled');
  // nested and folder-style unknown URLs must also give HTTP 404 and a styled page (absolute asset paths)
  for (const u of ['/en/no-such-page.html', '/ru/no/such/page/', '/kk/no-such-folder/x.html']) {
    const r2 = await page.goto(BASE + u);
    if (r2.status() !== 404) fail(`${u}: status ${r2.status()}`);
    const styled = await page.evaluate(() => [...document.styleSheets].some((s) => { try { return s.cssRules.length > 20; } catch (e) { return false; } }));
    if (!styled) fail(`${u}: 404 page is unstyled at this depth`);
  }
  await done(page);
});

// ---------- TC-16 no third-party requests, CSP, no console errors ----------
await test('TC-16', ['AC-21', 'AC-22', 'NFR-04', 'NFR-05'], 'All requests are same-origin, CSP meta on every page, no CSP violations, no console/page errors, no cookies', async (fail) => {
  const page = await newPage({ init: () => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); } });
  for (const u of [...ALL_PAGES, '/404.html']) {
    page.__requests.length = 0; page.__errors.length = 0;
    await go(page, u);
    await page.waitForTimeout(150);
    for (const r of page.__requests) if (!r.startsWith(BASE) && !r.startsWith('data:')) fail(`${u}: third-party request ${r}`);
    const csp = await page.evaluate(() => ({ meta: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '', v: window.__csp, inline: [...document.scripts].filter((s) => !s.src).length }));
    if (!/default-src 'self'/.test(csp.meta) || !/script-src 'self'/.test(csp.meta)) fail(`${u}: CSP meta missing/weak`);
    if (csp.v.length) fail(`${u}: CSP violations ${csp.v.join(';')}`);
    if (csp.inline) fail(`${u}: inline script present`);
    const errs = page.__errors.filter((e) => !(u === '/404.html' && /404/.test(e)));
    if (errs.length) fail(`${u}: ${errs[0]}`);
  }
  const cookies = await page.context().cookies();
  if (cookies.length) fail(`cookies set: ${cookies.map((c) => c.name)}`);
  await done(page);
});

// ---------- TC-17 no JavaScript ----------
await test('TC-17', ['AC-24', 'NFR-10'], 'JavaScript disabled: content and navigation are visible and readable; the contact form cannot leak typed data', async (fail) => {
  const page = await newPage({ js: false, viewport: { width: 390, height: 844 } }); // phone width: the menu button is only shown there
  for (const u of LANG_PAGES) {
    await go(page, u);
    const v = await page.evaluate(() => ({
      h1: document.querySelector('h1')?.innerText || '',
      navLinks: [...document.querySelectorAll('#site-nav a')].filter((a) => a.getBoundingClientRect().width > 0).length,
      hiddenReveal: [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity !== '1').length,
      menuBtn: (() => { const b = document.querySelector('.menu-btn'); return !!b && b.getBoundingClientRect().width > 0; })(),
      text: document.querySelector('main').innerText.length,
      form: (() => { const f = document.getElementById('contact-form'); return f ? { shown: f.getBoundingClientRect().height > 0, action: f.getAttribute('action'), method: f.method } : null; })(),
    }));
    if (!v.h1) fail(`${u}: no h1`);
    if (v.navLinks < 7) fail(`${u}: only ${v.navLinks} nav links visible`);
    if (v.hiddenReveal) fail(`${u}: ${v.hiddenReveal} sections invisible without JS`);
    if (v.menuBtn) fail(`${u}: dead menu button shown without JS`);
    if (v.text < 100) fail(`${u}: main text too short (${v.text})`);
    if (v.form && v.form.shown) fail(`${u}: form is usable without JS and would submit typed data in the URL (${v.form.method.toUpperCase()} ${v.form.action})`);
  }
  await done(page);
});

// ---------- TC-18 language storage failure ----------
await test('TC-18', ['NFR-10', 'FR-09'], 'Error handling: blocked/throwing localStorage does not break language switching or the root redirect', async (fail) => {
  const init = () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); };
  const page = await newPage({ init, locale: 'ru-RU' });
  await go(page, '/');
  await page.waitForURL(/\/(en|ru|kk)\//, { timeout: 4000 }).catch(() => fail('root did not redirect when storage throws'));
  await go(page, '/en/education.html');
  await page.click('.lang-switch a[lang="kk"]');
  await page.waitForLoadState('load');
  if (!new URL(page.url()).pathname.startsWith('/kk/education')) fail('switch failed when storage throws: ' + page.url());
  const errs = page.__errors.filter((e) => !/Failed to load resource/.test(e));
  if (errs.length) fail(errs[0]);
  await done(page);
});

// ---------- TC-19 content presence ----------
await test('TC-19', ['AC-02', 'AC-06', 'AC-07', 'AC-08', 'AC-20', 'FR-01', 'FR-02', 'FR-03', 'FR-04', 'FR-05', 'FR-06', 'FR-08'], 'Required content present in all three languages (intro, education, subjects without grades, activities, projects, plans, privacy)', async (fail) => {
  const page = await newPage();
  const kbtu = { en: /KBTU|Kazakh-British/, ru: /КБТУ|Казахстанско-Британск/, kk: /ҚБТУ|Қазақстан-Британ|КБТУ/ };
  const is = { en: /Information Systems/, ru: /Информационные системы/, kk: /Ақпараттық жүйелер/ };
  const school = { en: /126/, ru: /126/, kk: /126/ };
  const cookies = { en: /cookie/i, ru: /cookie|куки/i, kk: /cookie|куки/i };
  for (const L of LANGS) {
    const t = {};
    for (const p of PAGES) { await go(page, `/${L}/${p === 'index' ? '' : p + '.html'}`); t[p] = await page.evaluate(() => document.querySelector('main').innerText); }
    if (!is[L].test(t.index) || !kbtu[L].test(t.index)) fail(`${L} home: KBTU / Information Systems statement missing`);
    if (!kbtu[L].test(t.education) || !is[L].test(t.education) || !school[L].test(t.education)) fail(`${L} education: KBTU/major/school missing`);
    for (const p of ['activities', 'projects', 'plans', 'privacy']) if (t[p].replace(/\s+/g, ' ').length < 150) fail(`${L} ${p}: too little content`);
    if (!cookies[L].test(t.privacy)) fail(`${L} privacy: no statement about cookies`);
    if (!/__test/.test(t.privacy)) fail(`${L} privacy: the cookie that the free host sets (__test, found on the public site) is not disclosed`);
    await go(page, `/${L}/subjects.html`);
    const subs = await page.$$eval('main li', (li) => li.map((x) => x.innerText.trim()).filter(Boolean));
    if (subs.length < 21) fail(`${L} subjects: ${subs.length} items, expected 21`);
    const noDesc = subs.filter((s) => s.replace(/\s+/g, ' ').length < 25);
    if (noDesc.length) fail(`${L} subjects: no description: ${noDesc.slice(0, 2).join(' / ')}`);
    if (subs.some((s) => /\b(grade|mark|оценк|баға)\s*[:=]?\s*[A-F0-9]/i.test(s))) fail(`${L} subjects: grades shown`);
  }
  await done(page);
});

// ---------- TC-20 above the fold ----------
await test('TC-20', ['AC-01', 'US-01'], 'Home page above the fold: name, intro, navigation (desktop) or menu button (phone) and language selector visible without scrolling', async (fail) => {
  for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    const page = await newPage({ viewport: vp });
    await go(page, '/en/');
    const v = await page.evaluate((h) => {
      const inView = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= h; };
      return { h1: inView(document.querySelector('h1')), intro: inView(document.querySelector('main p')), nav: inView(document.querySelector('#site-nav a')), menuBtn: inView(document.querySelector('.menu-btn')), lang: inView(document.querySelector('.lang-switch')) };
    }, vp.height);
    if (!v.h1 || !v.intro || !v.lang) fail(`${vp.width}px: h1=${v.h1} intro=${v.intro} lang=${v.lang}`);
    if (vp.width >= 1024 && !v.nav) fail(`${vp.width}px: navigation not visible`);
    if (vp.width < 600 && !v.menuBtn) fail(`${vp.width}px: menu button not visible`);
    await done(page);
  }
  return 'phone check accepts the visible menu button as the navigation control';
});

// ---------- TC-21 performance ----------
await test('TC-21', ['AC-26', 'NFR-06', 'US-06'], 'Slow-4G emulation (1.6 Mbit/s, 150 ms RTT, 390 px phone, cold cache): every one of the 24 language pages <= 500 KB (decoded bytes, so stricter than compressed) and LCP <= 2.5 s', async (fail) => {
  let worst = 0, worstLcp = 0;
  for (const u of LANG_PAGES) {
    const page = await newPage({ viewport: { width: 390, height: 844 } });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await page.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
    let bytes = 0;
    page.on('response', async (r) => { try { bytes += (await r.body()).length; } catch (e) { /* ignore */ } });
    await go(page, u);
    await page.waitForTimeout(400);
    const lcp = await page.evaluate(() => window.__lcp);
    worst = Math.max(worst, bytes); worstLcp = Math.max(worstLcp, lcp);
    if (bytes > 500 * 1024) fail(`${u}: ${Math.round(bytes / 1024)} KB`);
    if (lcp > 2500) fail(`${u}: LCP ${Math.round(lcp)} ms`);
    await done(page);
  }
  return `worst page ${Math.round(worst / 1024)} KB, worst LCP ${Math.round(worstLcp)} ms`;
});

// ---------- TC-22 content parity (static) ----------
await test('TC-22', ['AC-23', 'NFR-07', 'NFR-09'], 'Key-parity check passes and no ru/kk text is left identical to English (except an explicit allow-list of names and technical terms)', async (fail) => {
  const r = spawnSync(process.execPath, [join(root, 'tests/check-i18n.mjs')], { encoding: 'utf8' });
  if (r.status !== 0) fail('check-i18n failed: ' + (r.stdout + r.stderr).trim().split('\n').pop());
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, p + k + '.') : [[p + k, v]]));
  const en = new Map(flat(content.en));
  const allow = /^(lang|htmlLang|langName|.*\.url|.*\.id|.*\.code|.*\.tags\.\d+|site\.name|.*\.kind|pages\.home\.cards\.\d+\.page|pages\.projects\.items\.\d+\.name)$/;
  const same = [];
  for (const L of ['ru', 'kk']) for (const [k, v] of flat(content[L])) if (typeof v === 'string' && v === en.get(k) && !allow.test(k) && /[A-Za-z]{4,}/.test(v) && !/^(GitHub|LinkedIn|ALMA|EduPath|Python|PyTorch|LightGBM|scikit-learn|AWS|IELTS)/.test(v)) same.push(`${L}:${k}="${v.slice(0, 25)}"`);
  same.forEach((s) => fail('identical to English: ' + s));
});

// ---------- TC-23 sitemap ----------
await test('TC-23', ['AC-05', 'FR-12'], 'sitemap.xml lists all 24 language pages and every listed URL exists', async (fail) => {
  const page = await newPage();
  const r = await page.request.get(BASE + '/sitemap.xml');
  if (r.status() !== 200) { fail('sitemap.xml status ' + r.status()); await done(page); return; }
  const locs = [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.length < 24) fail(`only ${locs.length} URLs`);
  for (const l of locs) { const path = new URL(l).pathname; const rr = await page.request.get(BASE + path); if (rr.status() !== 200) fail(`${path} -> ${rr.status()}`); }
  await done(page);
  return `${locs.length} URLs`;
});

// ---------- TC-24 repository hygiene ----------
await test('TC-24', ['AC-22', 'NFR-05', 'NFR-07'], 'Repository hygiene: no secrets, no placeholders/lorem/TODO, no dependencies, no unused files, source files UTF-8', async (fail) => {
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); if (['.git', 'node_modules', 'results', '.bolt'].includes(n)) return []; return statSync(p).isDirectory() ? walk(p) : [p]; });
  const files = walk(root).filter((p) => /\.(mjs|js|json|html|css|md|svg|txt|py)$/.test(p) && !p.includes('/site/') && !p.includes('package-lock') && !p.endsWith('tests/e2e.mjs'));
  const re = [[/(api[_-]?key|secret|password|passwd|token|BEGIN (RSA|PRIVATE))\s*[:=]\s*['"][^'"]{6,}/i, 'secret-like assignment'], [/lorem ipsum|your name here|example\.com\/your|\bTODO\b|\bFIXME\b|\bXXX\b|placeholder text/i, 'placeholder/TODO'], [/AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}/, 'token pattern'], [/\b\d{2}[BMD]\d{6}\b/, 'student ID (format 24B000000)']];
  for (const f of files) {
    if (/docs\/|AGENTS|README|ai\/|tests\//.test(f.replace(root, '')) && !/(content|src|templates|assets)\//.test(f.replace(root, ''))) { const t = readFileSync(f, 'utf8'); if (/\b\d{2}[BMD]\d{6}\b/.test(t)) fail(`${f.replace(root, '')}: student ID in repo docs`); continue; }
    const t = readFileSync(f, 'utf8');
    for (const [r, n] of re) if (r.test(t)) fail(`${f.replace(root, '')}: ${n}`);
  }
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  if (Object.keys(pkg.dependencies || {}).length || Object.keys(pkg.devDependencies || {}).length) fail('package.json lists dependencies');
  if (existsSync(join(root, 'package-lock.json'))) { const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')); if (Object.keys(lock.packages || {}).filter((k) => k).length) fail('package-lock lists packages'); }
  // every asset file is referenced
  const assets = walk(join(root, 'assets')).map((p) => p.replace(join(root, 'assets') + '/', ''));
  const refs = [readFileSync(join(root, 'templates/layout.html'), 'utf8'), readFileSync(join(root, 'templates/root.html'), 'utf8'), readFileSync(join(root, 'templates/notfound.html'), 'utf8')].join('\n');
  for (const a of assets) if (!refs.includes(a)) fail(`asset not referenced by any template: ${a}`);
  return `${files.length} files scanned`;
});

// ---------- TC-25 print ----------
await test('TC-25', ['NFR-10', 'US-06'], 'Printing / saving as PDF without scrolling shows all content (scroll-reveal sections are not left invisible)', async (fail) => {
  const page = await newPage({ viewport: { width: 390, height: 700 } });
  for (const u of ['/en/subjects.html', '/ru/projects.html', '/kk/privacy.html']) {
    await go(page, u);
    await page.waitForTimeout(500);
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(900); // opacity transition (0.5 s) must finish before reading the style
    const hidden = await page.$$eval('.reveal', (e) => e.filter((x) => getComputedStyle(x).opacity !== '1').length);
    if (hidden) fail(`${u}: ${hidden} sections invisible in print`);
  }
  await done(page);
});

// ---------- TC-26 deployed site: HTTPS ----------
await test('TC-26', ['AC-22', 'NFR-05'], 'Public URL (HTTPS): valid certificate, no mixed content, sitemap and hreflang use this host, behaviour of plain http://', async (fail) => {
  if (!BASE.startsWith('https://')) return { skip: 'only runs against an https:// BASE_URL' };
  const page = await newPage();
  const resp = await page.goto(BASE + '/en/', { waitUntil: 'load' }); // default context: invalid certificates make this throw
  const sec = await resp.securityDetails();
  if (!sec) fail('no TLS details');
  else if (sec.validTo * 1000 < Date.now()) fail('certificate expired');
  if (!page.url().startsWith('https://')) fail('final URL is not https: ' + page.url());
  const mixed = page.__requests.filter((r) => r.startsWith('http://'));
  if (mixed.length) fail('mixed content: ' + mixed[0]);
  const sm = await (await page.request.get(BASE + '/sitemap.xml')).text();
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.some((l) => !l.startsWith(BASE + '/'))) fail('sitemap URLs are not on ' + BASE + ' (update SITE_URL in src/config.mjs)');
  const alt = await page.$$eval('link[rel=alternate][hreflang]', (l) => l.map((x) => x.href));
  if (alt.some((h) => !h.startsWith(BASE + '/'))) fail('hreflang URLs are not on ' + BASE);
  let httpNote = '';
  try {
    const r = await page.request.get(BASE.replace('https://', 'http://') + '/en/', { maxRedirects: 0, timeout: 15000 });
    httpNote = r.status() >= 300 && r.status() < 400 ? 'http:// redirects to ' + (r.headers().location || '?') : 'http:// answers ' + r.status() + ' without redirect';
  } catch (e) { httpNote = 'http:// not reachable (' + e.message.split('\n')[0].slice(0, 40) + ')'; }
  await done(page);
  return `issuer ${sec ? sec.issuer : '?'}, valid until ${sec ? new Date(sec.validTo * 1000).toISOString().slice(0, 10) : '?'}; ${httpNote}`;
});

// ---------- TC-27 structure, accessible names and navigation consistency ----------
await test('TC-27', ['AC-16', 'AC-29', 'FR-11', 'NFR-03', 'US-07'], 'Every language page: one h1 and one main, no skipped heading levels, every link/button/field has an accessible name, same navigation and footer on all pages of a language, current page marked once', async (fail) => {
  const page = await newPage();
  const navSeen = {};
  const footSeen = {};
  for (const u of LANG_PAGES) {
    await go(page, u);
    const L = langOf(u);
    const s = await page.evaluate(() => {
      const name = (el) => {
        const t = (el.getAttribute('aria-label') || '').trim();
        if (t) return t;
        const by = el.getAttribute('aria-labelledby');
        if (by) { const x = by.split(/\s+/).map((i) => (document.getElementById(i) || {}).textContent || '').join(' ').trim(); if (x) return x; }
        if (el.labels && el.labels.length) { const x = [...el.labels].map((l) => l.textContent).join(' ').trim(); if (x) return x; }
        return (el.textContent || '').trim() || (el.querySelector('img[alt]') || { alt: '' }).alt.trim();
      };
      const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
      const skipped = levels.some((l, i) => (i === 0 ? l !== 1 : l > levels[i - 1] + 1));
      const unnamed = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), textarea, select')].filter((e) => !name(e)).map((e) => e.outerHTML.slice(0, 60));
      const unnamedNav = [...document.querySelectorAll('nav')].filter((n) => !(n.getAttribute('aria-label') || '').trim()).length;
      const navLinks = [...document.querySelectorAll('#site-nav a')].map((a) => [a.getAttribute('href'), a.textContent.trim()]);
      const cur = [...document.querySelectorAll('#site-nav a[aria-current="page"]')].map((a) => a.getAttribute('href'));
      const sw = [...document.querySelectorAll('.lang-switch a')].map((a) => [a.getAttribute('lang'), a.getAttribute('aria-current')]);
      const foot = [...document.querySelectorAll('.site-footer a')].map((a) => a.textContent.trim());
      return { h1: document.querySelectorAll('h1').length, mains: document.querySelectorAll('main').length, levels, skipped, unnamed, unnamedNav, navLinks, cur, sw, foot };
    });
    if (s.h1 !== 1) fail(`${u}: ${s.h1} h1 elements`);
    if (s.mains !== 1) fail(`${u}: ${s.mains} main elements`);
    if (s.skipped) fail(`${u}: heading levels ${s.levels.join(',')} skip a level`);
    if (s.unnamed.length) fail(`${u}: no accessible name: ${s.unnamed[0]}`);
    if (s.unnamedNav) fail(`${u}: ${s.unnamedNav} nav landmark(s) without aria-label`);
    const file = filePart(u);
    if (s.navLinks.length !== 7) fail(`${u}: ${s.navLinks.length} primary navigation items (want 7)`);
    const wantCur = file === 'privacy.html' ? [] : [file]; // the privacy page is linked from the footer, not from the main navigation
    if (JSON.stringify(s.cur) !== JSON.stringify(wantCur)) fail(`${u}: current-page marking ${JSON.stringify(s.cur)}, want ${JSON.stringify(wantCur)}`);
    if (s.sw.map((x) => x[0]).join() !== 'en,ru,kk' || s.sw.filter((x) => x[1] === 'true').map((x) => x[0]).join() !== L) fail(`${u}: language switcher ${JSON.stringify(s.sw)}`);
    const nk = JSON.stringify(s.navLinks);
    if (navSeen[L] && navSeen[L] !== nk) fail(`${u}: primary navigation differs from the other ${L} pages`);
    navSeen[L] ||= nk;
    const fk = JSON.stringify(s.foot);
    if (footSeen[L] && footSeen[L] !== fk) fail(`${u}: footer links differ from the other ${L} pages`);
    footSeen[L] ||= fk;
  }
  await done(page);
  return `${LANG_PAGES.length} pages`;
});

// ---------- TC-28 text size enlarged to 200 % ----------
await test('TC-28', ['AC-30', 'NFR-01', 'NFR-03'], 'Browser text size set to 200 %: text really doubles (relative units) and no page scrolls sideways or clips content at 1280 and 640 px', async (fail) => {
  const page = await newPage();
  for (const w of [1280, 640]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const u of LANG_PAGES) {
      await go(page, u);
      const base = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('main p, main li')).fontSize));
      await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%', 'important')); // CSSOM change; an injected <style> would be blocked by the CSP
      const o = await page.evaluate(() => {
        const de = document.documentElement;
        const bad = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > de.clientWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.classList.contains('skip-link') && !e.closest('.visually-hidden'); }).slice(0, 2).map((e) => e.className || e.tagName);
        return { fs: parseFloat(getComputedStyle(document.querySelector('main p, main li')).fontSize), sw: de.scrollWidth, cw: de.clientWidth, bad };
      });
      if (o.fs < base * 1.9) fail(`${w}px ${u}: body text ${base}px -> ${o.fs}px (not relative)`);
      if (o.sw > o.cw + 1) fail(`${w}px ${u}: scrollWidth ${o.sw} > ${o.cw}`);
      else if (o.bad.length) fail(`${w}px ${u}: content outside viewport: ${o.bad.join(',')}`);
    }
  }
  await done(page);
  return `2 widths x ${LANG_PAGES.length} pages`;
});


const browserVersion = browser.version();
await browser.close();

mkdirSync(join(root, 'tests/results'), { recursive: true });
const summary = { label, base: BASE, date: new Date().toISOString(), browser: 'chromium ' + browserVersion + ' (Playwright ' + require('playwright/package.json').version + ')', total: results.length, passed: results.filter((r) => r.status === 'PASS').length, failed: results.filter((r) => r.status === 'FAIL').length, skipped: results.filter((r) => r.status === 'SKIP').length, results };
writeFileSync(join(root, `tests/results/${label}.json`), JSON.stringify(summary, null, 2) + '\n');
console.log(`\n${summary.passed}/${summary.total} passed, ${summary.failed} failed, ${summary.skipped} skipped -> tests/results/${label}.json`);
process.exit(summary.failed ? 1 : 0);
