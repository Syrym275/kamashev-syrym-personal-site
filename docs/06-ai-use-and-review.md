# AI use, context engineering and code review (T7)

Author: Syrym Kamashev. All commits are authored by the author's GitHub account; AI-written parts are identified below and in the AI evidence file.

## 1. Tools and models
| Tool | Model | Used for |
|---|---|---|
| Claude (claude.ai, agent session with file, shell and browser-test tools) | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | planning, requirements, design, content and translation drafts, tests, debugging, review, documents |
| Bolt.new (Free plan, free tokens only) | model not shown by the Bolt interface | first generated version of the site (one prompt, `ai/prompt-01-initial.md`) |
| ChatGPT (used as the cross-check tool, an AI chat tool other than Claude) | GPT-6, as stated by the author | independent review of `docs/01-requirements.md` (E10); it did not write any file of the project |

## 2. Context engineering
- **One source of truth for the agent.** `AGENTS.md` states scope (static, three languages, no login, no third parties), conventions, commands and a definition of done; `docs/01-requirements.md` gives stable IDs (FR/NFR/US/AC) that prompts and tests refer to; visible text lives only in `content/{en,ru,kk}.json`, so an AI can change layout without touching facts.
- **The repository is the context.** Bolt received the repository (import link), so it read AGENTS.md, the requirements and the content files instead of a long pasted brief; the prompt itself lists constraints, files to create, per-page rules and the reply format, and tells the tool not to ask questions (free tokens are limited).
- **Facts are supplied by the author, not invented.** Every statement about the author came from the author's own answers; where the AI wrote something extra it was removed in review (D-12).
- **Confidential material is kept out of the context.** After one mistake (project figures covered by a work NDA were committed to a public repository and imported by Bolt) the history was rewritten, the repository recreated, and those details were removed from content, prompts and docs; only a general paragraph remains.
- **Token budget.** Bolt's daily free-token limit stopped the first attempt; the identical prompt was resent and completed (both attempts are recorded). Everything after the first generation (testing, fixing, review) was done with the second tool, outside Bolt, to avoid spending Bolt tokens.

