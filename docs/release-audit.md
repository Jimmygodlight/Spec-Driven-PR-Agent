# Overlap 0.2.0 release audit

27 December 2026 · [Application](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) · [Interaction ledger](controls.md) · [Security and rollback](../SECURITY.md) · [Changelog](../CHANGELOG.md)

## Executive summary

The highest-impact defect let **Remove → Keep** write draft changes to a role or evidence entry. The correction preserves the original and returns focus to the editor. The release also restores searches on browser navigation, provides a local backup, adds recovery for failed views and frozen storage, validates provider data more strictly and adds repeatable release checks. The principal residual risks are local-only data, third-party listing accuracy, OS installation and the lack of real-user performance evidence.

| Scope | Count | Interpretation |
|---|---:|---|
| Main screens | 4 | Discover, Plan, My roles and Evidence |
| Functional areas | 26 | Groups in the executable ledger, including navigation, help, recovery and downloads |
| Distinct in-app actions tested | 168 | 73 Discover, 70 planner and tracker, 7 backup, 1 reload and 17 navigation, help, recovery and install actions |
| Passed / failed | 168 / 0 | Rendered Chromium checks. Synthetic inputs, including intercepted external destinations |
| Additional manual gate | 1 blocked | Finishing native installation on a physical device. Excluded from the 168 |
| Unit, Node and integration tests | 225 | 109 domain and storage, 74 Node, 42 rendered jsdom tests. Counted separately from browser actions |

## Product inventory

| Route or surface | Behavior and storage |
|---|---|
| Root and unknown fragments | Start in Discover or Plan according to existing work. The home logo opens Plan. A downloaded file starts in Plan. |
| `#discover` and `#discover/australia` | Worldwide and Australia entry points. Filters, result suggestions, tabs, counts, pagination, company and field directories, skill bars, profile, review and save. Only confirmed skills and saved jobs persist. |
| `#plan` | Fictional example or personal list. Rank eligible jobs, inspect quoted mentions, check the skill matrix, open a project and download the practice CSV. |
| `#internships` | My roles, including manual posting CRUD, stage filters, deadline and eligibility, history, notes, search, sort and guarded outbound links. |
| `#evidence` | One personal project example per planner skill, edits, related roles and optional HTTPS links. |
| `#install` | Opens installation guidance over Discover in a browser. Device instructions, native prompt when available, and installed navigation. |
| Shared controls | Keyboard bypass, header navigation, personal and sample scopes, help, warning recovery, local backup and confirmed reset. |

**Data flow.** The app fetches one public `internships.json` snapshot per initial discovery load. The worker stores versioned shell assets and the app validates a separate feed cache. While open, it checks deadlines each minute, rechecks the feed after six hours and on visibility or reconnection, and refreshes local planning dates at midnight. Manual reload asks for the current published file. It does not run a live scrape.

**Weekly process.** One enabled Monday 08:00 Australia/Sydney Codex task performs a reviewed collection and guarded data-only publication. The [source map](../src/boards.ts) contains 71 boards across Greenhouse, Workday, Ashby, SmartRecruiters, Lever, Workable, Amazon, Prosple, TikTok and WTW. The existing 25 December snapshot contains 555 distinct validated URLs, including 106 Australian and 347 U.S. matches. 108 entries lack publication dates and 498 lack closing timestamps. Unknown fields remain unknown. Counts can overlap countries. Validation covered syntax, identity and local data. Employer availability may have changed since collection.

**Claims.** The scheduled agent coordinates collection and publication. Browser matching, field estimates, skill bars and project suggestions use transparent rules. The tests check mentions, distinct postings, exclusions, optional or negated wording, date boundaries and tie-breaking. Excerpts can omit required skills. A match does not establish work rights, eligibility or hiring probability. No hosted model receives private text. No applications, notifications, purchases or provider submissions were made by the test suite.

**Inapplicable.** There is no app login, session token, database, private cloud API, billing, salary comparison, push notification service, account sync or theme switch. Session expiry, row-level permissions, CSRF tokens and currency conversion therefore have no active product path. Storage denial, quota and stale tabs were tested instead.

## Defects and improvements

