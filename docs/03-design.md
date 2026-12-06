# T3. Software design and UML

## 1. Sitemap
Editable source: `docs/diagrams/sitemap.mmd` (Mermaid, rendered as `sitemap.png`).

- `/index.html` (root): language chooser with automatic redirect to the visitor's language.
- `/en/`, `/ru/`, `/kk/`: eight pages each, identical structure: `index.html` (home), `education.html`, `subjects.html`, `activities.html`, `projects.html`, `plans.html`, `contact.html`, `privacy.html`.
- `/404.html`: one trilingual error page (the host cannot know the visitor's language), linked from `.htaccess` with `ErrorDocument 404`.
- `/assets/`: `css/site.css`, `js/site.js`, `img/`.

Navigation (every page): Home, Education, Subjects, Activities, Projects, Plans, Contact; footer: Privacy, GitHub profile. Every page is at most two clicks from home (FR-11, NFR-02).

## 2. Low-fidelity wireframes
`docs/wireframes/`: `desktop-home`, `desktop-contact`, `mobile-home`, `mobile-menu` (SVG sources and PNG exports). Desktop uses a header with navigation and a language selector, a hero, quick-link cards and a footer. Mobile shows the language row at all times, a menu button, single-column cards and 44 px tap targets.

## 3. UML diagrams (editable Mermaid sources)
- Sequence diagram: `docs/diagrams/sequence-language-switch.mmd`: how a visitor arrives, how the language is chosen and remembered, and how a switch reaches the same page in another language.
- Component diagram: `docs/diagrams/components.mmd`: content files, templates and generator, quality checks, deployable output and hosting.

## 4. Architecture
The site is **static**: the free host runs no Node.js, so everything the visitor receives is pre-built HTML, CSS and JavaScript.

1. **Content** lives in `content/en.json`, `content/ru.json`, `content/kk.json`, with identical keys.
2. **Templates** (`templates/`) describe the page structure once: header, navigation, footer, and one template per page type.
3. **Generator** (`src/build.mjs`, plain Node, run on the author's computer) combines templates and content into `site/{en,ru,kk}/*.html`, `site/index.html` and `site/404.html`. It writes the correct `lang`, title, description and `hreflang` links for each page.
4. **Assets**: one hand-written stylesheet and one small script. The script only enhances: it opens the mobile menu, validates the contact form using messages stored in `data-*` attributes (so the messages come from the content files), and remembers the language. Reveal and hover animations are done in CSS and switched off inside `@media (prefers-reduced-motion: reduce)` (FR-14, AC-18).
5. **Deployment**: the contents of `site/` are uploaded to InfinityFree `htdocs`.

**Page structure:** `header` (skip link, brand, nav, language selector), `main` (one `h1` and sections), `footer`. Semantic landmarks, one `h1` per page. The `<head>` of every page declares UTF-8, the viewport, a Content-Security-Policy `<meta>` that allows only the site's own origin (NFR-05, AC-21, AC-22), the language-specific title and description, and the `hreflang` alternates.

**Navigation:** one shared nav; the current page is marked with `aria-current="page"`; on phones the nav collapses behind a button and stays a visible list without JavaScript.

**Language-switching mechanism:** three real language folders. The switcher is three plain links to the same file name in the other language (`/en/education.html` to `/ru/education.html`), so it works without JavaScript and the visitor never leaves the page they were on. JavaScript only stores the choice (`localStorage` key `lang`) so that the root page can send returning visitors to their language. First-time visitors go to the browser language if it is `kk`, `ru` or `en`, otherwise to English.

**Storage approach:** no database, no cookies set by the site (the free host adds one robot-check cookie, `__test`, which the privacy page names). The only client storage is one `localStorage` value (`lang`) holding `en`, `ru` or `kk`; it is declared on the privacy page. The contact form stores nothing and sends nothing: on a valid submit it builds a `mailto:` link, so the visitor's own mail program sends the message.

## 5. Design decisions and trade-offs

| ID | Decision | Alternatives considered | Why, and what it costs |
|---|---|---|---|
| D-01 | Three pre-built language folders generated from JSON content | (a) one page set with all text swapped by JavaScript; (b) a single-page app | Each page gets a correct `lang`, title, description and `hreflang` without JavaScript, links can be shared per language, and the content stays readable if scripts fail (AC-03, AC-05, AC-24). Cost: 24 generated pages instead of 8 and a small generator to maintain. |
| D-02 | Hand-written CSS with custom properties and a system font stack | Tailwind, Bootstrap or Bulma (allowed by the brief); web fonts | No dependency, no build step for CSS, nothing to license, no third-party font request (AC-21), and system fonts cover the Cyrillic and Kazakh letters. Cost: more own CSS, and the look depends on the visitor's system fonts. |
| D-03 | Contact through a client-side form that opens a `mailto:` draft | PHP `mail()` on the host; a third-party form service | No server code to secure, no stored data, no extra account or third-party request (NFR-04, NFR-05). Cost: it needs a mail program on the visitor's device, and the author does not receive a copy if the visitor cancels. |
| D-04 | No authentication and no private area | Login with a protected photo gallery | No private content is published, so a login would be cosmetic and earn no credit; it also removes account-security risk. Cost: none for the required content. It can be reconsidered in a later iteration (backlog B-11). |
| D-05 | Generator committed with its output (`site/` is in the repository) | Build only on the host | The host cannot run Node, and the exact uploaded files are archived and tagged for the release. Cost: generated files appear in Git history. |

## 6. Reused components and licences

| Component | Use | Licence |
|---|---|---|
| Node.js | local generator and tests | MIT-style (OpenJS Foundation) |
| Playwright (`@playwright/test`) | automated browser tests | Apache-2.0 |
| axe-core | automated accessibility scan | MPL-2.0 |
| Mermaid CLI | renders diagrams from `.mmd` | MIT |
| Icons | inline SVG drawn for this site | original work of the author, same licence as the code |
| Fonts | system font stack, nothing downloaded | not applicable |
| Code written by the AI tools | Bolt.new output and Claude suggestions, reviewed and edited by the author | released by the author under MIT; the platform terms of Bolt.new apply to its output and were not audited line by line |

No other third-party code, image or font is used. Any photograph is added only with the owner's permission and listed in `docs/02-content-privacy.md`.
