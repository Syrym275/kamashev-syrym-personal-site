# Checkpoint log (self-review gates)

The slides list five "teacher supervision checkpoints". On 5 December 2026 (09:53) the teacher answered a student's question about them with "no, just submit through email", so no intermediate approval was requested or given. Each checkpoint below is therefore a **self-review gate**: I review the work against the checkpoint's scope, record what I found and what I changed. No entry claims teacher approval.

| # | Scope (from the slides) | Date | Status |
|---|---|---|---|
| 1 | Requirements: scope, public/private content, stories, criteria, backlog | 5 Dec 2026 | Done (entry below) |
| 2 | Design: sitemap, wireframes, UML, architecture, multilingual plan | 5 Dec 2026 | Done (entry below) |
| 3 | Prototype: first deployed or local version, repository structure, risks | 5 Dec 2026 | Done (entry below) |
| 4 | Quality: traceability, executed tests, defects, agentic review, corrections | 5 Dec 2026 | Done (entries below) |
| 5 | Launch: public URL, final evidence, reflection, demonstration | 6 Dec 2026 | Done (entry below) |

## Checkpoint 1: requirements (iteration 1)
**Review method:** a script (`tests/check-ids.py`) checks that identifiers are unique and sequential, that every functional and non-functional requirement is covered by a user story and by the backlog, and that every story has an acceptance criterion.

**Findings on the first draft (commit "T1 draft"):**
- 7 non-functional requirements (NFR-02, 05, 06, 07, 08, 09, 10) had no user story, and so no acceptance criterion.
- The backlog used ranges such as "FR-01 to FR-05", which hide coverage and cannot be checked.

**Changes made after the checkpoint (commit "T1 revision"):**
- Added user story US-10 (author and maintainer: content in one place, cross-browser, works without JavaScript) and extended US-02, US-06, US-08 and US-09 to cover the missing NFRs.
- Added acceptance criteria AC-22 (HTTPS, CSP meta, no secrets), AC-23 (key parity across languages), AC-24 (no-JS readability), AC-25 (cross-browser smoke test) and AC-26 (page weight and load time). The set grew from 21 to 26 criteria.
- Replaced ranges in the backlog by explicit identifiers. Result: the checker reports no problems.

## Checkpoint 2: design (iteration 1)
**Review method:** I rendered all diagrams and wireframes and looked at them, then compared the design document line by line with the requirement list (every FR and NFR must have a place in the design).

**Findings on the first version of the design (found in this review; the T3 commit already contains the corrected files):**
- In the desktop home wireframe the brand text overlapped the first navigation link.
- The design document did not mention the animations required by FR-14 and AC-18 (reduced motion).
- The design document did not mention the Content-Security-Policy `<meta>` and the per-page head contents required by NFR-05, AC-21 and AC-22.

**Changes made after the checkpoint:**
- Shortened the brand label in `desktop-home.svg` and re-exported the PNG.
- Added the reduced-motion animation rule to the Assets section and the full `<head>` contents (CSP, title, description, `hreflang`) to the Page structure section of `docs/03-design.md`.

## Changes to the requirements context after checkpoint 2
- The author's major was corrected from "Software Engineering" to Information Systems (README, AGENTS.md, AC-02).
- A work project covered by a non-disclosure agreement had its figures committed by mistake. The history was rewritten and the repository recreated; the content now holds only a general paragraph and omits results. Classification updated in `docs/02-content-privacy.md`.
- The author decided on no login for this release (backlog B-11 stays "Won't this release").

## Checkpoint 3: prototype (iteration 1)
**Review method:** the first Bolt.new output was committed unmodified (fe29f07), built from the current content, opened in a browser at desktop and phone width, and run through a new automated suite (`tests/e2e.mjs`) before any change.

**Findings:** 11 of 24 tests passed. The pages were unstyled because CSS and JS returned 404 on all language pages; the language switcher led to non-existent URLs; the root page did not fall back to English; without JavaScript the form would send typed data in the URL. Details: `docs/04-testing.md`, defects D-01..D-04.

**Changes made after the checkpoint:** the root causes were fixed (991178b, 260fd55) and the suite re-run.

## Checkpoint 4: quality (iteration 2)
**Review method:** after the fixes, a second pass: 320 px, dark mode, print and no-JS screenshots; a code review of all source files; a sentence-by-sentence check of the content against the author's facts; traceability from every acceptance criterion to a test.

**Findings:** overflow of a long Russian word at 320 px, 20 px tap targets, a dead menu button without JS, invisible sections in print, a dev-server path-traversal bug, dead code, and content sentences the author had not stated (D-06..D-12). One class of problem stays unverified (D-13, mail-program URL length).

**Changes made after the checkpoint:** all confirmed findings fixed, each with a test shown failing first where a test applies; final local result 25 passed, 1 skipped (TC-26 runs only against the public URL).

## Checkpoint 4 (continued): cross-check of the requirements by a second AI tool (iteration 2)
**Review method:** the requirements file was given to an AI chat tool other than Claude with a request for a senior QA review. Each of its 32 findings was checked against the requirements, the code, the tests and the public site (`docs/06-ai-use-and-review.md`, section 6).

**Findings that held up:** no canonical link, no message after the form click, a page that scrolled sideways at 200 % text size in Kazakh, the author's student ID inside a test file, and (from checking the public site, as the review asked) a cookie that the free host sets although the privacy page said there were none (D-14..D-18). Most other findings were already covered by existing tests; three were rejected with reasons.

**Changes made after the checkpoint:** acceptance criteria AC-27..AC-30 (30 in total), risks R-07 and R-08, backlog item B-12, FR-09 and AC-04 made precise; tests TC-27 and TC-28 added and seven tests made stricter (28 in total); fixes in 3cda4ce, f21dc43 and 1ae5b83 (privacy page in three languages); the changes were uploaded and re-checked on the public site (M-09, run 2: 31 of 31 files identical to the tested build).

**Kazakh review (6 Dec):** a Kazakh-speaking reader checked all 222 text rows; 8 rows had corrections, 6 were applied and 2 in part (`docs/04-testing-manual.md`, log of M-06); the whole suite was run again (27 of 28 passed, 1 skipped).


## Checkpoint 5: launch (iteration 2)
**Review method (self-review, no teacher approval is claimed):** the public site was checked from a browser after every upload with `tests/deployed-smoke.js` and a checksum comparison with the tested build (M-09); manual tests M-01 to M-05 were done on the author's phone and laptop; one user test was done with relatives of the author (M-07); the Kazakh text was read by a Kazakh speaker (M-06); the report and the evidence file were read by the author.

**Findings:** the host kept old files after an upload twice (found only because of the checksum comparison); the privacy pages did not name the host's cookie (D-18, fixed earlier the same day); the user test found nothing wrong in how the site works, and both participants said the design is too plain (backlog item B-13, not started). Open limits: the host robot check, no two-factor authentication on the hosting account, browsers of the manual check not named, no screen-reader test.

**Changes made after the checkpoint:** the corrected Kazakh pages and `404.html` were uploaded; the final check on the public URL (run 3) passed with 31 of 31 files identical; release tag `v1.0.0`.
