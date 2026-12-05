// Runs tests/deployed-smoke.js against BASE_URL (default: the local server) through Playwright and saves the result.
//   node tests/smoke-local.mjs [label]        (label default: smoke-local)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL } from '../src/config.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const label = process.argv[2] || 'smoke-local';
const src = readFileSync(join(root, 'tests/deployed-smoke.js'), 'utf8');
// checksums of every file of the built site (what must be uploaded); a tampered copy can be tested with TAMPER=1
const manifest = {};
(function walk(dir, rel = '') {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, rel + name + '/');
    else manifest[rel + name] = createHash('sha256').update(readFileSync(full)).digest('hex');
  }
})(join(root, 'site'));
if (process.env.TAMPER) manifest['en/privacy.html'] = '0'.repeat(64);
writeFileSync(join(root, 'tests/results/site-manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(BASE + '/en/');
const out = await page.evaluate(`(${src})(${JSON.stringify({ canonicalOrigin: SITE_URL, manifest })})`);
await browser.close();
writeFileSync(join(root, `tests/results/${label}.json`), JSON.stringify(out, null, 2) + '\n');
console.log(out.ok ? 'OK' : 'PROBLEMS', `${out.pages} pages, ${out.links} assets/links checked`);
for (const p of out.problems) console.log(' -', p);
console.log(JSON.stringify(out.info));
process.exit(out.ok ? 0 : 1);