Severity reflects potential impact on a student and their saved work. Each entry is tied to a regression or verification step. No critical issue was established.

| Severity | Finding | Implemented change and evidence |
|---|---|---|
| High | Choosing Keep after Remove saved unconfirmed role and evidence changes. | Gave the cancellation action a distinct button identity and restored focus. Both browser journeys compare stored data before and after Keep and check the unsaved draft. |
| High | Unstable or duplicate provider pages could count as a healthy board. Invalid dates could silently roll to another day. | Enforced pagination consistency, distinct IDs, time and response budgets, strict calendar validation and valid public destinations. Provider contract tests cover malformed inputs and preserve the prior file on failed checks. |
| Medium | A hung cache or browser lock could outlive the network timeout. | Added a two-second storage budget, kept the online result and blocked abandoned late cache writes. Tests hold the lock and exercise the 15-second real browser network timeout with cached recovery. |
| Medium | Browser history could leave a stale confirmation open or lose the student's filtered page. Clear filters could also lose Best match. | Dismissed old forms, retained route-specific search state in memory and restored profile defaults. Tested Back, Forward, Cancel and reload, including search terms absent from storage. |
| Medium | Very long input could trigger repeated skill matching. Evidence limits existed only in forms. Oversized responses could be parsed before rejection. | Skip matching over-limit drafts, preserve text for correction, validate evidence at the write boundary and limit decoded bytes before JSON parsing. Tests cover limit edges, quota errors and blocked storage. |
| Medium | Search controls were visible in the portable planner with no feed. Unhandled rendering failures could leave a blank view. | Replaced disconnected filters there with the hosted search link, added startup guidance and tested a recoverable render fault while preserving stored data. |
| Medium | Focus fell back to the page after removing a card from a stage or review filter. Spoken labels diverged from visible wording. | Restored filter focus, corrected accessible names and count descriptions, added keyboard bypass and reduced-motion support. Retested the affected rows and automated WCAG rules. |
| Medium | Clearing a profile or losing a browser could erase the only copy of saved work. | Added a private JSON download and explicit restore preview, only into an empty writable list. Tested invalid files, round-trip equality, cross-tab conflict, consent and no uploads. |
| Medium | Hidden markup could influence skills. Resource policies permitted inline styles and the portable planner allowed same-origin connections. | Remove hidden content, restrict page resources, bind scripts and styles with exact build hashes and deny portable connections. Verify hashes, paths, assets and the worker build identifier. |
| Low | Late results moved the footer, especially on narrow screens. Repeated search rebuilt the same text. | Reserve loading space, reuse indexed search text and deduplicate market calculations. Check layout stability and event timings below. |
| Low | A source change could leave the checked-in portable download stale. | The independent review added a comparison with the tracked file after rebuilding. A clean rerun also checks the HTML and worker hashes. |

## Performance

Chromium 156 on Linux, five fresh contexts per build per viewport, 900 px high, same 555-job file, loopback HTTP, service workers blocked for cold loads. The script typed “python”, cleared filters and selected page two. The table gives medians of a paired run against `cca4222`. A separate initial run also measured mobile CLS at 0.154. The lab shares CPU resources and applies no calibrated phone throttling.

| Metric | 1440 px before | 1440 px after | 390 px before | 390 px after |
|---|---:|---:|---:|---:|
| Largest contentful paint, ms | 564 | 1,016 | 712 | 452 |
| Cumulative layout shift | 0.0899 | 0.0026 | 0.1539 | 0.0125 |
| Slowest measured interaction per run, ms | 48 | 120 | 176 | 104 |
| First result in the DOM, ms | 672 | 1,301 | 1,032 | 674 |
| Feed request duration, ms | 16.5 | 14.2 | 81.0 | 21.9 |
| Long-task time over 50 ms, ms | 187 | 566 | 368 | 244 |
| Feed requests per run | 1 | 1 | 1 | 1 |