## 3. AI exchanges
| # | Type | Tool / model | Date | What was asked | Output used | Problems | Changes made | Verification |
|---|---|---|---|---|---|---|---|---|
| E1 | Planning | Claude Sonnet 5.5 | 5 Dec 2026 | Full plan for the assignment against every requirement T1–T8 | task plan, decisions (3 language folders, mailto form, no login) | plan first assumed a wrong major (author studies Information Systems) | corrected in README, AGENTS.md, requirements | author review, `tests/check-ids.py` |
| E2 | Requirements | Claude Sonnet 5.5 | 5 Dec | Requirements, stories, Given/When/Then, backlog | `docs/01-requirements.md` (14 FR, 10 NFR, 10 US, 26 AC) | 7 NFRs were not covered by any story | added US-10, AC-22..26 | ID checker, checkpoint log |
| E3 | Design | Claude Sonnet 5.5 | 5 Dec | Sitemap, wireframes, Mermaid diagrams, decisions | `docs/03-design.md`, `docs/diagrams`, `docs/wireframes` | checkpoint-2 log contained a plan that never existed; wireframe text overlapped | log corrected; wireframe re-exported | rendered diagrams reviewed |
| E4 | Content and privacy | Claude Sonnet 5.5 | 5 Dec | Content inventory, privacy classification, 3-language content from the author's facts | `docs/02-content-privacy.md`, `content/*.json` | NDA-covered figures committed by mistake; later, unsupported claims found (D-12) | history rewritten; NDA details removed; claims removed | key-parity check, line-by-line fact check, TC-08 |
| E5 | Implementation | Bolt.new | 5 Dec | Generate the first site from the repository (`ai/prompt-01-initial.md`) | all of `src/`, `templates/`, `assets/`, `scripts/` | attempt 1 stopped at the free-token limit; output had defects D-01..D-11 | see defect log | commit fe29f07 keeps the first output unmodified |
| E6 | Testing | Claude Sonnet 5.5 | 5 Dec | Write an automated suite from the acceptance criteria and run it on the unmodified output | `tests/e2e.mjs` (26 tests) | first run: 11 of 24 passed; 3 test false positives, 1 timing flake, 1 weak test | tests corrected (see `docs/04-testing.md`) | baseline and final result files |
| E7 | Debugging | Claude Sonnet 5.5 | 5 Dec | Find root causes of the failures and fix them minimally | fixes for D-01..D-09 | one initial hypothesis was wrong (the axe contrast failures were a timing artefact, not a colour problem) | each fix re-tested; failing-first proofs for TC-17 and TC-25 | `tests/results/run3-after-all-fixes.json` |
| E8 | Review | Claude Sonnet 5.5 reviewing Bolt's code | 5 Dec | Review all source for security, privacy, accessibility, dead code, claims | findings F-1..F-12 below | one finding class unverifiable here (mail clients) | D-10, D-11, D-12 fixed; D-13 recorded | each finding reproduced or checked, section 5 |
| E9 | Refactoring | Claude Sonnet 5.5 | 5 Dec | Remove dead code, add npm scripts, document commands | `package.json`, `AGENTS.md`, `scripts/serve.mjs` | none | – | `npm test`, TC-24 |
| E10 | Review (requirements) | ChatGPT, GPT-6 (section 1) | 5 Dec | Act as a senior QA engineer and review `docs/01-requirements.md`: ambiguous or untestable requirements, missing requirements, uncovered risks (exact prompt: `ai/prompt-02-requirements-review.md`) | 32 findings QA-01..QA-32; complete answer in `ai/response-02-requirements-review.md` | partly wrong: it cited the wrong risk for two findings (R-04, R-03), implied that the responsive checks covered only 320 to 414 px (the wording of AC-14 says that; the test TC-09 already covered 8 widths), saw a conflict between local storage and "no cookies" that does not exist, and 16 of its 32 priority labels in the text differ from its own summary table | every finding checked, section 6 | section 6 (finding by finding) |
| E11 | Verification and implementation | Claude Sonnet 5.5 | 5 Dec | Check each of the 32 findings against the repository, the tests and the public site; implement the real ones test-first | AC-27..AC-30, TC-27, TC-28, `tests/deployed-smoke.js`, fixes D-14..D-18 | my first TC-27 expected a current-page mark on the privacy page (it is a footer page) and my first TC-28 injected a `<style>` that the CSP blocks | both tests corrected and re-run | failing-first runs, injected-defect runs, live smoke runs before and after the upload |
| E12 | Verification | Claude Sonnet 5.5 | 6 Dec | Re-check the public site after the privacy pages were uploaded again (EV-4) | result file `tests/results/smoke-live-run2.json` (run 2) | none | M-09, section 5 of `docs/02-content-privacy.md` and `docs/05-security-dependability.md` updated | 31 of 31 checksums compared, 25 pages and 31 assets requested, cookie list read |
| E13 | Instructions | Claude Sonnet 5.5 | 6 Dec | What exactly the Kazakh reader has to do (EV-5) | the instructions given to the reader | step 3 asked for "OK" in every row; the reader left correct rows empty | limitation stated in `docs/04-testing-manual.md` | the sheet was generated from `content/kk.json` and checked row by row |
| E14 | Analysis | Claude Sonnet 5.5 | 6 Dec | How many rows of the Kazakh sheet must be read (EV-6) | 222 rows, 14 names, 1,297 words | the time estimate (30 to 40 minutes) was not measured | – | counted by a script over the returned sheet |
| E15 | Planning | Claude Sonnet 5.5 | 6 Dec | Is only the report left? (EV-7) | list of the three remaining inputs (Kazakh corrections, user test, manual tests) | none | – | checked against the test plan and the assignment |
| E16 | Implementation | Claude Sonnet 5.5 | 6 Dec | Apply the Kazakh reader's 8 corrections (EV-8) | `content/kk.json`, log of M-06, upload archive | one correction contained a non-word; one introduced a second term for "page" | 6 applied, 2 applied in part, both queried with the reader | full suite run 5 (27 passed, 1 skipped), checksum manifest, archive compared with it |

E5 is EV-1 and EV-2, E10 is EV-3 and E12 to E16 are EV-4 to EV-8 in `03_AI_Evidence.pdf`, which holds the exact prompts and the complete responses of these exchanges. The other exchanges (E1 to E4, E6 to E9 and E11) took place earlier in the same chat; their exact wording is in the author's chat history and is not reproduced, so as not to present a reconstruction as a record. Their results are the documents, tests and commits named in the table.

