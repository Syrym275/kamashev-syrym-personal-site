# AGENTS.md: instructions for AI coding agents

## Scope
A personal website for one KBTU Information Systems student (School of IT and Engineering, 3rd year), in **English (`en`), Russian (`ru`) and Kazakh (`kk`)**.
Static output only: HTML, CSS and vanilla JavaScript. The host (InfinityFree free plan) cannot run Node.js.
No login, no database, no server code, no third-party scripts, fonts, trackers or cookies.

## Source of truth
- Requirements and acceptance criteria: `docs/01-requirements.md` (IDs FR-xx, NFR-xx, US-xx, AC-xx).
- Design and decisions: `docs/03-design.md`, diagrams in `docs/diagrams/*.mmd`.
- Content: one JSON file per language in `content/` with identical keys. Never hard-code visible text in templates or scripts.
- Do not invent facts about the author. If a value is missing, leave the key out and report it; never use placeholder text such as "Lorem ipsum".

## Conventions
- Semantic HTML5 landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, correct `lang` on `<html>`, UTF-8.
- CSS in `assets/css/site.css`, using custom properties. System font stack only. Mobile-first, works from 320 px.
- JavaScript in `assets/js/site.js`, progressive enhancement only: the site must remain readable without JS.
- Every image has meaningful `alt` text or `alt=""` if decorative. External links use `rel="noopener noreferrer"`.
- Respect `prefers-reduced-motion`. Contrast at least 4.5:1. Visible keyboard focus.
- Page structure is identical in all three languages. A language switcher link appears on every page and leads to the same page in the other language.

## Commands (filled in once the site is generated)
- Build: see `package.json` scripts after the first generation.
- Tests: `npm test` runs the automated checks listed in `docs/01-requirements.md` (traceability table).

## Definition of done for any change
1. All three languages updated together and the key-parity check passes.
2. No new dependency without a recorded reason and license in `docs/03-design.md`.
3. No secrets, personal identifiers, phone, address, grades or documents anywhere in the repository.
4. Related acceptance criteria still pass.
