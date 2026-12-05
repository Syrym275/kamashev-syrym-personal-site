# AI use, context engineering and code review (T7)

Author: Syrym Kamashev. All commits are authored by the author's GitHub account; AI-written parts are identified below and in the AI evidence file.

## 1. Tools and models
| Tool | Model | Used for |
|---|---|---|
| Claude (claude.ai, agent session with file, shell and browser-test tools) | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | planning, requirements, design, content and translation drafts, tests, debugging, review, documents |
| Bolt.new (Free plan, free tokens only) | model not shown by the Bolt interface | first generated version of the site (one prompt, `ai/prompt-01-initial.md`) |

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

The full prompts and complete responses of these exchanges are in `03_AI_Evidence.pdf`.

## 4. Accepted, corrected and rejected AI suggestions
**Accepted as generated (with evidence)**
1. *Bolt: progressive enhancement through a `js` class on `<html>`.* Content, navigation and links stay readable without JavaScript. Evidence: TC-17 passes on all 24 pages at 390 px.
2. *Bolt: build-time escaping, per-page `hreflang` alternates and `sitemap.xml`.* Evidence: code review of `src/build.mjs`; TC-03 and TC-23 pass on all pages.
3. *Bolt: language preference in `localStorage` wrapped in try/catch.* Evidence: TC-18 passes with a throwing `localStorage`; TC-02 covers the stored-versus-browser-language order.
4. *Bolt: light/dark theme and reduced-motion handling in CSS.* Evidence: TC-13 (axe, both schemes) 0 serious or critical violations, TC-14.

**Corrected before use**
1. *Bolt: relative asset and switcher links* (right idea for static hosting, wrong depth). One-token fixes in `src/build.mjs`; TC-01, TC-04, TC-16 changed from FAIL to PASS (`run1` versus `run3`).
2. *Claude: the first test suite.* Three false positives, an axe reading taken mid-animation and a test that could not fail were corrected; each correction was re-run.
3. *Claude: site content.* Sentences that went beyond the author's facts were reduced to what the author stated (D-12).

**Rejected**
1. *Bolt: `package-lock.json`.* Not used: it listed no packages (`"packages": {}`), carried the generic name "project", and the site has no dependencies. Removed in bfaaab0.
2. *Bolt: `.bolt/memory.md` project memory file.* Not committed: it is the tool's internal state and duplicates AGENTS.md; excluded with `.gitignore`.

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
