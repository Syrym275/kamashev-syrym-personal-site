# T2. Content, privacy and ethics

## 1. Content inventory (all three languages)
Every visible text lives in `content/en.json`, `content/ru.json` and `content/kk.json` (identical keys, 260 each; checked by `tests/check-i18n.mjs`). Page count per language: 8 pages.

| Page | Content | Source | Owner | Languages | Review |
|---|---|---|---|---|---|
| Home | name, role line, introduction, section cards, plans teaser | author's own words | Syrym Kamashev | EN, RU, KK | author (EN, RU); Kazakh by a second reader |
| Education | KBTU, school/major/year, previous school, languages, current course | author's answers (5 Dec 2026) | author | EN, RU, KK | same |
| Subjects | 21 course titles in 4 groups, one-line descriptions, no marks | official course titles from the author's KBTU transcript (titles are facts, marks and ID not copied); descriptions written for this site | titles: KBTU; descriptions: author, drafted with AI | EN, RU, KK | author approves the descriptions |
| Activities | interests, achievements, work, extracurriculars | author's answers | author | EN, RU, KK | same |
| Projects | four project summaries (ALMA and EduPath kept to one general paragraph each) | author's repository READMEs and project notes | author (ALMA is a team project from his work) | EN, RU, KK | author confirms accuracy and permission |
| Plans | next steps and career direction | author's answers | author | EN, RU, KK | same |
| Contact | form labels, validation messages, links | written for this site | author | EN, RU, KK | tested by a second person |
| Privacy | statement of what is published and collected | written for this site | author | EN, RU, KK | same |
| 404 | message and language links | written for this site | author | EN, RU, KK | tested after deployment |
| Metadata | title, description and `lang` of each page | written for this site | author | EN, RU, KK | key-parity check |

**External items (source and owner)**

| Item | Where used | Source | Owner / licence |
|---|---|---|---|
| Photographs | none | not used (decision: no photo) | not applicable |
| Icons and graphics | inline SVG in templates | drawn for this site | author, MIT with the code |
| Fonts | system font stack | installed on the visitor's device | not downloaded |
| Certificates and documents | none shown (IELTS 8.0 is stated as text only) | author's records | author |
| Links | GitHub profile, LinkedIn profile, two public repositories | author's own accounts | author |
| Test tools (not on the site) | Playwright, axe-core, Mermaid CLI | npm | Apache-2.0, MPL-2.0, MIT |

## 2. Classification of personal details

| Detail | Class | Decision |
|---|---|---|
| Name (Syrym Kamashev, in three scripts) | Public | published |
| University, school, major, year of study | Public | published |
| Previous school (name, city, graduation year 2024) | Public | published; the author chose to publish it |
| Course titles | Public | published, without marks |
| Interests, achievements, extracurriculars, plans | Public | published |
| IELTS 8.0 | Public | published as text only, no certificate image |
| City English olympiad (2024) | Omitted | author decided not to publish it (5 Dec 2026) |
| Project descriptions, public repository links | Public | published |
| GitHub and LinkedIn profile links, one email address | Public | published; email shown as `name (at) domain` text and assembled in the page script |
| Employer name | Omitted | the site says "a scientific research centre" without a name |
| Private repository link (EduPath) and code | Omitted | described in words only, no link; the platform is not deployed yet |
| ALMA code, results, figures and technical details | Omitted | confidential (work project under NDA); only a general description is published |
| Student ID, full legal name with patronymic | Private | never published; the ID appears only in the submitted report |
| Grades, GPA, transcript | Private | never published (the brief forbids grades) |
| Phone number, home address | Private | never published |
| Photographs of the author or other people | Omitted | not used |
| Names of testers and the Kazakh reader | Private | in the report only, with their permission; never on the website |

**Permission about other people:** no other person is named or shown on the site. Testers and reviewers are named only in the report and only with their consent. ALMA is a team project from the author's work and EduPath is not yet public; on 5 December 2026 the author decided that no ALMA results or code details are published and that both projects are described only in general terms.

## 3. Privacy and ethical risk assessment

| Risk | Where it could appear | Likelihood / impact | Mitigation |
|---|---|---|---|
| Oversharing and confidentiality | school name, activities, email, work projects | Medium / High | classification table above; no ID, phone, address, grades, employer name, no confidential work details; privacy page; final read-through before launch |
| Copyright and licences | text, images, fonts, code | Low / Medium | no photographs, no web fonts, no third-party code on the site; course titles are factual; licences listed in `docs/03-design.md` |
| False or inflated claims | "ML engineer", IELTS 8.0, project descriptions | Medium / High | only statements supplied by the author; project text mirrors his notes; no ALMA results are published (NDA); no claim about results for the sleep-staging project because none were provided |
| Bias or errors in AI-generated text | Kazakh and Russian wording, course descriptions, tone | High / Medium | the author reviews English and Russian; a second reader checks Kazakh; course descriptions are general and approved by the author; consistent terminology |
| Account security | GitHub, InfinityFree, LinkedIn | Medium / High | unique passwords and two-factor authentication where available; no credentials or tokens in the repository; no FTP password shared; the site has no login |
| Spam and scraping of the email address | contact page | Medium / Low | address shown as text with `(at)` and not as a plain mail link; the form builds the link in the visitor's browser |
| Tracking | analytics, cookies, third-party requests | Low / Medium | none are used; a test checks that every request goes to the site's own origin (AC-21) |

## 4. Contact method
Visitors can use (a) the form on the contact page, which validates input and opens a ready-to-send draft in their own mail program, or (b) the GitHub and LinkedIn links, or (c) the email text. No phone number, address or student ID is shown. Nothing typed into the form is sent to or stored by the website.
