#!/usr/bin/env python3
"""Regenerate docs/04-testing.md from tests/results/*.json and docs/01-requirements.md.

    python3 tests/make-traceability.py

Reads run1-bolt-first-output.json (baseline), run3-after-all-fixes.json (after fixing Bolt's defects),
run4-after-review.json (local, after the second-tool review) and run5-after-kazakh-review.json (local, final: after the Kazakh reader's corrections) and, if present, deployed.json
(full suite run against the public URL) and smoke-live.json (tests/deployed-smoke.js run on the public URL). The defect log and the manual test
table are maintained in docs/04-testing-manual.md and appended unchanged.
"""
import json, os, re, sys

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
res = lambda n: os.path.join(root, 'tests', 'results', n)
base = json.load(open(res('run1-bolt-first-output.json'), encoding='utf8'))
mid = json.load(open(res('run3-after-all-fixes.json'), encoding='utf8'))
rev = json.load(open(res('run4-after-review.json'), encoding='utf8'))
fin = json.load(open(res('run5-after-kazakh-review.json'), encoding='utf8'))
smoke = json.load(open(res('smoke-live.json'), encoding='utf8')) if os.path.exists(res('smoke-live.json')) else None
dep = json.load(open(res('deployed.json'), encoding='utf8')) if os.path.exists(res('deployed.json')) else None
bmap = {r['id']: r for r in base['results']}
mmap = {r['id']: r for r in mid['results']}
fmap = {r['id']: r for r in fin['results']}
dmap = {r['id']: r for r in dep['results']} if dep else {}

req = open(os.path.join(root, 'docs', '01-requirements.md'), encoding='utf8').read()
acs = re.findall(r'^\| (AC-\d+) \| (US-\d+) \| (.*?) \|\s*$', req, flags=re.M)


def short(t):
    t = re.sub(r'\*\*', '', t)
    m = re.search(r'Then (.*)', t)
    s = (m.group(1) if m else t).strip().rstrip('.')
    return (s[:92] + '…') if len(s) > 93 else s


acmap = {}
for tc, r in fmap.items():
    for a in r['acs']:
        if a.startswith('AC-'):
            acmap.setdefault(a, []).append(tc)

b = lambda tc: bmap[tc]['status'] if tc in bmap else 'n/a (added later)'
m = lambda tc: mmap[tc]['status'] if tc in mmap else 'n/a (added later)'
# acceptance criteria that tests/deployed-smoke.js also checks on the public URL
SMOKE_ACS = {'AC-10': 'links and assets', 'AC-19': 'HTTP 404 at several depths', 'AC-21': 'no third-party references', 'AC-22': 'HTTPS, CSP meta', 'AC-28': 'canonical links'}
d = lambda tc: dmap[tc]['status'] if tc in dmap else ('not run' if not dep else 'n/a')

rows = []
for ac, us, txt in acs:
    tcs = acmap.get(ac, [])
    if ac == 'AC-25':
        tcs = ['TC-01', 'TC-10']  # the navigation and language-switching smoke tests, Chromium only
    bl = ', '.join(f'{t}: {b(t)}' for t in tcs) or '–'
    ml = ', '.join(f'{t}: {m(t)}' for t in tcs) or '–'
    fl = ', '.join(f'{t}: {fmap[t]["status"]}' for t in tcs) or '–'
    dl = ', '.join(f'{t}: {d(t)}' for t in tcs) or '–'
    if ac in ('AC-27', 'AC-28', 'AC-29', 'AC-30'):
        bl = ml = 'n/a (criterion added after the review)'
    if smoke and ac in SMOKE_ACS:
        dl = (dl + '; ' if dep else '') + f'live smoke ({SMOKE_ACS[ac]}): ' + ('PASS' if smoke['ok'] else 'FAIL')
    note = ''
    if ac == 'AC-25':
        fl = 'Chromium: ' + ', '.join(f'{t}: {fmap[t]["status"]}' for t in tcs) + '; Firefox/WebKit: manual M-05'
        dl = 'manual M-05'
        note = 'Firefox and WebKit could not be installed in the build sandbox, so only Chromium is automated.'
    if ac == 'AC-22':
        note = 'HTTPS is checked on the public URL by TC-26 and M-02; CSP and secrets by TC-16 and TC-24.'
    if ac == 'AC-20':
        note = 'Wording tightened after the public site showed a cookie set by the host (D-18); TC-19 now requires the privacy page to name it, and failed first (review-cookie-before-fix.json).'
    if ac == 'AC-27':
        note = 'Added after the second-tool review (finding QA-02); failed first (run in review-before-fixes.json). Real mail-app hand-off: M-03.'
    if ac == 'AC-28':
        note = 'Added after the review (QA-26); failed first locally and on the public URL (smoke-live-before-redeploy.json).'
    if ac == 'AC-29':
        note = 'Added after the review (QA-06, QA-21, QA-29); passed at once, so shown able to fail by injecting defects (review-mutations.json).'
    if ac == 'AC-30':
        note = 'Added after the review (QA-06, QA-08); failed first and exposed D-14 (review-d14-before-fix.json). 200 % browser zoom is checked as a 640 px viewport (TC-09).'
    if ac == 'AC-04':
        note = 'Invalid stored values added after the review (QA-01, QA-20); passed at once, shown able to fail by mutation (review-mutations.json).'
    if ac == 'AC-09':
        note = 'rel attributes are automated (TC-05); that the linked pages open is checked by hand (M-04).'
    if ac == 'AC-11':
        note = 'Draft content verified with a test seam (TC-06); the real mail-app hand-off is manual (M-03).'
    rows.append(f'| {ac} | {us} | {short(txt)} | {", ".join(tcs) or "–"} | {bl} | {ml} | {fl} | {dl} | {note} |')

