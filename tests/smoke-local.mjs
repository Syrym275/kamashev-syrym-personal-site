// Runs tests/deployed-smoke.js against BASE_URL (default: the local server) through Playwright and saves the result.
//   node tests/smoke-local.mjs [label]        (label default: smoke-local)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL } from '../src/config.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const label = process.argv[2] || 'smoke-local';
const src = readFileSync(join(root, 'tests/deployed-smoke.js'), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(BASE + '/en/');
const out = await page.evaluate(`(${src})(${JSON.stringify({ canonicalOrigin: SITE_URL })})`);
await browser.close();
writeFileSync(join(root, `tests/results/${label}.json`), JSON.stringify(out, null, 2) + '\n');
console.log(out.ok ? 'OK' : 'PROBLEMS', `${out.pages} pages, ${out.links} assets/links checked`);
for (const p of out.problems) console.log(' -', p);
console.log(JSON.stringify(out.info));
process.exit(out.ok ? 0 : 1);
