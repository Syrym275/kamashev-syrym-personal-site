# T1. Requirements baseline and Agile plan

Project: personal website of Syrym Kamashev, KBTU Information Systems student (School of IT and Engineering, 3rd year bachelor's). Languages: English (EN), Russian (RU), Kazakh (KK).

## 1. Audience, goals, scope, constraints, risks, exclusions

**Target audience**
1. Course teacher and teaching assistants, who grade the engineering evidence and the website.
2. Recruiters and internship supervisors who want a quick, trustworthy view of education, subjects and projects.
3. Classmates, friends and family, who read in Kazakh or Russian.

**User goals:** (a) understand who the author is within 10 seconds; (b) read in the preferred language without getting lost; (c) check education, subjects and projects; (d) get in touch without the author exposing private data.

**In scope:** home, education, completed subjects, activities (interests, achievements, extracurriculars), projects, future plans, contact, privacy statement, 404 page; three languages; desktop and mobile.

**Constraints:** free tools only (Bolt.new free tokens, InfinityFree free hosting and a free `freedev.app` subdomain); static files only (the free host does not run Node.js); individual work; deadline 6 December 2026 23:59:59; truthful content; no purchase of any host or domain.

**Risks**

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | Bolt free tokens run out | Medium | High | Few large prompts, surgical fix prompts; fall back to another platform and record it |
| R-02 | InfinityFree activation or HTTPS delayed | Medium | High | Create the account first; test the public URL early |
| R-03 | Kazakh or Russian text is wrong or misleading | Medium | High | Author reviews every string; key-parity check; second reader |
| R-04 | Generated code contains placeholders, fake claims or unneeded packages | High | Medium | Inspect every file; test for placeholder strings; dependency review |
| R-05 | Oversharing personal data | Low | High | Public/private/omitted table in `02-content-privacy.md`; review before publishing |
| R-06 | Free host differs from local behaviour (paths, redirects, caching) | Medium | Medium | Use relative links; run the whole test set again on the deployed URL |
| R-07 | The visitor has no mail program set up, so the contact form seems to do nothing | Medium | High | Say before and after the click that only a draft is prepared; show the other contact links beside the form; test on a phone (M-03) |
| R-08 | A late change breaks something that worked | High | High | Run the whole automated suite after every change and before every upload; keep tagged releases; re-check the public site after each upload |

**Exclusions:** login or any authentication (optional in the brief, and a cosmetic login earns no credit; decision D-04); a server-side contact script; private photos or restricted content (none are published); analytics and cookies; a custom purchased domain.

## 2. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The home page shows the author's name, a short truthful introduction and a visible language selector. | Must |
| FR-02 | An education page presents KBTU, the major and the previous high school. | Must |
| FR-03 | A subjects page lists completed subjects with accurate one-line descriptions and no grades. | Must |
| FR-04 | An activities page presents interests, achievements and extracurricular activities. | Must |
| FR-05 | A projects page presents projects or evidence of skills, linking only to items that are safe to publish. | Must |
| FR-06 | A plans page presents future study and career plans. | Should |
| FR-07 | A contact page offers a contact method that does not expose unnecessary personal data (profile link and a mail-draft form). | Must |
| FR-08 | A privacy page states what is published, that the site sets no cookies of its own and uses no trackers, names any cookie that the free host adds, and how contact data is handled. | Must |
| FR-09 | Every page offers EN, RU and KK links that lead to the same page in the chosen language; the choice is remembered on the device in the browser's local storage (key `lang`, value `en`, `ru` or `kk` only, no expiry); a missing, unreadable or invalid stored value is ignored. | Must |
| FR-10 | The contact form validates required fields and the email format on the client and shows messages in the page language; nothing is sent to or stored on a server. | Must |
| FR-11 | All pages share one navigation and footer, mark the current page and provide a skip link. | Must |
| FR-12 | Every page has a language-specific title, description, `lang` attribute and `hreflang` alternates. | Must |
| FR-13 | Unknown URLs show a helpful 404 page in all three languages. | Should |
| FR-14 | Subtle reveal and hover animations improve the experience and are disabled for users who prefer reduced motion. | Could |

## 3. Non-functional requirements

| ID | Category | Requirement (measurable) |
|---|---|---|
| NFR-01 | Responsiveness | No horizontal scrolling and no overlapping content from 320 px to 1920 px wide. |
| NFR-02 | Usability | Any page is at most 2 clicks from home; switching language takes 1 click; terminology is the same across pages. |
| NFR-03 | Accessibility | Target WCAG 2.2 AA: landmarks, alt text, keyboard operation, visible focus, contrast of at least 4.5:1; the automated axe-core scan reports 0 serious or critical violations. |
| NFR-04 | Privacy | No phone number, home address, student ID, grades, documents or private photos are published; the site itself sets no cookies and uses no trackers or third-party requests (the free host adds one robot-check cookie, which the privacy page names). |
| NFR-05 | Security | HTTPS only on the public URL; no secrets in the repository; no server-side code; external links use `rel="noopener noreferrer"`; a restrictive Content-Security-Policy `<meta>` is set. |
| NFR-06 | Performance | Each page is at most 500 KB transferred (without photographs); the largest content shows within 2.5 s on an emulated mid-range mobile connection. |
| NFR-07 | Maintainability | Visible text lives only in `content/*.json`; one template per page type; README and AGENTS.md describe commands and conventions; a key-parity check keeps the three languages in sync. |
| NFR-08 | Compatibility | Works in current Chromium, Firefox and WebKit engines and in mobile Chrome and Safari. |
| NFR-09 | Internationalization | UTF-8 everywhere; Kazakh letters (ә ғ қ ң ө ұ ү һ і) render correctly; no untranslated or missing text in any language. |
| NFR-10 | Dependability | Content is readable without JavaScript; a missing page fails gracefully; the full source is backed up in a Git repository. |

## 4. User stories and acceptance criteria

| Story | As a ... I want ... so that ... |
|---|---|
| US-01 | visitor, to see who the author is immediately, so that I know I am on the right site (FR-01) |
| US-02 | Kazakh- or Russian-speaking visitor, to switch language on any page and stay on the same page, so that I never get lost (FR-09, FR-12, NFR-02) |
| US-03 | recruiter, to read education and subjects, so that I can judge the author's background (FR-02, FR-03, FR-04, FR-06) |
| US-04 | visitor, to browse projects with safe links, so that I can see evidence of skills (FR-05) |
| US-05 | visitor, to contact the author through a form that explains problems clearly, so that I can reach out without exposing data (FR-07, FR-10) |
| US-06 | mobile visitor, to use the site comfortably on a phone, so that I can read it anywhere (NFR-01, NFR-06, FR-11) |
| US-07 | keyboard or screen-reader user, to navigate with assistive technology, so that the site is usable for me (NFR-03, FR-14) |
| US-08 | visitor who follows a wrong link, to see a clear 404 page, so that I can get back (FR-13, NFR-10) |
| US-09 | privacy-conscious visitor, to read what the site publishes and collects and to be served over HTTPS, so that I can trust it (FR-08, NFR-04, NFR-05) |
| US-10 | author and maintainer, to keep all text in one place per language and to have the site work across browsers and without JavaScript, so that I can update and trust it (NFR-07, NFR-08, NFR-09, NFR-10) |

| AC | Story | Given / When / Then |
|---|---|---|
| AC-01 | US-01 | **Given** I open `/en/` on a 1280×720 or 390×844 screen **When** the page loads **Then** the author's name, a one-sentence introduction, the main navigation and the language selector are visible without scrolling. |
| AC-02 | US-01 | **Given** the home page **When** I read the introduction **Then** it states that the author studies Information Systems at KBTU and contains no unverifiable claims. |
| AC-03 | US-02 | **Given** I am on any page in language X **When** I choose language Y **Then** I arrive at the same page in Y and the `<html lang>` attribute equals Y. |
| AC-04 | US-02 | **Given** I previously chose a language **When** I open the site root **Then** I am taken to that language; if none was chosen, or the stored value is invalid or cannot be read, to the browser language when supported, otherwise to English. |
| AC-05 | US-02 | **Given** any page **When** I inspect its head **Then** it has a title and description in its language, `hreflang` links to the other two languages and UTF-8 declared. |
| AC-06 | US-03 | **Given** the education page **When** I read it **Then** it names KBTU, the major and the previous high school. |
| AC-07 | US-03 | **Given** the subjects page **When** I read it **Then** every subject has a description and no grades are shown. |
| AC-08 | US-03 | **Given** the activities and plans pages **When** I read them **Then** interests, achievements, extracurriculars and plans are present in all three languages. |
| AC-09 | US-04 | **Given** the projects page **When** I follow a project link **Then** it opens a public page, with `rel="noopener noreferrer"` on external links. |
| AC-10 | US-04 | **Given** any internal link **When** I follow it **Then** it opens an existing page with no missing assets (images, CSS, JS). |
| AC-11 | US-05 | **Given** I fill the form with a valid name, email and message **When** I submit **Then** my mail program opens a prefilled draft and no request is sent to any server. |
| AC-12 | US-05 | **Given** a required field is empty or the email is invalid **When** I submit **Then** an error appears next to the field in the page language, focus moves to the first invalid field and the error is announced to screen readers. |
| AC-13 | US-05 | **Given** the contact page **When** I read it **Then** it shows no phone number and no home address. |
| AC-14 | US-06 | **Given** a viewport between 320 and 414 px wide **When** I use any page **Then** there is no horizontal scrolling and the menu opens and closes with a tap. |
| AC-15 | US-06 | **Given** a phone **When** I tap links, buttons and form fields **Then** each tap target is at least 44×44 px. |
| AC-16 | US-07 | **Given** any page **When** I press Tab first **Then** a "skip to content" link appears, every interactive element is reachable by keyboard and has a visible focus outline. |
| AC-17 | US-07 | **Given** any page **When** I scan it with axe-core **Then** it reports 0 serious or critical violations, every non-decorative image has alt text and text contrast is at least 4.5:1. |
| AC-18 | US-07 | **Given** my system asks for reduced motion **When** I open any page **Then** animations and transitions are disabled. |
| AC-19 | US-08 | **Given** an unknown URL **When** the host shows the 404 page **Then** it explains the problem and links to the home page in each language. |
| AC-20 | US-09 | **Given** the privacy page **When** I read it **Then** it lists what is published, states that the site sets no cookies of its own and uses no trackers, names the cookie that the free host sets (`__test`) and explains how contact data is handled. |
| AC-21 | US-09 | **Given** any page **When** it loads **Then** all requests go to the site's own origin (no third-party requests). |
| AC-22 | US-09 | **Given** the public URL **When** I open it **Then** it is served over HTTPS with a valid certificate, every page carries a Content-Security-Policy `<meta>` and no secret appears in the repository. |
| AC-23 | US-10 | **Given** the three content files **When** the key-parity check runs **Then** all have identical keys and no value is empty, a placeholder or untranslated. |
| AC-24 | US-10 | **Given** JavaScript is disabled **When** I open any page **Then** all text content and the navigation links are present and readable. |
| AC-25 | US-10 | **Given** Chromium, Firefox and WebKit **When** I run the navigation and language-switching smoke test **Then** it passes in all three. |
| AC-26 | US-06 | **Given** a page load on an emulated mid-range mobile connection **When** I measure it **Then** the page transfers at most 500 KB and the largest content appears within 2.5 s. |
| AC-27 | US-05 | **Given** I submit the form with valid values **When** the mail-draft link is opened **Then** a visible message in the page language, announced to screen readers, says that nothing is sent until I send the draft myself and that the other contact links can be used if no draft opened. |
| AC-28 | US-02 | **Given** any language page **When** I inspect its head **Then** it has exactly one `canonical` link that points to its own public URL. |
| AC-29 | US-07 | **Given** any language page **When** I check its structure **Then** it has one `h1` and one `main`, no skipped heading level, an accessible name on every link, button and field, the same seven main-navigation items and the same footer links as every other page of that language, and exactly one main-navigation item marked as the current page (none on the privacy page, which is linked from the footer). |
| AC-30 | US-06 | **Given** the browser text size is set to 200 % (or a 1280 px screen is zoomed to 200 % or 400 %, which is 640 or 320 px) **When** I open any page **Then** the text is larger and nothing scrolls sideways or is cut off. |

## 5. Prioritized backlog and iterations

| Item | Covers | Priority | Iteration |
|---|---|---|---|
| B-01 Template, shared navigation, footer, skip link, language-folder structure | FR-09, FR-11, FR-12, NFR-02 | Must | 1 |
| B-02 Content files for 3 languages and key-parity check | FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, NFR-07, NFR-09 | Must | 1 |
| B-03 Home, education, subjects, activities, projects pages | FR-01, FR-02, FR-03, FR-04, FR-05, NFR-04 | Must | 1 |
| B-04 Contact page, form validation in 3 languages | FR-07, FR-10 | Must | 1 |
| B-05 Privacy page, responsive layout | FR-08, NFR-01, NFR-06 | Must | 1 |
| B-06 Plans page, 404 page | FR-06, FR-13, NFR-10 | Should | 2 |
| B-07 Accessibility fixes from axe and manual review | NFR-03 | Must | 2 |
| B-08 Tests, traceability, user test, security review, cross-browser run | AC-01 to AC-30; NFR-08, NFR-10 | Must | 2 |
| B-09 Reveal animations with reduced-motion support | FR-14 | Could | 2 |
| B-10 Deployment to InfinityFree, deployed-site checks, release tag | NFR-05, NFR-06, AC-21, AC-22 | Must | 2 |
| B-11 Authentication (optional) | none | Won't (this release) | none |
| B-12 Refinements from the second-tool review (post-submit message, canonical link, structure and zoom checks, invalid stored language) | FR-09, FR-10, FR-11, FR-12, NFR-01, NFR-03; AC-04, AC-27 to AC-30 | Must | 2 |
| B-13 Visual refresh: a less plain look (suggested by both user-test participants; the site was deliberately kept plain: system fonts, no third-party assets, NFR-03, NFR-06) | NFR-01, NFR-03, NFR-06 | Could | none (not started) |

**Iteration 1 (Saturday 5 December):** requirements, content, design, first generated site, first tests. **Iteration 2 (Sunday 6 December):** quality fixes, agentic review, user test, deployment, evidence and reflection. What changed after each checkpoint is recorded in `docs/checkpoints.md`.

## 6. Identifier rules
Identifiers are stable and never reused: FR-xx, NFR-xx, US-xx, AC-xx, B-xx (backlog), R-xx (risks), D-xx (design decisions), TC-xx (test cases, added in the test phase). Each acceptance criterion maps to at least one test case in the traceability table.