tcrows = []
for r in fin['results']:
    tcrows.append(f'| {r["id"]} | {", ".join(r["acs"])} | {r["title"]} | {b(r["id"])} | {m(r["id"])} | {r["status"]} | {d(r["id"]) if dep else "not run"} |')

head = f'''# Testing, defects and traceability (T6)

This file is generated by `python3 tests/make-traceability.py` from the saved result files; the manual part is in `docs/04-testing-manual.md`.

## 1. Test approach
- **Automated, run on every change:** `tests/e2e.mjs` (Playwright + axe-core, Chromium) runs {fin["total"]} tests, TC-01..TC-28, against the built site served by `npm start`. `tests/check-i18n.mjs` and `tests/check-ids.py` are part of `npm test` (TC-22 also calls the first).
- **Failing first:** the suite was run on Bolt's first output before any fix (`tests/results/run1-bolt-first-output.json`: {base["passed"]} of {base["total"]} passed). Defects were fixed and the suite re-run (`tests/results/run3-after-all-fixes.json`: {mid["passed"]} of {mid["total"]} passed, {mid.get("skipped", 0)} skipped). A review of the requirements by a second AI tool then led to four new criteria (AC-27..AC-30), two new tests (TC-27, TC-28) and wider ones; TC-02, TC-03, TC-06, TC-07, TC-09, TC-15 and TC-21 were made stricter, so their earlier columns show the narrower version of the test; the new and widened tests were run before the fixes (`review-before-fixes.json`, `review-d14-before-fix.json`), defects were fixed, and the run after the review is `tests/results/run4-after-review.json`: {rev["passed"]} of {rev["total"]} passed, {rev.get("skipped", 0)} skipped. The Kazakh reader's corrections (M-06) changed seven pages; the whole suite was run again and the final run is `tests/results/run5-after-kazakh-review.json`: {fin["passed"]} of {fin["total"]} passed, {fin.get("skipped", 0)} skipped, in {fin["browser"]}. TC-25 was added after the first run; it was shown failing on 3 of 3 pages before its fix and passing after.
- **Tests that could not fail were repaired:** TC-17 passed without its fix at desktop width, so it now runs at phone width and was shown failing again without the fix.
- **Test bugs found and corrected** (not product defects): three false positives in the first run (the example address in a validation hint, slug values in `home.cards`, the Smart Campus link missing from the link allow-list), an axe contrast reading taken while a fade-in was still running (axe now scans with reduced motion, which also scans below-the-fold content), a phone-number pattern that matched digits on separate lines, and a print test that read opacity mid-transition.
- **Manual tests** (`docs/04-testing-manual.md`) cover what automation cannot: real phones, Firefox and Safari, mail-app hand-off, Kazakh review and the test with a second person.
- **Deployed-site tests:** `tests/deployed-smoke.js` runs inside a page of the site (25 sitemap URLs requested directly, every asset and internal link, HTTP 404 at four depths, `/en` without a slash, third-party references, canonical links, CSP meta, `.htaccess` not served). The same file was run on the local copy (`tests/results/smoke-local.json`, through `tests/smoke-local.mjs`) and on the public URL from the built-in browser pane (`smoke-live-before-redeploy.json`, `smoke-live-run1.json`, `smoke-live-run2.json`, `smoke-live.json`). The full Playwright suite can also be pointed at the public URL (`BASE_URL=https://... node tests/e2e.mjs --label deployed`); TC-26 only runs there.
- **How size and speed are measured (TC-21):** Chromium with a 390 px phone viewport, simulated 1.6 Mbit/s down, 750 kbit/s up and 150 ms round trip, cold cache, no CPU throttling, one run per page for all 24 language pages; bytes are the decoded size of every response (so stricter than compressed transfer) and LCP is read from the browser's own `largest-contentful-paint` entry. It is a lab figure, not a real device.
- **Limits:** automated runs are Chromium only (Firefox and WebKit could not be downloaded in the build sandbox). Size and LCP come from a simulated slow-4G profile, not a real device. TC-06 checks the draft's address, subject and body through a test seam in the page script and that no request is sent; opening a real mail program is manual.

## 2. Test cases and results
| ID | Covers | Test | Bolt first output | After Bolt fixes | After review (final, local) | Public site |
|---|---|---|---|---|---|---|
''' + '\n'.join(tcrows) + '''

## 3. Traceability: acceptance criterion → test → result
| AC | Story | Expected result (short) | Test(s) | Bolt first output | After Bolt fixes | After review (final, local) | Public site | Note |
|---|---|---|---|---|---|---|---|---|
''' + '\n'.join(rows) + '\n\n'

tail = open(os.path.join(root, 'docs', '04-testing-manual.md'), encoding='utf8').read()
open(os.path.join(root, 'docs', '04-testing.md'), 'w', encoding='utf8').write(head + tail)
print('docs/04-testing.md written:', len(rows), 'AC rows,', len(tcrows), 'test rows')