The shipped HTML grew from 438,167 to 447,830 bytes, or 168,735 to 172,054 bytes under local gzip. This includes local fonts, icons, licenses and the additional recovery and backup code. Layout stability improved at both sizes. Desktop paint, main-thread blocking and first-result timing regressed in this sample. Individual desktop LCP values after the change ranged from 548 to 1,436 ms. The Event Timing sample is a proxy only. Real-user INP, 75th percentile field vitals, physical phone performance, long-term memory use and production traffic costs remain unmeasured. No external analytics, paid APIs or customer data were added.

**Repeat with reversed build order.** Another five contexts per viewport per build, this time testing the new build first, gave these medians. Only layout stability and the single feed request were consistent enough to interpret with confidence. The second run put desktop load times ahead of the older build. Neither run can establish a general speedup.

| Metric | Desktop before → after | Phone width before → after |
|---|---|---|
| Largest contentful paint | 600 → 468 ms | 556 → 536 ms |
| Cumulative layout shift | 0.0899 → 0.0026 | 0.1539 → 0.0125 |
| Slowest measured interaction per run | 48 → 56 ms | 48 → 64 ms |
| First result in the DOM | 794 → 601 ms | 764 → 759 ms |
| Feed request duration | 14.2 → 9.0 ms | 11.4 → 11.2 ms |
| Long-task time over 50 ms | 217 → 163 ms | 211 → 192 ms |

**Short memory check.** A 30-cycle test moved through the four views, opened and closed Quick review and measured the Chromium JavaScript heap after garbage collection. Direct DOM activation avoided retaining test locators. The original build went from 3.09 to 4.09 MiB. The new build went from 3.11 to 4.11 MiB and moved just 0.04 MiB over the final ten cycles. After warmup, the new build held at one document, 1,705 nodes and 216 listeners. Each return to Discover triggered one revalidation. Neither build made requests during a three-second idle sample. An earlier run using Playwright locator clicks showed increasing node counts in both builds. That growth did not reproduce with direct DOM activation. This short observation cannot exclude leaks in a longer session.

## Verification record

### 1. Technical checks

- Used Node 24.22.3 and npm 11.19.1 on Linux. Biome checked 77 files, TypeScript passed, and the lockfile audit reported zero known vulnerabilities at test time. Ran all 225 automated tests and rebuilt the hosted app and portable planner.
- The dependency-free Node cases cover provider contracts, data-only publishing gates and release checks. Domain tests cover ranking, filtering, time, stored records and offline behavior. DOM tests exercise components together. Tests use controlled responses and disposable records. There was no production refresh, mass link crawl or live application.
- Reviewed route handlers, worker lifetime, permissions, storage transitions, source validation, lockfile and packaging. Independent reviews covered discovery, workspace flows and deployment. Reproduced reported behavior before changing it. A read-only release review identified the need to compare the regenerated download with the tracked copy.
- Checked the canonical project URL, description, Open Graph fields and icon, app scope, shortcut routes, local fonts, generated worker and four icon files. The social card is shared across fragment routes. Search indexing and social platform rendering were not measured.

### 2. Rendered user journeys

| Browser | Completed scope | Boundaries |
|---|---|---|
| Chromium 156.0.8078.79 | All 168 actions including the outage journey, 16 axe scans, 20 screen and width combinations, keyboard, touch and offline recovery | Headless Linux, with a simulated install prompt and standalone display |
| Firefox 162.0.1 | 167 actions across Discover, planner, tracker, backup and platform suites | The injected render error was serialized differently. The harness now recognizes that specific test error. Repeated platform and backup successfully. |
| WebKit 27.2 | 167 actions across the same four suites | Engine coverage on Linux. Device Safari requires a separate check. |

The [browser suite](../tests/browser/run.mjs) serves release HTML under the GitHub project path on loopback. It records page errors, console errors, HTTP failures and unexpected requests. Expected aborts, a deliberate render fault and an offline shell miss are isolated from normal flows. The usual fixture has 118 synthetic postings. The outage test holds a request for a real 15-second timeout, loads 5,000 jobs, navigates to page 417 and replaces them with one. Other cases include duplicate submissions, empty lists, filters with no matches, corrupt backups, stale data, quota limits, blocked storage, midnight boundaries, tab conflicts, reload and offline navigation. Each action has its own postcondition. Stress, persistence and failure cases are grouped by workflow. There is no claim of a full Cartesian product of actions, browsers and failure conditions.

