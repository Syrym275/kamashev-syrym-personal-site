// Key-parity check for content/*.json (AC-23): identical keys, no empty values, no placeholders.
import { readFileSync } from 'node:fs';
const langs = ['en', 'ru', 'kk'];
const data = Object.fromEntries(langs.map((l) => [l, JSON.parse(readFileSync(new URL(`../content/${l}.json`, import.meta.url), 'utf8'))]));
const flat = (o, p = '') => Array.isArray(o)
  ? o.flatMap((v, i) => flat(v, `${p}[${i}]`))
  : o && typeof o === 'object'
    ? Object.entries(o).flatMap(([k, v]) => flat(v, p ? `${p}.${k}` : k))
    : [[p, o]];
const maps = Object.fromEntries(langs.map((l) => [l, new Map(flat(data[l]))]));
const problems = [];
for (const l of langs) {
  for (const k of maps.en.keys()) if (!maps[l].has(k)) problems.push(`${l}: missing key ${k}`);
  for (const k of maps[l].keys()) if (!maps.en.has(k)) problems.push(`${l}: extra key ${k}`);
  for (const [k, v] of maps[l]) {
    if (typeof v === 'string' && v.trim() === '') problems.push(`${l}: empty value ${k}`);
    if (typeof v === 'string' && /lorem ipsum|todo|tbd|placeholder|\?\?\?/i.test(v)) problems.push(`${l}: placeholder text in ${k}`);
  }
}
// Links must be identical across languages (null stays null).
for (const k of maps.en.keys()) if (/\.url$/.test(k)) for (const l of langs) if (maps[l].get(k) !== maps.en.get(k)) problems.push(`${l}: url differs at ${k}`);
console.log(`keys per language: ${langs.map((l) => `${l}=${maps[l].size}`).join(', ')}`);
if (problems.length) { console.log('PROBLEMS:\n' + problems.map((p) => ' - ' + p).join('\n')); process.exit(1); }
console.log('OK: all languages have identical keys, no empty values, no placeholders');