## 4. Accepted, corrected and rejected AI suggestions
**Accepted (with evidence)**
1. *Bolt: progressive enhancement through a `js` class on `<html>`.* Content, navigation and links stay readable without JavaScript. Evidence: TC-17 passes on all 24 pages at 390 px.
2. *Bolt: build-time escaping, per-page `hreflang` alternates and `sitemap.xml`.* Evidence: code review of `src/build.mjs`; TC-03 and TC-23 pass on all pages.
3. *Bolt: language preference in `localStorage` wrapped in try/catch.* Evidence: TC-18 passes with a throwing `localStorage`; TC-02 covers the stored-versus-browser-language order.
4. *Bolt: light/dark theme and reduced-motion handling in CSS.* Evidence: TC-13 (axe, both schemes) 0 serious or critical violations, TC-14.
5. *Cross-check tool, QA-26: add a self-referencing `canonical` link.* The gap was real: no page had one, locally and on the public site (24 problems in `tests/results/smoke-live-before-redeploy.json`). Added (AC-28); TC-03 and the live smoke test check it.
6. *Cross-check tool, QA-02 and QA-23: say after the click that only a draft was prepared.* TC-06 and TC-07 failed on the old site (no such message, `review-before-fixes.json`) and pass now (AC-27, message in EN, RU and KK).
7. *Cross-check tool, QA-21 and QA-29: check navigation, footer and page structure on every page.* TC-27 passed at once, so it was shown able to fail by injecting three defects (`review-mutations.json`); kept as regression protection (AC-29).
8. *Cross-check tool, QA-11: the privacy statement must be checked against the deployed site.* Checked on the public site: the host sets one cookie (`__test`) that the local tests could not see. Privacy page, requirements and design note corrected in three languages; TC-19 failed before the fix (`review-cookie-before-fix.json`).

**Corrected before use**
1. *Bolt: relative asset and switcher links* (right idea for static hosting, wrong depth). One-token fixes in `src/build.mjs`; TC-01, TC-04, TC-16 changed from FAIL to PASS (`run1` versus `run3`).
2. *Claude: the first test suite.* Three false positives, an axe reading taken mid-animation and a test that could not fail were corrected; each correction was re-run.
3. *Claude: site content.* Sentences that went beyond the author's facts were reduced to what the author stated (D-12).
4. *Cross-check tool, QA-01: "remembered on the device" is too vague and may conflict with "no cookies".* The vagueness was right: FR-09 and AC-04 now name the storage, key, allowed values and what happens with an invalid value, and TC-02 has three more cases (it passed at once and fails when the validation is removed from `root.js`). The conflict was not: local storage is not a cookie and the privacy page already says what is stored.
5. *Cross-check tool, QA-08: "AC-14 tests only 320 to 414 px".* The wording of AC-14 is narrow, but TC-09 already ran 8 widths including 768 and 1024. I added 568, 640 and 844 (landscape phones; 200 % and 400 % zoom of a 1280 px screen) and AC-30. The new text-size test (TC-28) then found a real defect that the old tests had not (D-14).
6. *Cross-check tool, QA-05: measure with Lighthouse or PageSpeed Insights.* Not used (an online service means an outside request); the same metric (largest contentful paint) is read from the browser itself under a named throttling profile, now on all 24 pages instead of 4, and the method is written down (TC-21).

**Rejected**
1. *Bolt: `package-lock.json`.* Not used: it listed no packages (`"packages": {}`), carried the generic name "project", and the site has no dependencies. Removed in bfaaab0.
2. *Bolt: `.bolt/memory.md` project memory file.* Not committed: it is the tool's internal state and duplicates AGENTS.md; excluded with `.gitignore`.
3. *Cross-check tool, QA-16: requirement FR-15 "empty-state handling".* The text is a fixed file written once by the author, every section is checked as present (TC-19) and free of placeholders (TC-24); code for empty sections would never run. The one optional item, a project without a link, is already handled (`noLink` in `src/build.mjs`).
4. *Cross-check tool, QA-17: requirement NFR-14 "image optimisation".* No raster image is published (the only image file is an SVG favicon; the build has 26 HTML files, 1 CSS, 2 JS, 1 SVG, 1 XML and `.htaccess`), so a rule for images would have nothing to test. To be revisited if a photo is ever added.
5. *Cross-check tool, QA-32: "deadline leaves too little time" as a product risk.* It is a project risk, managed with the schedule and the five checkpoints; it is not a property of the website.

## 5. Review findings and how each was verified
Classification: **confirmed** = reproduced by a failing test or a command; **checked, unsupported** = suspected, investigated, found not to be a problem; **unverified** = could not be tested here.