The four screens fit 320, 390, 768, 1,024 and 1,440 CSS pixels without page overflow. After correcting accessible names, the 16 automated scans reported zero violations for the selected WCAG 2.0 and 2.1 A/AA and 2.2 AA rule tags. Keyboard focus, touch review and reduced-motion handling received separate checks. Automated rules cannot establish full WCAG conformance. The environment blocks direct local-file navigation in Chromium, so the exact portable HTML and its outbound Discover link were tested over loopback. Installation at the operating system level remains the one blocked checklist item.

### 3. Clean regression

The first clean run caught a test timing issue. The request started before React had painted its busy state and the test could sample the previous result count. The harness now holds the response until the button is disabled and waits for it to be enabled again before checking the count, links and cache. The expected result stayed at five. Three consecutive dedicated runs passed, including the real timeout. We then started a new full run with a fresh clone, identical staged tree, lockfile install with install scripts disabled, no saved data, no real feed and new browser contexts.

A separate Chromium check advanced a simulated Sydney clock from 23:59:50 to 00:00:01. The role changed from Due today to Deadline passed and left the active plan. Reduced motion suppressed the Add role transition. Desktop and phone-sized checks using the unchanged public snapshot locally verified the Australia total, Python count, second page, history, Keep, backup, reload and offline recovery.

**Clean result.** All 225 tests and all 168 actions passed in the fresh checkout. The 16 scans and 20 layout combinations passed again. The held request recovered in 15.37 seconds. All three release files matched the first build byte for byte. The [ledger](controls.md) pairs each original action with its individual retest.

### Release fingerprints

| Output | SHA-256 |
|---|---|
| Hosted HTML | `ed0c661cd2c7aec918d581f753ad39154c19435818d7cf49fd8c2402262ab530` |
| Worker | `49368e0a012b0e76bae5eec2d66a8c31c17cbe9e34132782146f87e974c13c83` |
| Portable HTML | `84a10eba9b5452b090dfb8d1e3fd2ceb89dee41185cd86a3afdcef31bc46c04c` |

## Security and operations

