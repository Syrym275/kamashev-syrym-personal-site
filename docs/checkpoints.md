# Checkpoint log (self-review gates)

The slides list five "teacher supervision checkpoints". On 5 December 2026 (09:53) the teacher answered a student's question about them with "no, just submit through email", so no intermediate approval was requested or given. Each checkpoint below is therefore a **self-review gate**: I review the work against the checkpoint's scope, record what I found and what I changed. No entry claims teacher approval.

| # | Scope (from the slides) | Date | Status |
|---|---|---|---|
| 1 | Requirements: scope, public/private content, stories, criteria, backlog | 5 Dec 2026 | Done (entry below) |
| 2 | Design: sitemap, wireframes, UML, architecture, multilingual plan | 5 Dec 2026 | Done (entry below) |
| 3 | Prototype: first deployed or local version, repository structure, risks | | Pending |
| 4 | Quality: traceability, executed tests, defects, agentic review, corrections | | Pending |
| 5 | Launch: public URL, final evidence, reflection, demonstration | | Pending |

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
