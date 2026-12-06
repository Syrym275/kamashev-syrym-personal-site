## 4. Defect log
Severity: critical = site unusable or a requirement broken on every page; major = a requirement broken; minor/low = cosmetic, dev-only or housekeeping. "Origin" says which tool produced the faulty code or text.

| ID | Defect | Origin | Found by | Fixed in | Severity |
|---|---|---|---|---|---|
| D-01 | CSS and JS returned 404 on all 24 language pages (`assetsBase` was `..`, so pages asked for `/css/site.css`); pages were unstyled and had no script | Bolt.new | TC-04, TC-16 (baseline) | 991178b | critical |
| D-02 | Language-switcher links were relative to the wrong folder (`/en/` → `/en/ru/`, a 404) | Bolt.new | TC-01, TC-18 | 991178b | critical |
| D-03 | Root page did not fall back to English for an unsupported browser language (AC-04) | Bolt.new | TC-02 | 991178b | major |
| D-04 | Without JavaScript the contact form was usable and a submit sent name, email and message to the server in the URL (breaks "nothing is sent") | Bolt.new | TC-17 | 260fd55 | major |
| D-05 | Mail address was a literal in `site.js` instead of `src/config.mjs` (Bolt reported this itself as a deviation) | Bolt.new | code review | 260fd55 | minor |
| D-06 | Header row wider than 320 px; the Russian h1 word «конфиденциальности» (327 px) overflowed a 288 px column | Bolt.new | TC-09 | 991178b | major |
| D-07 | Card titles, footer links, brand and stand-alone links were about 20 px high (AC-15 asks for 44 px) | Bolt.new | TC-11 | 991178b | major |
| D-08 | A dead "Open menu" button was shown on phones without JavaScript | Bolt.new | screenshot review, then TC-17 | 991178b | minor |
| D-09 | Printing or saving as PDF without scrolling left 3 of 4 scroll-reveal sections invisible | Bolt.new | review, then TC-25 | 319d289 | minor |
| D-10 | Dev server (`scripts/serve.mjs`) served files from a sibling folder whose name starts with `site` (prefix check) and listened on all interfaces; dev-only, never deployed | Bolt.new | code review, shown with curl | bfaaab0 | low |
| D-11 | Dead code and files: unused `__this__` branch, unused mime types, empty `package-lock.json` named "project" | Bolt.new | code review | bfaaab0 | trivial |
| D-12 | Claims on the site that the author had not stated: olympiad "won", "lift weights", volunteer-project details; an extra ALMA detail about simulation (removed as an NDA precaution, restored later at the author's request) | Claude (content drafting) | fact check of every sentence against the author's facts | ae2d548 | major |
| D-13 | **Open / unverified:** a very long message in Russian or Kazakh may exceed the URL length that some mail programs accept for a `mailto:` link (percent-encoding makes Cyrillic about 6 times longer) | design limit | review | – | low; checked by hand in M-03 |
| D-14 | At 200 % browser text size on a 640 px wide screen the two-column card grid of the Kazakh home page was wider than the screen (665 px against 640 px) and the page scrolled sideways: a pixel breakpoint and `1fr` columns that cannot shrink below their longest word | Bolt.new | TC-28 (new; motivated by review findings QA-06 and QA-08), `review-d14-before-fix.json` | 3cda4ce | minor |
| D-15 | No `canonical` link on any of the 24 pages (sitemap and `hreflang` were present) | Bolt.new | review finding QA-26; TC-03 and the live smoke test (24 problems on the public site, `smoke-live-before-redeploy.json`) | 3cda4ce | minor |
| D-16 | After a valid form submit nothing on the page said that only a draft had been prepared; a visitor without a mail program saw nothing happen | Bolt.new, gap in the requirements | review finding QA-02; TC-06 and TC-07 failed before the fix | 3cda4ce | minor |
| D-17 | The author's own student ID was written as a literal into the test file (commit d3e162d of the public repository), against the rule that it appears in the report only | Claude (test code) | publication audit of the review (`docs/02-content-privacy.md` section 5) | f21dc43 (removed from the current files; the old commit still contains it) | low |
| D-18 | The privacy page said "no cookies", but on the public site the free host stores one cookie (`__test`) for its robot check and shows a JavaScript-only page to any client that does not have it. The statement was true for the site's own files (TC-16) and false for what a visitor gets | the claim was ours; the cookie is the host's | live check of the public site (motivated by review findings QA-11 and QA-24: privacy claims must match the deployed site); TC-19 failed before the fix (`review-cookie-before-fix.json`) | 1ae5b83 | minor |

## 5. Manual tests (to be run on the public site)
Result column is filled in after each run; the report has the screenshots and the tester's notes. A first live-site check of 25 pages, assets, the 404 page and the sitemap was run from the browser pane (`tests/results/deployed-browser-check.json`); it is not the full automated suite. The tester is a person other than the author; their name appears only in the report, with their consent.

| ID | Test | Result |
|---|---|---|
| M-01 | On a real phone (Chrome or Safari): open the public URL, check the root redirect, switch EN/RU/KK on three different pages, open and close the menu, scroll the whole page | pending |
| M-02 | Browser shows a valid HTTPS padlock; open the `http://` address and note whether it redirects | **Pass** (5 Dec, 21:40): padlock shown (S1); the `http://` address jumps to `https://` automatically |
| M-03 | Contact form in each language: empty submit shows the page-language error; valid submit opens a mail draft with the right address, subject and body (Gmail app or Apple Mail, desktop mail client) and the message "nothing is sent until you send the draft" appears under the button (AC-27); try a long message (~800 characters) in Russian and note any truncation (D-13) | **Partly done** (5 Dec, 21:45): English contact page, valid submit opened a Microsoft Outlook draft addressed to the published address (S7a) and the message arrived in Gmail with the typed name, e-mail and text (S7b). Russian, Kazakh and the long-message case still to do |
| M-04 | Click every external link (GitHub profile, wrist-sleep-staging, Smart Campus, LinkedIn) from the public site in a private window; each opens without signing in | pending |
| M-05 | Firefox and Safari (desktop or iOS) smoke test: language switching on three pages, menu, form validation message, Kazakh letters ә ғ қ ң ө ұ ү һ і display correctly | pending |
| M-06 | A Kazakh-speaking reader reads all Kazakh pages and lists corrections; the author applies or rejects each one | **Done** (6 Dec): a Kazakh-speaking relative of the author read all 222 text rows of the review sheet (the sheet lists every Kazakh string with its English and Russian meaning; the reader's name is in the report only). Empty cells in the last column meant "correct", because the reader was asked to write only the corrections. 8 rows had a correction: 6 applied, 2 applied in part (log below). The whole automated suite was run again on the changed text: 27 of 28 passed, 1 skipped (`tests/results/run5-after-kazakh-review.json`) |
| M-07 | User test with a second person (script below) | pending |
| M-08 | Screenshots of the public site: desktop and phone, in all three languages | **Done** (S1–S4, S7a, S7b, S8 in `docs/screenshots/`; desktop in all three languages, one phone view; phone menu and phone form errors were not captured; the university e-mail addresses visible in S7a and S7b are covered with grey boxes) |
| M-09 | After every upload to the host: run `tests/deployed-smoke.js` from the browser pane on the public URL with the checksums of the tested build; every page, asset, 404 depth, canonical link, cookie and file checksum must pass | **Run 1** (6 Dec, upload of the build from 18c514f, before the privacy-page correction): pass, 25 pages, 31 assets and links, 31 files identical to the tested build (`tests/results/smoke-live-run1.json`). **Run 2** (6 Dec, 08:00 UTC, after the privacy pages were uploaded again): pass, 0 problems, 25 pages, 31 assets and links, 31 of 31 files identical to the current build, only cookie `__test` (`tests/results/smoke-live.json`). Between the two runs the host still served the old privacy pages after two upload attempts (probably the FTP client skipping files it judged unchanged); the checksum comparison is what showed it |

### Kazakh review log (M-06)
| Sheet row | Place on the site | Original | Reader's correction | Decision |
|---|---|---|---|---|
| 25 | home page meta description | `…студенті, машиналық оқыту саласында жұмыс істейтін Сырым Камашевтің жеке сайты.` | the clause about machine learning moved to the front, the rest unchanged | applied (the reader's text had no full stop; the full stop of the original was kept) |
| 40 | home page, plans teaser heading | Алда не бар | Келесі | applied |
| 60 | subjects page description | `…тақырыптар бойынша…` | `…түрлі тақырыптар бойынша…` | applied |
| 135 | projects page introduction | Жобалардан таңдама. | Жобалар таңдамасы. | applied |
| 175 | plans page introduction | Мен қайда бара жатқаным. | Менің қайда бара жатқаным. | applied |
| 193 | form hint under the button | Түйме | Батырма | applied (the word for "button" is now the same everywhere it occurs) |
| 218 | privacy page, contact data | Түймені … кетеді | Батырманы … «жіберідерді» | «Батырманы» applied. The second change gives «жіберідерді», which is not a Kazakh word and looks like a typing slip, so the original «кетеді» was kept and the reader was asked what was meant |
| 221 | 404 page title | Бет табылмады | Бұл парақша табылмады | «Бұл» applied. «парақша» not applied: the navigation («Басты бет») and the text of the same page use «бет», and one term for "page" is kept across the site |

### User test script (M-07), about 10 minutes, on the tester's own phone
1. "Open this address. What is this site about?" (pass: the tester names the author, the university and the field within 10 seconds; one tester is an observation about the wording, not a measured rate)
2. "Switch the site to Kazakh." (expect: one tap, same page)
3. "Find which school the author attended." (education page)
4. "Find the link to the sleep-staging project and open it." 
5. "Send the author a short message using the site." (expect: mail draft opens)
6. "Find where the site says what data it collects."
Record per task: done without help / with help / failed, time, and any comment about confusing wording. After the test: "What would you change first?"

## 6. Known limitations
- Automated tests run in Chromium only; Firefox and Safari are manual (M-05).
- No screen-reader test (NVDA, VoiceOver or TalkBack) was run. Accessibility is covered by axe-core in light and dark mode, keyboard and focus checks, page-structure and accessible-name checks (TC-27), text size 200 % and widths from 320 to 1920 px; a screen-reader pass is recommended further work.
- Kazakh text was read by one reader, who was asked to mark only the rows that needed a correction; a row left empty is taken as correct. The author does not read Kazakh, so he could not check the reader's choices himself (two were queried, see the log).
- One tester only: the user test is a usability observation, not a statistic.
- `mailto:` hands the message to the visitor's own mail program; there is no server-side form and no delivery confirmation (a deliberate privacy decision, see `docs/02-content-privacy.md`).
- Free hosting: no control over response headers (so no HSTS or `frame-ancestors`; the Content-Security-Policy is a `<meta>` tag), the host may keep server logs, and uptime is best-effort.
- **Host robot check (free plan, cannot be switched off):** the first request from a client that does not have the host's cookie `__test` gets a page that needs JavaScript and cookies and then reloads the URL with `?i=1`. Visitors with JavaScript or cookies off, search-engine crawlers, link-preview tools and scripts therefore see "This site requires Javascript to work" instead of the site. TC-17 (no JavaScript) tests the site's own files; on the public host the first visit always needs JavaScript. InfinityFree states that this system is mandatory on all free accounts and cannot be disabled (<https://forum.infinityfree.com/t/browser-security-system-features-and-limitations/49353>). It also explains why checks of the public site had to be run from a browser.
