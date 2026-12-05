# **Senior QA review — Trilingual personal website**

**Document reviewed:** `01-requirements.md`\
**Review perspective:** Senior QA Engineer\
**Overall assessment:** The requirements document is well structured and considerably more detailed than a typical small personal website specification. It has functional and non-functional requirements, user stories, acceptance criteria, a risk register and a prioritized backlog.

However, there are several gaps that could cause problems during implementation and testing. The biggest concerns are language persistence, static-hosting behaviour, contact-form functionality, accessibility, privacy claims and the lack of precise content and browser compatibility criteria.

I have separated the findings into three categories and ranked them by importance.



Critical

&#x20;Potential release blockers\


High

&#x20;Significant quality or acceptance risks\


Medium

&#x20;Improvements and edge cases



# **1. Ambiguous or untestable requirements**

These are requirements that exist in the document but cannot be tested reliably without additional clarification, measurable thresholds or more precise expected behaviour.

## **Critical priority**

### **QA-01. Language preference persistence is not sufficiently specified**

**References:** FR-09, AC-04

FR-09 states:

> "The choice is remembered on the device."

AC-04 says that the previously selected language is used when the visitor opens the site root.

**Problem:**

The phrase "remembered on the device" does not specify:

- Where the preference is stored (localStorage, cookies or another mechanism).
- How long the preference should persist.
- Whether it survives browser restarts.
- What happens when the user clears browser data.
- Whether the preference is shared across tabs.
- What happens if the stored language is no longer supported.

There is also a potential conflict with NFR-04, which prohibits cookies and trackers.

**Why it matters:** Different developers could implement different behaviours and all claim to satisfy FR-09.

**Recommendation:** Specify localStorage as the storage mechanism, define persistence expectations and establish fallback behaviour for invalid stored values. Explicitly confirm that localStorage is permitted under the privacy requirements.

### **QA-02. Contact form behaviour is potentially misleading**

**References:** FR-07, FR-10, AC-11, AC-12

AC-11 states:

> "my mail program opens a prefilled draft and no request is sent to any server."

**Problem:**

The document does not explain what happens if:

- The visitor has no default email application.
- The visitor is using a browser without a configured mail handler.
- The email application fails to open.
- The message contains special characters or line breaks.
- The generated email exceeds the operating system's or mail client's URI handling limits.

There is also an important distinction between a form that sends messages and one that merely prepares a draft.

**Why it matters:** A visitor might believe the message has been delivered when it has only been prepared.

**Recommendation:** Define the form as a `mailto:` draft generator, explicitly state that submission does not send the message, and display a clear confirmation explaining that the visitor must manually send the email. Provide a visible alternative contact method.

### **QA-03. Static-hosting and URL behaviour are not fully defined**

**References:** NFR-05, NFR-10, FR-13, AC-10, AC-19, AC-22

**Problem:**

The document requires:

- Static files only.
- Language-specific directories.
- A working 404 page.
- Relative links.
- HTTPS.
- Deployment to InfinityFree.

However, it does not define the exact URL structure or how the hosting environment will handle unknown URLs.

For example:

- Does `/en/projects/` resolve correctly after deployment?
- Does `/en/projects` redirect to `/en/projects/`?
- Does `/en/nonexistent-page/` return an actual HTTP 404 status?
- Does the hosting provider display its own error page instead?
- Does opening a nested URL directly load its assets correctly?

A custom-looking 404 page does not necessarily mean the server returns HTTP status 404.

**Why it matters:** The website may work locally but fail when accessed through the deployed hosting environment.

**Recommendation:** Define the canonical URL format and require testing of actual HTTP status codes, direct navigation to nested pages, trailing slashes and missing resources on the production URL.

## **High priority**

### **QA-04. The 10-second usability goal is not measurable**

**References:** User goals in Section 1, FR-01, AC-01

The document says:

> "understand who the author is within 10 seconds."

However, there is no defined method for deciding whether a visitor has understood who the author is.

AC-01 checks whether certain elements are visible without scrolling, but visibility does not prove comprehension.

**Recommendation:** Introduce a small usability test with representative visitors. For example, at least 4 out of 5 participants should correctly identify the author's name, university and field of study within 10 seconds.

### **QA-05. Performance requirements lack a reproducible testing environment**

**References:** NFR-06, AC-26

The requirements specify:

- Maximum 500 KB transferred per page.
- Largest content appearing within 2.5 seconds.
- An emulated mid-range mobile connection.

**Problem:**

The following are undefined:

