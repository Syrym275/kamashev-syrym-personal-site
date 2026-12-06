# Security and dependability review (T6)

Scope: the static site in `site/`, its build, the repository and the free host. Evidence is from `tests/e2e.mjs` unless noted. Public-site rows were completed after launch from the public URL (M-02, M-09).

| Area | Risk | Control in this project | Evidence | Status |
|---|---|---|---|---|
| Transport | Content read or changed in transit | HTTPS from the host's free certificate; all links and assets are same-origin or `https://` | TC-16 (no `http://` requests, local), M-02 (padlock; `http://` jumps to `https://`), M-09 (all 25 pages and assets requested over HTTPS on the public URL). TC-26 as a Playwright test was not run: the public host cannot be reached from the test environment | verified on the public site |
| Input validation | Bad or hostile form input | Required-field and e-mail format check in the page language; input is never put into HTML (only into a `mailto:` URL through `encodeURIComponent`); nothing is sent to a server | TC-07, TC-06 | verified locally |
| Injection / XSS | Script injected through content | Build step escapes every `{{value}}`; raw HTML only for strings the build itself creates; CSP `script-src 'self'` blocks inline script | code review (`src/build.mjs`), TC-16 (no inline scripts, no CSP violations) | verified locally |
| Third parties | Tracking, supply chain | No CDN, fonts, analytics, cookies; zero npm dependencies in the site; Playwright and axe-core are test tools only and are not in `package.json` | TC-16, TC-24 | verified locally |
| Secrets | Credentials in the repository | None are needed (no server, no API); the host password is never written to a file; the repository is scanned for token patterns | TC-24; `git log -S` scan | verified locally |
| Personal data | Over-sharing | No phone, address, student ID, grades or photo; e-mail shown as "name (at) domain"; ALMA/NDA details omitted | TC-08, `docs/02-content-privacy.md` | verified locally |
| Link safety | Tab-nabbing, wrong targets | External links `rel="noopener noreferrer"`, allow-list of exactly four external URLs | TC-05, M-04 | verified locally; M-04 pending |
| Graceful failure | Missing page, blocked storage, no JS | Trilingual 404 page with a real 404 status; language switching works when `localStorage` throws; content and links readable without JS; form hidden without JS | TC-15, TC-18, TC-17 | verified locally |
| Host robot check | Visitors without JavaScript or cookies, crawlers and link previews cannot read the site; the host sets a cookie the site does not control | the privacy page names the cookie (`__test`) in all three languages; the limitation is stated in the report; the site's own files stay readable without JavaScript (TC-17) | TC-19, `smoke-live.json` (cookies seen: `__test` only), D-18 | accepted limitation (the host does not allow switching it off) |
| Hosting limits | Cannot set response headers | CSP delivered by `<meta>`; no HSTS, no `frame-ancestors` (clickjacking cannot be blocked by headers); an HTTPS redirect in `.htaccess` is added only after the public site is shown to work over HTTPS, because a wrong rule would loop and take the site down | `.htaccess` review, TC-26 notes the http:// behaviour | accepted limitation |
| Dev tooling | Local server exposing files | Fixed: path check compares with a trailing separator; server listens on 127.0.0.1 only; never deployed | defect D-10 (curl before/after) | fixed |
| Backup and recovery | Loss of the site or the source | Full source in Git (GitHub) with tagged release; the site is rebuilt with one command; the deployed files are exactly `site/` and can be re-uploaded; a copy of the release is downloadable from GitHub | repository, release tag, release procedure below | pending release |
| Release integrity | The host serves something other than the tested build (failed or partial upload, a file changed by the host) | after every upload `tests/deployed-smoke.js` requests all 25 sitemap URLs and every asset on the public URL and compares the checksum of each file with the tested build | M-09; `smoke-local.json` (local), tamper run shown to fail | met: run 2 on the public URL, 31 of 31 files identical (`smoke-live.json`); run 1 had shown a partial upload that was then corrected |
| Availability | Free host outage | Best-effort uptime; static files only; a failure shows the host's own error page | hosting limitations in the report | accepted limitation |
| Accounts | Takeover of host or GitHub account | Unique password and 2-factor authentication on GitHub and on the hosting account (author's action; no credentials appear in any file or in the submission) | author confirmation in the report | pending |

## Release and recovery procedure
1. `npm test` passes locally (28 tests, 1 skipped because it needs the public URL) and `tests/smoke-local.mjs` passes.
2. `node src/build.mjs`, then upload the contents of `site/` to `htdocs` (overwrite).
3. Run `tests/deployed-smoke.js` on the public URL with the checksums of that build (M-09). The release counts as successful only when it reports no problems.
4. Tag the commit that produced the uploaded files (the tag is the known-good version) and note the commit ID.
5. Recovery: check out the previous tag, run step 2 and step 3 with that tag's build. Nothing on the host is needed to restore the site.