- **Boundaries.** Reviewed applicable OWASP ASVS and Top 10 themes. The browser reads a public JSON file from its own origin and keeps the personal workspace locally. It needs no private environment variables, model key or server credentials. Public provider requests run in the collector. Outbound job links are validated against the configured sources. Personal links are optional HTTPS destinations. No credentials enter app configuration.
- **Data protection.** Plain-text browser data and downloaded backups are readable to anyone with access. Other scripts on the same origin can potentially access the browser data. A confirmation guards restore, the record is validated again at submission, and a nonempty or changed workspace blocks it. Browser storage cannot guarantee atomic writes across simultaneous tabs. Keep a private offline copy and avoid sensitive records.
- **Input and recovery.** Provider payload and time budgets, schema limits, exact calendar dates, deduplication, literal text rendering, an 8 MiB file ceiling and cache expiry reduce the impact of malformed data. Failed refreshes preserve validated results until expiry. The UI offers a retry or a recovery screen. No telemetry, stack traces or private notes are uploaded by the app.
- **Delivery.** Script and style content must match the built CSP hashes. The policies deny embedded objects, form submissions and base changes. The portable HTML also denies network connections. Public Pages responses use HTTPS, HSTS and wildcard CORS. Host-controlled headers cannot be hardened through HTML alone. A dedicated origin with anti-framing headers is advisable before handling confidential data.
- **Supply chain.** The local pre-release scan covered 23 reachable commits, 382 Git objects, 110 indexed files, 110 working files and 13 release artifacts including the preserved snapshot. No matching secret pattern was found. The clean build has 12 artifacts because the live snapshot is absent. The scan excludes ignored private files, installed dependencies and unreachable history. The lockfile and registry advisory review are separate controls. None of these checks is a security certification.
- **Operations.** The [verification workflow](../.github/workflows/verify.yml) pins its actions, uses read-only contents access, retains no checkout credential and has no deploy step. Administrative Actions settings could not be inspected with the available permissions. No paid services were enabled. Monitoring relies on the deployment result, scheduled collection report, freshness warning and manual checks. [Recovery instructions](../SECURITY.md#monitoring-and-rollback) preserve the feed while reverting a bad app build. No live rollback was attempted.

## Readiness and next decisions

| Area | Assessment | Evidence and remaining work |
|---|---|---|
| Functionality | Ready for pilot | 168 browser actions passed. Real employers own availability, eligibility and submission. |
| Reliability | Ready with limitations | Timeouts, expiry, reload and conflict recovery passed. Check the next unattended run and retain local backups. |
| Security | Ready with limitations | Defensive checks passed for a public, account-free board. Shared-origin storage and exported JSON remain unencrypted. |
| Performance | Ready with limitations | Median lab LCP and CLS met the stated targets. Follow up desktop timing variance and collect representative device measurements. Field INP is unknown. |
| UI and UX | Ready for pilot | Search state, safe cancellation, focus, loading and recovery behavior improved. The design retains Overlap’s layout, brand and light theme. |
| Accessibility | Ready with limitations | Automated checks, navigation and narrow widths passed. Verify screen readers, large text, high contrast and real touch devices. |
| Maintainability | Ready for pilot | Modular backup and recovery code, repeatable browser harness, contract tests and build checks. Keep source rules and the alert thresholds under review. |
| Production readiness | Ready with limitations | Appropriate for a public student pilot with public listings and local-only personal data. No service-level guarantee or remote recovery. |

**Recommendation — READY WITH LIMITATIONS** for a public student pilot. The priority follow-ups are physical installation and accessibility checks, the first scheduled refresh with the revised rules, and profiling desktop responsiveness under stable conditions. Before adding sensitive accounts or commercial services, isolate the origin, define privacy and retention controls and agree on monitoring that excludes résumé text and application data.

**Manual verification.** On an iPhone with Safari and an Android device with Chrome, install from [the guide](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#install), open Discover online, relaunch offline, then reconnect. Check the saved list in the installed app. Try the exported HTML from disk in a browser that permits local files. Test a keyboard and screen reader through search, saving, cancelling removal and restoring a disposable backup. Use only test data. Keep a private export before clearing browser storage.

## GitHub release record

| Component | Evidence |
|---|---|
| Version 0.2.0 | [Source e70d35b](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/e70d35bcfdecf2cc407980ed8810589fd3db62b7) on `feat/overlap-first-project`. The default workflow branch is unchanged. |
| Verification | [Workflow f7a368c](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/f7a368c6fe01a3a2f7bf15015b204e842ac30f05) passed [GitHub Actions 52074449495](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52074449495), including the clean installation, Chromium, dependency audit and regenerated download comparison. |
| Weekly collector | Tested 74 Node checks in a new single-branch clone at e70d35b without installing packages. Updated only the revision in the existing task and read it back. The next scheduled check is Monday 28 December 2026 at 08:00 Sydney time. It has not yet run unattended. |
| Public app | [Pages commit a2d8575](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/a2d85750aa5fb9cb1de6a0822d6ddf24bdf6875c) updated only `index.html` and `sw.js`. [Deployment 52074722525](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52074722525) succeeded. |

### Live verification after deployment

All nine public requests returned bytes identical to the tested release. These covered the [root](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/), explicit index, worker, manifest, all four icons and the existing [public snapshot](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/internships.json). The snapshot and its check date were unchanged. The browser observed HSTS with a 31,556,952-second max age and wildcard CORS on public HTML. The sandboxed Chromium profile could not validate the certificate. A separate browser run with normal certificate verification succeeded.

Fresh Chromium sessions at 1,440 and 390 CSS pixels opened [Australia](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) over HTTPS and matched the tested HTML. Both showed 106 Australian roles, including 34 with Python in the excerpt. Both restored page two after Back, saved the correct source, kept an unsubmitted edit out of storage, matched the JSON backup to the saved record, reloaded offline with the record intact, displayed cached jobs and reconnected. There were no observed page or console errors or unexpected requests. The disposable profiles made only public project GET requests. No employer link was followed or application submitted.
