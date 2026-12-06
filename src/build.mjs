// Static site generator: content/*.json + templates/*.html -> site/
// Node 20+ built-ins only.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, GITHUB, LINKEDIN, EMAIL_USER, EMAIL_DOMAIN } from './config.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const langs = ['en', 'ru', 'kk'];
const pages = ['index', 'education', 'subjects', 'activities', 'projects', 'plans', 'contact', 'privacy'];
const content = Object.fromEntries(langs.map((l) => [l, JSON.parse(read(`content/${l}.json`))]));

// ---------- tiny template engine ----------
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function lookup(obj, path) {
  if (path === 'this') return obj && obj.this;
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}

function fillBody(template, vars) {
  template = template.replace(/\{\{#if ([\w.]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, path, body) => (lookup(vars, path) ? body : ''));
  return template
    .replace(/\{\{\{([\w.]+)\}\}\}/g, (_, path) => String(lookup(vars, path) ?? ''))
    .replace(/\{\{([\w.]+)\}\}/g, (_, path) => escapeHtml(lookup(vars, path) ?? ''));
}

function fill(template, vars) {
  // {{#each path}}...{{/each}} with correct nesting via a depth counter.
  let out = '';
  let pos = 0;
  const openRe = /\{\{#each ([\w.]+)\}\}/g;
  while (pos < template.length) {
    openRe.lastIndex = pos;
    const m = openRe.exec(template);
    if (!m) { out += fillBody(template.slice(pos), vars); break; }
    out += fillBody(template.slice(pos, m.index), vars);
    let depth = 1;
    const tagRe = /\{\{(?:#each [\w.]+|\/each)\}\}/g;
    tagRe.lastIndex = m.index + m[0].length;
    let end = -1;
    let t;
    while ((t = tagRe.exec(template))) {
      depth += t[0].startsWith('{{#each') ? 1 : -1;
      if (depth === 0) { end = t.index; break; }
    }
    if (end === -1) throw new Error('Unbalanced #each in template');
    const body = template.slice(m.index + m[0].length, end);
    const list = lookup(vars, m[1]) || [];
    out += list.map((entry) => fill(body, { ...vars, item: entry, this: entry })).join('');
    pos = end + '{{/each}}'.length;
  }
  return out;
}

// ---------- shared page chrome ----------
const NAV = [
  ['home', 'index.html'], ['education', 'education.html'], ['subjects', 'subjects.html'],
  ['activities', 'activities.html'], ['projects', 'projects.html'], ['plans', 'plans.html'], ['contact', 'contact.html'],
];

function pageHref(lang, file) {
  return file === 'index.html' ? `${lang}/` : `${lang}/${file}`;
}

function buildLangSwitcher(lang, file) {
  return langs.map((l) => {
    const href = '../' + pageHref(l, file); // from /<lang>/ up to the site root, then into the other language
    const label = escapeHtml(content[l].langName);
    const cur = l === lang ? ' aria-current="true"' : '';
    return `<a href="${href}" lang="${l}" hreflang="${l}"${cur}>${label}</a>`;
  }).join('\n        ');
}

// Projects with url === null show ui.noLink; mark them once here.
function withNoLink(p) {
  if (!p || !p.items) return p;
  return { ...p, items: p.items.map((it) => (it.url ? it : { ...it, noLink: true })) };
}

function headLinks(lang, file) {
  const links = langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}/${pageHref(l, file)}">`);
  links.push(`<link rel="alternate" hreflang="x-default" href="${SITE_URL}/${pageHref('en', file)}">`);
  links.push(`<link rel="canonical" href="${SITE_URL}/${pageHref(lang, file)}">`);
  return links.join('\n');
}

function renderPage(c, lang, file, innerTemplate) {
  const p = c.pages[file === 'index.html' ? 'home' : file.replace('.html', '')];
  const navHtml = NAV.map(([key, href]) => ({
    label: c.nav[key],
    href,
    current: href === file,
  }));
  const vars = {
    htmlLang: c.htmlLang,
    title: p.title,
    description: p.description,
    headLinks: headLinks(lang, file),
    assetsBase: '../assets',
    site: c.site,
    ui: c.ui,
    footer: c.footer,
    githubUrl: GITHUB,
    linkedinUrl: LINKEDIN,
    homeHref: 'index.html',
    privacyHref: 'privacy.html',
    langSwitcher: buildLangSwitcher(lang, file),
    nav: navHtml,
    emailDisplay: `${EMAIL_USER} (at) ${EMAIL_DOMAIN}`,
    emailUser: EMAIL_USER,
    emailDomain: EMAIL_DOMAIN,
    p: withNoLink(p),
  };
  const contentHtml = fill(innerTemplate, vars);
  return fill(read('templates/layout.html'), { ...vars, content: contentHtml });
}

// ---------- pages ----------
const pageTemplates = {
  'index.html': 'templates/home.html',
  'education.html': 'templates/education.html',
  'subjects.html': 'templates/subjects.html',
  'activities.html': 'templates/activities.html',
  'projects.html': 'templates/projects.html',
  'plans.html': 'templates/plans.html',
  'contact.html': 'templates/contact.html',
  'privacy.html': 'templates/privacy.html',
};

const outDir = join(root, 'site');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const l of langs) mkdirSync(join(outDir, l), { recursive: true });

for (const lang of langs) {
  const c = content[lang];
  for (const [file, tpl] of Object.entries(pageTemplates)) {
    writeFileSync(join(outDir, lang, file), renderPage(c, lang, file, read(tpl)));
  }
}

// root chooser
{
  const c = content.en;
  const vars = {
    siteName: c.site.name,
    tagline: c.site.tagline,
    langs: langs.map((l) => ({ href: `${l}/`, lang: l, langName: content[l].langName, tagline: content[l].site.tagline })),
  };
  writeFileSync(join(outDir, 'index.html'), fill(read('templates/root.html'), vars));
}

// 404 (trilingual, root-absolute paths)
{
  const vars = {
    langs: langs.map((l) => ({
      lang: l,
      langName: content[l].langName,
      title: content[l].pages.notFound.title,
      text: content[l].pages.notFound.text,
      href: `/${l}/`,
    })),
  };
  writeFileSync(join(outDir, '404.html'), fill(read('templates/notfound.html'), vars));
}

// sitemap.xml
{
  const urls = [
    ...langs.flatMap((l) => pages.map((p) => `${SITE_URL}/${pageHref(l, p + '.html')}`)),
    `${SITE_URL}/`,
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n';
  writeFileSync(join(outDir, 'sitemap.xml'), xml);
}

// copy static assets and .htaccess
function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(join(root, src), { withFileTypes: true })) {
    const s = join(root, src, entry.name);
    const d = join(dest, entry.name);
    if (entry.isDirectory()) copyDir(join(src, entry.name), d);
    else writeFileSync(d, readFileSync(s));
  }
}
copyDir('assets', join(outDir, 'assets'));
writeFileSync(join(outDir, '.htaccess'), read('.htaccess'));

console.log(`site/ written: ${langs.length * pages.length + 2} HTML pages (language pages, root chooser, 404), sitemap.xml, assets`);