- Which browser and testing tool should be used?
- Which network profile represents a mid-range mobile connection?
- Is the 500 KB limit measured compressed or uncompressed?
- Are cached resources included?
- Does the measurement include fonts and external resources?
- What exactly does "largest content" mean: Largest Contentful Paint (LCP) or something else?

**Recommendation:** Use Lighthouse or PageSpeed Insights, define the network profile, measure transferred compressed bytes, and use LCP as the largest-content metric. Specify whether the threshold must pass on one run or across multiple runs.

### **QA-06. Accessibility requirements are incomplete despite the WCAG 2.2 AA target**

**References:** NFR-03, AC-16, AC-17, US-07

NFR-03 mentions landmarks, alt text, keyboard operation, focus visibility and contrast.

AC-17 checks automated axe-core results.

**Problem:**

Passing axe-core does not demonstrate full WCAG 2.2 AA compliance.

Important accessibility behaviours are not explicitly covered:

- Correct heading hierarchy.
- Accessible names for controls.
- Screen-reader announcement of navigation changes.
- Keyboard operation of the mobile menu.
- Form error summaries and recovery.
- Zoom and text resizing.
- Language changes announced appropriately.
- Accessible language-selector labels.

**Recommendation:** Define manual accessibility tests in addition to automated scanning. Include keyboard-only navigation, screen-reader testing, 200% zoom and form-error recovery.

### **QA-07. Translation completeness is not objectively defined**

**References:** NFR-09, AC-23, AC-08, FR-09

AC-23 checks that all three JSON files contain identical keys and non-empty values.

**Problem:**

Identical keys do not guarantee accurate translations.

For example, all three language files might contain a value, but one could still contain:

- English text in the Russian version.
- Incorrect Kazakh grammar.
- A translation with a different meaning.
- Inconsistent technical terminology.

**Recommendation:** Introduce a translation-review checklist covering every page, navigation item, form message, metadata field and error message. Require a language reviewer to approve each version.

## **Medium priority**

### **QA-08. Responsive design coverage is too narrow**

**References:** NFR-01, AC-01, AC-14

NFR-01 specifies a width range of 320–1920 px, while AC-14 tests only 320–414 px.

**Problem:**

The acceptance criteria do not explicitly test:

- Tablet widths (e.g. 768 px).
- Intermediate desktop widths (e.g. 1024 px).
- Landscape phone orientation.
- Very narrow or unusually tall viewports.
- Browser zoom.

**Recommendation:** Define a representative viewport test matrix covering mobile, tablet and desktop, including landscape orientation.

### **QA-09. Browser compatibility is underspecified**

**References:** NFR-08, AC-25

The document requires compatibility with current Chromium, Firefox and WebKit engines.

**Problem:**

"Current" is not a stable test criterion. Browser versions change continuously. Also, WebKit is an engine, not a specific browser.

AC-25 only checks navigation and language switching, leaving other important functionality untested.

**Recommendation:** Specify the browser versions or versions available at the testing date. Include form validation, responsive layout, animations, direct URL access and 404 behaviour in compatibility testing.

### **QA-10. The definition of a safe project link is unclear**

**References:** FR-05, AC-09

FR-05 requires links only to items that are safe to publish.

**Problem:**

There is no objective definition of "safe". A project might expose:

- Private GitHub repositories.
- API keys or credentials.
- Personal information in source code.
- Confidential university assignments.
- Other people's personal information.

**Recommendation:** Define a project-publication checklist. Each link should be reviewed for accessibility, ownership, confidentiality and accidental information disclosure.

### **QA-11. The privacy statement makes claims without defining verification criteria**

**References:** FR-08, NFR-04, AC-20, AC-21

The document states that there are no cookies, trackers or third-party requests.

**Problem:**

The requirements do not explain how to verify these claims.

For example, a third-party font, embedded image or externally hosted resource could introduce third-party requests without being immediately obvious.

**Recommendation:** Specify a browser Network-panel inspection, cookie/storage inspection and review of all external resource dependencies. The privacy statement must reflect the actual deployed implementation.

### **QA-12. The meaning of a "missing page fails gracefully" is unclear**

**References:** NFR-10, FR-13, AC-19

**Problem:**

The document does not specify whether a missing page should:

- Display a localized error.
- Offer navigation to the home page.
- Preserve the visitor's language.
- Provide links to other relevant pages.
- Return an actual 404 HTTP status.

AC-19 covers the explanatory message and language links but does not cover all these behaviours.

**Recommendation:** Define the expected 404 behaviour, including status code, language selection and navigation recovery.

# **2. Important missing requirements**

These are requirements that should exist but are currently absent or insufficiently represented in the specification.

## **Critical priority**

### **QA-13. No explicit deployment acceptance criteria**