| Finding | Class | How verified |
|---|---|---|
| CSS/JS paths wrong (D-01) | confirmed | TC-04, TC-16 failed; screenshots unstyled |
| Switcher hrefs wrong (D-02) | confirmed | TC-01 landed on `/en/ru/` |
| No English fallback at root (D-03) | confirmed | TC-02 stayed on `/` for `fr-FR` |
| No-JS form puts typed data into the URL (D-04) | confirmed | TC-17, request URL contained the query |
| Mail address literal in script (D-05) | confirmed | grep |
| 320 px overflow, long Russian word (D-06) | confirmed | TC-09: `scrollWidth` 343 > 320, element measured |
| 20 px tap targets (D-07) | confirmed | TC-11 listed each element and size |
| Dead menu button without JS (D-08) | confirmed | screenshot, then TC-17 failing without the rule |
| Invisible sections in print (D-09) | confirmed | TC-25, 3 of 3 pages |
| Dev server escapes into `site-x` (D-10) | confirmed | `curl --path-as-is /..%2fsite-x/secret.txt` returned the file; 403 after the fix |
| Dead code, empty lockfile (D-11) | confirmed | grep and file contents |
| Content beyond stated facts (D-12) | confirmed | sentence-by-sentence comparison with the author's answers |
| `innerHTML` use in `site.js` could allow XSS | checked, unsupported | the script only uses `textContent`, `hidden` and attributes |
| Unescaped values in templates | checked, unsupported | `{{x}}` is always escaped; `{{{x}}}` is used only for build-generated strings built with `escapeHtml` |
| mailto body loses line breaks or Cyrillic | checked, unsupported | TC-06 decodes the body for en, ru, kk and compares |
| Axe contrast failures are real colour problems | checked, unsupported | colours measured at 1.57 only mid-fade; 0 violations when animations finished |
| Long Cyrillic messages exceed mail-program URL limits (D-13) | unverified | needs real mail clients (M-03) |

## 6. The cross-check review, finding by finding (E10)
Prompt: `ai/prompt-02-requirements-review.md`. Complete answer, unchanged: `ai/response-02-requirements-review.md`. Verdicts: **accepted** = a change was made (evidence given); **already covered** = the project already did this, evidence given; **corrected** = right problem, wrong detail or wrong fix; **rejected** = not done, reason given. Every finding was checked against the requirements file, the source, the tests and, where it concerns hosting, the public site. The reviewer's own priority labels were not used: 16 of its 32 labels in the text (QA-13 to QA-26, QA-29, QA-31) differ from its summary table, so the order below is the finding number.

| Finding | Claim (short) | Verdict | Check and result |
|---|---|---|---|
| QA-01 | Language memory not specified; may clash with "no cookies" | corrected | FR-09 had only "remembered on the device"; reworded (local storage, key `lang`, values `en`/`ru`/`kk`, invalid ignored). No clash: local storage is not a cookie and the privacy page already lists it. TC-02 +3 cases |
| QA-02 | Form may make visitors think the message was sent | accepted | before the click the hint already said "nothing is sent"; after the click nothing was shown. TC-06/TC-07 failed, message added (AC-27). Long Cyrillic mail links stay D-13 (manual M-03) |
| QA-03 | URL structure and HTTP 404 on the host not defined | already covered, with additions | pages are files (`/en/projects.html`), not folders, so the reviewer's `/en/projects/` case does not exist. TC-15 checks the 404 status; public site: 25 URLs requested directly, 404 at four depths, `/en` redirects to `/en/` (`smoke-live-before-redeploy.json`). TC-15 widened to nested paths |
| QA-04 | "Understand in 10 seconds" is not measurable | accepted | user-test step 1 now has a pass rule (name, university and subject named within 10 s). One tester gives an observation, not a rate; the 4-of-5 rule it suggests cannot be met with one tester and is not claimed |
| QA-05 | Performance test environment undefined | accepted (Lighthouse not used) | method written into the test plan; TC-21 widened from 4 to 24 pages; worst page 21 KB, worst LCP 456 ms (lab figure) |
| QA-06 | Accessibility beyond axe not defined | accepted in part | TC-27 (headings, names, landmarks) passed; TC-28 (text size 200 %) found D-14. Keyboard use of the menu, form errors, focus: TC-10, TC-07, TC-12 already existed. A screen-reader test was not possible here and is a stated limitation |
| QA-07 | Identical keys do not prove good translations | already covered | TC-22 also rejects text identical to English; the author reads EN and RU; the Kazakh text goes to a Kazakh reader (M-06, review sheet) |
| QA-08 | Responsive coverage too narrow | corrected | TC-09 already had 8 widths including 768 and 1024; added 568, 640, 844; AC-30 |
| QA-09 | "Current" browsers, WebKit is an engine | accepted | the browser name and version are now saved with every result file; Firefox and Safari stay manual (M-05) and will be reported with their versions; the AC-25 smoke scope (navigation and language) is unchanged and stated |
| QA-10 | "Safe project link" undefined | accepted | publication checklist, `docs/02-content-privacy.md` section 5 |
| QA-11 | Privacy claims have no verification method | accepted | TC-16, TC-08 and the smoke test were already there, but TC-16 ran only on the local copy. Checking the public site found a cookie that the host sets (`__test`) while the privacy page said "no cookies": page and requirements corrected in EN, RU and KK, TC-19 now requires the disclosure (D-18). No third-party reference on the public pages |
| QA-12 | Meaning of "fails gracefully" for 404 | already covered, one part rejected | status, trilingual text, links home: TC-15, public site. Keeping the visitor's language is not possible: the host cannot know it (design decision in `docs/03-design.md`) |
| QA-13 | No deployment acceptance criteria (NFR-11) | accepted without a new ID | AC-22, B-10 and `tests/deployed-smoke.js`: every sitemap URL, asset and link requested directly, plus a checksum comparison of every file with the tested build |
| QA-14 | No audit against accidental publication (NFR-12) | accepted | checklist in `docs/02-content-privacy.md` section 5 (text, images, files, links, repository, history). It found the author's student ID inside a test file, now removed (D-17) |
| QA-15 | Behaviour without JavaScript not defined (NFR-13) | already covered | TC-17 at 390 px: content and links readable, form hidden with an explanation, menu button hidden; the root page has three plain links |
| QA-16 | Empty-state handling (FR-15) | rejected | see section 4 |
| QA-17 | Image rules (NFR-14) | rejected | see section 4 |
| QA-18 | External link integrity (FR-16) | already covered | TC-05 (rel, allow-list of four URLs); links open with a hidden "external" note for screen readers; the click-through in a private window is M-04 |
| QA-19 | Content accuracy process (NFR-15) | already covered | sentence-by-sentence fact check against the author's own statements (D-12); the author approves the text |
| QA-20 | Storage unavailable (FR-17) | already covered | TC-18 (throwing storage); TC-02 now also covers invalid stored values |
| QA-21 | Navigation consistency (FR-18) | accepted | TC-27, AC-29; passed at once and was shown able to fail |
| QA-22 | Release and rollback (NFR-16) | accepted | procedure in `docs/05-security-dependability.md`; the tagged release is the known-good version |
| QA-23 | Mail program incompatibility | accepted | risk R-07 added; AC-27; M-03 on a phone. The reviewer cites R-04 for this, but R-04 is the generated-code risk |
| QA-24 | Hosting limitations | accepted | R-02 and R-06 existed. The check of the public site added a limitation that was not known: the host's mandatory robot check needs JavaScript and cookies on the first visit (D-18, `docs/04-testing-manual.md`, `docs/05-security-dependability.md`) |
| QA-25 | Wrong language routing | already covered | TC-01 (24 pages x 2 switches), TC-02, TC-18. The reviewer cites R-03 (translation quality) for this |
| QA-26 | Missing canonical link | accepted | confirmed missing on all 24 pages, locally and on the public site; fixed (AC-28, D-15) |
| QA-27 | Third-party dependencies | already covered | TC-16; live smoke test: zero third-party references on 25 public pages (a host that injected a script would show up) |
| QA-28 | AI translation and content errors | already covered | D-12, TC-22, M-06 |
| QA-29 | Mobile menu not accessible | already covered | TC-10 (tap, Escape, aria-expanded), TC-11 (44 px), TC-12, and now TC-27 (names). No screen-reader test (limitation) |
| QA-30 | Late changes cause regressions | accepted | risk R-08 added; `npm test` runs everything before each upload (this review's changes were run that way) |
| QA-31 | Repository exposes private data | already covered, and it happened once | the NDA incident before first publication (history rewritten); TC-24; scans of all files and history are clean except the old student-ID line, see D-17 |
| QA-32 | Deadline risk | rejected | see section 4 |

Totals for this exchange: 15 accepted (QA-05, QA-06 and QA-13 each with a qualification), 2 corrected, 12 already covered (QA-03 with additions, QA-12 with one part rejected, QA-31 with an older finding) and 3 rejected. Defects that came out of it: D-14 (found by a test that the review motivated), D-15, D-16, D-17 and D-18 (found by checking the public site, which QA-11 asked for).