**Related references:** NFR-05, B-10, AC-21, AC-22

The document includes deployment in B-10, but does not establish a complete release acceptance checklist.

**Missing requirements:**

- All required pages must be accessible through the public URL.
- The homepage must load when entering the root domain.
- No broken internal links or missing assets.
- HTTPS must work without certificate warnings.
- Direct access to nested URLs must work.
- The deployed version must match the tested release.
- The website must remain accessible after deployment and a subsequent browser restart.

**Why important:** Deployment is a separate environment with different behaviour from local development. A successful local test does not guarantee a successful public release.

**Suggested requirement:**

`NFR-11 — Deployment integrity: The production website must provide all required pages and assets through the public HTTPS URL, support direct navigation to nested routes, and pass the defined smoke-test suite after deployment.`

### **QA-14. No explicit protection against accidental publication of sensitive information**

**Related references:** NFR-04, R-05, FR-05, AC-13

NFR-04 prohibits publishing several types of personal information.

However, the specification does not define a final content audit process covering the complete website.

**Missing requirements:**

- Review all text in all three languages.
- Inspect image metadata and filenames.
- Inspect downloadable files.
- Inspect Git history for accidentally committed secrets.
- Inspect public project links.
- Verify that no personal information appears in page source or repository files.

**Why important:** Information can be exposed even if it is not visibly displayed on the website. For example, an uploaded document may contain metadata or private information.

**Suggested requirement:**

`NFR-12 — Publication privacy audit: Before release, all published text, images, documents, links and repository files must be reviewed against the approved public/private/omitted content classification.`

### **QA-15. No explicit definition of what happens when JavaScript fails**

**Related references:** NFR-10, AC-24, FR-09, FR-10

The document requires readable content without JavaScript.

However, it does not define which functionality is expected to work without JavaScript.

**Missing requirements:**

- Language navigation must remain available.
- Internal links must work.
- The mobile navigation must have a usable fallback.
- The contact form must communicate its JavaScript dependency if validation requires JavaScript.
- Language preference detection must have a defined fallback.

**Why important:** A website can display text without JavaScript while still having completely unusable navigation or forms.

**Suggested requirement:**

`NFR-13 — Graceful JavaScript degradation: Core content and navigation must remain accessible without JavaScript. Any functionality requiring JavaScript must clearly communicate its limitation and provide an appropriate alternative where possible.`

## **High priority**

### **QA-16. No explicit handling of empty, invalid or unavailable content**

**Related references:** FR-02, FR-03, FR-04, FR-05, FR-06

The requirements describe what information should be displayed but not how the website should behave when information is unavailable.

For example:

- What if there are no achievements?
- What if a project has no public repository?
- What if a future plan is not yet decided?
- What if a project link becomes unavailable?

**Why important:** Personal websites are updated over time. Missing content should not break layouts or create misleading empty sections.

**Suggested requirement:**

`FR-15 — Empty-state handling: Optional content sections must not display empty cards, placeholder text or broken links when no content is available.`

### **QA-17. No explicit image and media requirements**

**Related references:** FR-04, FR-05, NFR-03, NFR-06

The specification mentions photographs and images but does not define their handling.

**Missing requirements:**

- Supported image formats.
- Maximum image file size.
- Image dimensions and responsive behaviour.
- Lazy loading for below-the-fold images.
- Alternative text requirements.
- Behaviour when an image fails to load.
- Image compression requirements.

**Why important:** Large or poorly optimized images could violate the 500 KB performance limit and negatively affect mobile usability.

**Suggested requirement:**

`NFR-14 — Image optimization: Published images must use optimized formats, appropriate dimensions, responsive sizing and descriptive alternative text where necessary.`

### **QA-18. No explicit link availability or external-link failure handling**

**Related references:** FR-05, AC-09, AC-10

AC-09 verifies that a project link opens a public page.

However, it does not establish what happens if the external destination later becomes unavailable.

**Missing requirements:**

- External links should be checked before release.
- Broken links should be identified.
- Links should not silently point to private resources.
- Visitors should understand when they are leaving the website.

**Suggested requirement:**

`FR-16 — External link integrity: All external links must be reviewed before release and must point to publicly accessible, intended destinations.`

### **QA-19. No explicit validation of content accuracy**

**Related references:** FR-01, FR-02, FR-03, FR-04, FR-05, AC-02, AC-06, AC-07

The document repeatedly requires truthful and accurate content.

However, there is no defined verification process.

**Missing requirements:**

- Education details must match actual education history.
- Completed subjects must actually be completed.
- Achievements must be verifiable.
- Project descriptions must reflect the author's actual contribution.
- Future plans must be presented as plans, not completed achievements.

**Why important:** The website targets recruiters and internship supervisors. Incorrect information can undermine its credibility.

**Suggested requirement:**

`NFR-15 — Content accuracy: Every factual statement about education, experience, achievements and projects must be reviewed and approved by the author before publication.`

### **QA-20. No explicit handling of browser storage being unavailable**

**Related references:** FR-09, AC-04, NFR-04

The language preference is supposed to be remembered, but there is no fallback if local storage is unavailable or disabled.

**Missing requirements:**

The website should still load in the default language if browser storage cannot be accessed.

**Suggested requirement:**

`FR-17 — Language preference fallback: If browser storage is unavailable or contains an invalid value, the website must use the supported browser language or English without producing a JavaScript error.`

### **QA-21. No explicit content and navigation consistency checks**

**Related references:** FR-11, FR-12, NFR-07, NFR-09

The document requires shared navigation and a footer, but does not define how their consistency will be verified.

**Missing requirements:**

- Every page must contain the same primary navigation items.
- Navigation labels must be translated consistently.
- The active-page indicator must be correct.
- The footer must contain the expected information on every page.
- No language version should contain a different page structure accidentally.

**Suggested requirement:**

`FR-18 — Navigation consistency: All localized pages must use the same navigation structure, with correctly translated labels and an accurate active-page indicator.`

### **QA-22. No explicit release and rollback strategy**

**Related references:** B-08, B-10, NFR-10, R-02

The document mentions Git backups and a release tag, but does not specify what happens if deployment introduces a serious issue.

**Missing requirements:**

- A known-good release must be preserved.
- Deployment must be reversible.
- The previous version must be recoverable.
- A release must not be considered successful until production checks pass.

**Suggested requirement:**

`NFR-16 — Release recovery: A previously tested version must remain recoverable, and a failed deployment must be reversible using the version-control repository.`

# **3. Risks that are not covered or are underestimated**

The existing risk register (R-01 to R-06) is useful, but it focuses mainly on development tools, hosting, translation, generated code and privacy.

Several operational and technical risks are missing.

## **Critical priority**

### **QA-23. Mail application incompatibility**

**Related references:** R-04, FR-07, FR-10, AC-11

**Risk:** The contact form relies on the visitor's email application, which might not be configured or supported by their browser.

**Likelihood:** Medium\
**Impact:** High

**Mitigation:**

- Test the form on Windows, Android and iOS.
- Provide a visible email address or alternative contact link.
- Display a clear message explaining that the email draft must be sent manually.
- Test long messages and special characters.

### **QA-24. Hosting provider limitations or restrictions**

**Related references:** R-02, R-06, NFR-05, B-10

**Risk:** InfinityFree may introduce limitations affecting the website, such as resource restrictions, unexpected redirects, caching behaviour, HTTPS problems or hosting-provider error pages.

**Likelihood:** Medium\
**Impact:** High

**Mitigation:**

- Test the actual production environment early.
- Verify all required URL paths.
- Test HTTPS and certificate validity.
- Verify the custom 404 implementation.
- Keep a complete local copy and Git backup.

### **QA-25. Incorrect language routing or broken language switching**

**Related references:** R-03, FR-09, AC-03, AC-04

**Risk:** A visitor could switch languages and end up on the wrong page, a missing page or the homepage instead of the equivalent localized page.

**Likelihood:** Medium\
**Impact:** High

**Mitigation:**

- Test language switching on every page.
- Test pages that are missing in one language.
- Test invalid stored language preferences.
- Test direct access to every localized URL.
- Verify that browser-language detection does not override an existing preference.

## **High priority**

### **QA-26. Search-engine indexing and duplicate-language content problems**

**Related references:** FR-12, AC-05, NFR-09

**Risk:** Incorrect `hreflang` references, missing canonical URLs or inconsistent metadata could cause search engines to misunderstand the three language versions.

**Likelihood:** Medium\
**Impact:** Medium

**Mitigation:**

- Validate `hreflang` references.
- Use self-referencing canonical URLs.
- Check that each language has its own metadata.
- Consider a sitemap containing all public localized pages.

### **QA-27. Third-party dependencies introduce privacy or availability problems**

**Related references:** R-05, NFR-04, NFR-05, AC-21

**Risk:** External fonts, icons, scripts or embedded content could introduce third-party requests or become unavailable.

**Likelihood:** Medium\
**Impact:** High

**Mitigation:**

- Prefer locally hosted assets.
- Avoid unnecessary external libraries.
- Inspect network requests.
- Verify that all pages work without third-party dependencies.

### **QA-28. Generated content or AI-generated translations contain factual errors**

**Related references:** R-03, R-04, AC-02, AC-08, AC-23

**Risk:** Generated content could contain invented achievements, incorrect descriptions of projects or inaccurate translations.

**Likelihood:** Medium\
**Impact:** High

**Mitigation:**

- Verify every factual statement.
- Review technical terminology in all languages.
- Compare translated versions against the approved original.
- Do not publish unverified generated content.

### **QA-29. Mobile navigation becomes inaccessible**

**Related references:** NFR-01, NFR-03, AC-14, AC-16

**Risk:** A mobile navigation menu could work with touch but fail for keyboard users or screen readers.

**Likelihood:** Medium\
**Impact:** High

**Mitigation:**

- Test menu opening and closing using a keyboard.
- Verify focus management.
- Ensure the menu has an accessible name and state.
- Test with screen readers.
- Check that menu controls meet the required target size.

### **QA-30. Website changes introduce regressions**

**Related references:** B-08, B-10, NFR-10, R-06

**Risk:** Last-minute changes during the second iteration could break previously working pages, translations, styles or navigation.

**Likelihood:** High\
**Impact:** High

**Mitigation:**

- Run regression tests after every significant change.
- Keep a known-good Git commit.
- Avoid introducing unnecessary dependencies late in development.
- Perform a final production smoke test before the deadline.

### **QA-31. Git repository accidentally exposes private information**

**Related references:** R-05, NFR-04, NFR-05, NFR-10

**Risk:** Private information could be committed to a public repository even if it is not displayed on the website.

**Likelihood:** Low\
**Impact:** High

**Mitigation:**

- Review repository visibility.
- Inspect committed files and Git history.
- Check for credentials and personal information.
- Exclude private documents and unnecessary local files.

### **QA-32. Deadline leaves insufficient time for final verification**

**Related references:** R-01, R-02, B-08, B-10

**Risk:** The project has a very short implementation period. Development, translation, testing, deployment and documentation all need to be completed by 6 December 2026.

**Likelihood:** High\
**Impact:** High

**Mitigation:**

- Prioritize Must requirements.
- Deploy a working minimal version early.
- Reserve dedicated time for production testing.
- Treat animations and other optional features as expendable.
- Avoid major architectural changes near release.

# **4. Overall priority assessment**

Here is how I would prioritize the findings if I were responsible for QA sign-off.

| Priority | Findings                             | Main concern                                         |
| -------- | ------------------------------------ | ---------------------------------------------------- |
| Critical | QA-01–03                             | Language persistence, contact functionality, hosting |
| High     | QA-04–07                             | Usability, performance, accessibility, translations  |
| High     | QA-13–15                             | Deployment, privacy audit, JavaScript degradation    |
| High     | QA-23–25, QA-27, QA-28, QA-30, QA-32 | Operational and release risks                        |
| Medium   | QA-08–12                             | Responsive, browser, privacy and 404 coverage        |
| Medium   | QA-16–22                             | Content, media, links, consistency and recovery      |
| Medium   | QA-26, QA-29, QA-31                  | SEO, mobile accessibility and repository exposure    |

*These are my proposed QA priorities, not priorities already assigned in the original document.*

# **5. Final QA verdict**

**Requirements maturity**

Needs refinement

The specification has a strong foundation, but some important behaviours are not sufficiently defined for reliable implementation and acceptance testing.

**What is already done well**

- Clear project scope and exclusions.
- Explicit functional and non-functional requirements.
- Traceability between user stories and acceptance criteria.
- Consideration of accessibility and privacy.
- Prioritized development backlog.
- Identified hosting and translation risks.

  **What I would address before development**

1. Define language preference storage and fallback behaviour.
2. Clarify the contact form's actual submission behaviour.
3. Specify production hosting and URL acceptance criteria.
4. Add manual accessibility testing.
5. Define deployment and privacy release checklists.
6. Expand regression and cross-browser testing.

**My recommendation as a senior QA engineer:** I would not rewrite the entire requirements document. Its structure is already good. Instead, I would introduce a small number of additional requirements (NFR-11 onward and FR-15 onward), refine the existing acceptance criteria, and add the missing risks to the current risk register.

One particularly important point: **having 26 acceptance criteria does not automatically mean having sufficient test coverage.** Some criteria only check that an element exists or that a page loads, without testing its actual behaviour under failure conditions.

The most valuable next step would be to create a QA test-case matrix mapping the existing AC-01–AC-26 and the proposed additional requirements to concrete positive, negative, boundary and regression tests.

Source: Reviewed requirements document, Sections 1–6.&#x20;

01-requirements.md
