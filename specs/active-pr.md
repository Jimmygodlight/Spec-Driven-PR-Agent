# PR Spec

**Weekly internship discovery** on `feat/overlap-first-project` after `16db2a2`. The owner requested ongoing live weekly updates to the existing GitHub Pages app. Keep the workflow default untouched. The [planner spec](planner.md) preserves the initial requirements and checks.

## Context & Goal

Help students find actual internships on public employer boards and use the existing private planner. A scheduled Codex agent runs the collector, audits the public results, and publishes only the validated data file on the existing Pages branch. The planner stays deterministic. No student records are needed to discover openings.

Release 0.3.1 focused on defensive checks for untrusted content, local recovery, browser isolation and publication. Preserve current users, the published job data and the weekly timetable. No changes to accounts or DNS.

The 0.3.2 privacy release gives students a public, readable account of data collection and control before they save anything. Preserve ordinary searches, offline access, existing data and release security controls.

The 0.3.3 review covers the existing website end to end. Improve practical student workflows without changing network access, dependency versions, shared data schemas, public job data, scheduled publication or any existing saved records. Preserve the current static website, portable planner, palette and privacy guarantees.

## Acceptance Criteria

- [x] AC1. Fetch public Greenhouse, Ashby and SmartRecruiters board APIs. Identify internships and co-ops, exclude obvious staff roles, expired deadlines, unlisted and malformed entries. Preserve distinct employer identifiers, dates, locations, brief plain-text excerpts and trustworthy application links. No inferred requirements or invented dates.
- [x] AC2. Validate snapshots at collection and in the browser. Rebuild from successfully checked boards, remove disappeared roles, disclose partial coverage, refuse failed or implausibly empty results and keep the last public snapshot on failure. Hide expired roles between refreshes. Flag stale data and handle missing data without disrupting planning.
- [x] AC3. Provide a prominent direct link to Discover, keyword, city, skill and country filters with Worldwide as the default and priority for the US and Australia, posting dates, employer links, result counts and mobile-friendly navigation. Show freshness and explain weekly limits. Support long-lived tabs and a manual reload. Keep the example clearly separate.
- [x] AC4. Save to My search with review of matched skills and a recoverable source link. Prevent duplicate saves and retain distinct location variants. Preserve existing v1 records, manual editing, role removal and evidence. Local user input never travels with feed requests.
- [x] AC5. Cover ingestion, privacy, validation, time boundaries, partial failures, saved data and interactions with automated tests. Verify live desktop and mobile journeys and production packaging. Keep the offline planner usable.
- [x] AC6. Publish reviewed app and first snapshot on GitHub Pages, activate one weekly Codex task, document its scope and confirm scheduling. The only recurring write authorized by this request is `internships.json` on `gh-pages` in Jimmygodlight/Spec-Driven-PR-Agent. Never force a push, change the default branch or create or merge a PR.
- [x] AC7. Publish a dated progress diary linked from the project README. Ground milestones in test logs and releases, and reproduce the Sydney and Excel filter result against the published snapshot. Leave the live app, feed and schedule unchanged.

### Expansion after the first release

- [x] AC8. Expand live coverage, especially internships in Australia and the U.S. Inspect public employer APIs and validate new hosts, job IDs, role types, dates and duplicates. Preserve the existing boards and publishing safeguards. Keep worldwide available.
- [x] AC9. Match known Greater Sydney suburbs and other supported metro areas. Retain the original location and avoid similarly named overseas cities. Show actionable alternatives with counts for empty searches. Place a short message for IT students and graduates targeting Australia and the U.S. under the Discover headline.
- [x] AC10. Search more IT skills using the available full posting text and preserve supporting words in excerpts. Keep the four project skills and existing student records compatible. No unsupported Excel matches from generic office experience.
- [x] AC11. Verify coverage against the public release and verify search, saving and the headline on desktop and mobile. Publish the reviewed expansion on the existing source branch and Pages site, update the weekly task to the tested collector revision, and document evidence and remaining gaps.

### Australian early-career roles

- [x] AC12. Expand from the 17 Australian internships with verifiable Australian tech opportunities for students and new graduates. Include internships and clearly labelled graduate and junior or trainee roles. Use public data, retain links, disambiguate job sources, exclude senior staff and expired or speculative roles. Keep the existing worldwide feed and protect Australian coverage in the weekly checks.
- [x] AC13. Make the broader scope clear on Discover. Separate job types with a filter and visible labels, show accurate counts and preserve location, search and skill filters, one-click alternatives, employer links, local saving and existing planner records. Support a direct link into Australian results.
- [x] AC14. Validate the combined feed, filters and publication safeguards with automated tests. Exercise the desktop and phone workflows. Publish to the existing app, point the same weekly task at the verified revision and record coverage and limits in the diary.

### Installable Overlap app

- [x] AC15. Publish an installable progressive web app to the existing GitHub Pages address. Provide a standards-based manifest, standalone launch, recognizable home-screen icons, app shortcuts and a visible install action with device-appropriate instructions. Keep the existing routes and browser use.
- [x] AC16. After a successful online visit, reopen the app offline, use the local planner and consult the most recent validated public listings with a clear connection or cached status. Maintain the expiration rules. Prefer live data on reconnect. Do not cache private notes, arbitrary requests or application destinations. Keep the single-file planner functional.
- [x] AC17. Make installed phone navigation easy to reach and account for device safe areas. Exercise phone and desktop layouts, install affordances, offline launch, saved roles and live updates. Check production packaging and the deployed manifest and service worker. Push to the existing source and Pages branches, preserve the public feed and schedule, and record the release.

### Numbered result pages

- [x] AC18. Replace “Show more” with numbered pages of 12 roles in Discover. Show the current page, direct page selection and previous and next buttons. Keep them within reach beside the list on wide screens and in a compact row on narrow screens. Hide paging when there is at most one page.
- [x] AC19. Switch to the start of the chosen page without losing filters, ordering or saved states. Return to page one for filter and sort changes. Clamp the page when listings expire or refresh. Support keyboard use, screen reader labels, offline browsing and the installed phone layout. Verify, publish and record the update without changing the job feed.

### Student job search and application tracker

- [x] AC20. Let students pick skills or detect them from pasted résumé text on device. Save only the selected skills. Show which posting skills match, order by overlap, filter for matches and never imply an eligibility or hiring prediction.
- [x] AC21. Make employers, fields and in-demand skills browsable from the real filtered jobs. Show counts and let students drill into the matching roles. Offer a focused one-role-at-a-time review with skip, back, verified employer link and reviewed saves. Preserve numbered browsing and offline use.
- [x] AC22. Turn My roles into a searchable, filterable tracker with Saved, Applied, Interview, Offer and Closed stages, counts, date sorting, deadline labels, notes, stage history and a manual Consider, Unsure or Exclude decision. Import known closing dates on save. Only Saved roles still open and set to Consider drive Plan. Preserve all evidence, links and editable postings.
- [x] AC23. Keep existing v1 data and sample isolation. Validate tracker data and selected skills, migrate only on an intentional edit, retain conflict handling and reset controls. Test on desktop and mobile widths including offline. Publish and verify the update without changing the weekly data, sending applications or transmitting private text.

### Launch readiness review · v0.2.0

- [x] AC24. Inventory all routes, controls, dependencies and scheduled processes. Reproduce defects with isolated data. Record each control, expected and observed outcome, coverage and retest.
- [x] AC25. Improve failure recovery, privacy, reliability, performance, keyboard access, responsive layouts and the clarity of saved or temporary state. Protect existing data and preserve the brand.
- [x] AC26. Run a technical pass, rendered control and accessibility pass, then repeat from clean sources and data. Record comparable load and interaction measurements. Add repeatable pre-release checks and read-only CI.
- [x] AC27. Document security, changelog, limitations, rollback and audit evidence. Deploy only a verified build to the previously approved GitHub Pages site, preserve the feed and verify production.

### Website-first job search

- [x] AC28. Help students search from a regular browser. Move optional installation to the footer, retain the direct installation guide and offline support, and make the website logo return to job discovery. Preserve the offline planner home. Keep the existing design and navigation accessible on small screens.
- [x] AC29. Make common typed role types agree with the role tabs. Retain other terms, show the selected type, let a student change it without retyping and preserve a useful path back from zero results. Match short technology terms as real words. Prioritise title matches by default for keyword searches, respect explicit sort choices, and let students jump straight to results on a phone or with Enter. Show a short quote when a match comes from the posting text rather than the visible title or tags. Keep searches local.
- [x] AC30. Offer an optional IT and tech filter using the existing title estimates, keep other fields accessible, and keep visible counts, paging and review consistent. Test real Australian examples against the unchanged public snapshot. Verify the website, update documentation and publish to the existing source and Pages branches. No changes to the weekly task, job data, hosting or storage schema.

### Student search improvements · 0.3.0

- [x] AC31. Match SWE, software engineer, developer and programmer searches in context. Keep literals and named technologies precise. Test typed and filtered versions with real and misleading examples.
- [x] AC32. Add verified Australian employers to the weekly collection. Validate location, source, links, relevance, dates, duplicates, failures and coverage. Publish a reviewed snapshot and keep the weekly schedule using reviewed collector code.
- [x] AC33. Filter work rights and sponsorship information with visible source evidence. Avoid inferring eligibility from silence, nationality, standard legal copy or ambiguous text.
- [x] AC34. Save and revisit searches on this device. Alert the visitor to new postings when the feed changes. Handle untrusted input, disabled storage, partial boards, time changes and deletion safely. No unsolicited messages or external storage.
- [x] AC35. Show a dedicated closing soon view using confirmed deadlines with exact times, correct boundaries and automatic expiry. Keep filtering, other routes, counts and keyboard navigation consistent.
- [x] AC36. Improve site branding, share previews and support a configurable canonical HTTPS origin. Keep the current address active until the owner chooses a domain. Verify a custom root in an isolated build. No domain purchases, DNS, registration or hosting changes.
- [x] AC37. Repeat tests with fixtures, actual data, mobile and desktop browsers and failed services. Verify the production build, document results and release on existing source and Pages branches.

### Security and guardrails · 0.3.1

- [x] AC38. Verify job source links against board and ID on restore and before display. Preserve prior legitimate workspaces and give clear recovery guidance. Keep user evidence separate from job source links.
- [x] AC39. Keep personal data, feed loading and worker setup out of frames. Verify privacy, CSP and resource boundaries in the packaged website and portable planner. Validate any network and cached data before use.
- [x] AC40. Make the scheduled publisher require the exact reviewed snapshot. Enforce publication limits and strict input, block changed data or baseline, and keep dry runs read-only. Keep the weekly task pinned to the reviewed source with the same schedule and limited authority.
- [x] AC41. Check dependencies, leaked secrets, release artifacts, offline and browser flows. Document remaining limits and publish only reviewed changes to existing source and Pages branches.

### Privacy policy and data disclosure · 0.3.2

- [x] AC42. Provide a dated, linkable `#privacy` policy in the website and offline planner. Include processing purposes, résumé text, search terms, local records, backups, IP and hosting logs, off-site destinations, sharing and retention, controls and a safe way to ask questions. No collection or tracking changes.
- [x] AC43. Link from the footer on all main views. Give clear notices before entering information or saving filters, roles, notes, evidence or skills. Keep drafts intact when following a notice and preserve keyboard access.
- [x] AC44. Verify with synthetic inputs and network checks, desktop and phone layouts, offline and direct loads, restore and deletion. Document, release and verify on the existing branches. Never publish user records or contact details without approval.

### Defensive checks for the static site · 0.3.2

- [x] AC45. Reject credential filenames even with unrecognised values in the index and release. Allow a no-network staged check before commit, keep diagnostics redacted and prevent accidental environment credentials in client builds.
- [x] AC46. Enforce the existing read-only public network boundary and inert display text. Add tests for browser capabilities, unsupported routes, local import validation, isolation of user data and text handling. Keep existing URLs, forms, offline access and controls working.
- [x] AC47. Explain which of the 14 requested safeguards apply today, which services are absent and the controls needed before expanding. Verify against the local build, review the publication and preserve the job data.

### Website review and student workflows · 0.3.3

- [x] AC48. Verify Discover, saved searches, skills, directories, paging and review. When no roles match, use the real matching logic to offer useful, accurately counted ways to loosen filters. Keep unrelated criteria intact and handle a combination of constraints.
- [x] AC49. Verify My roles, editing, notes and stage transitions. Provide an actionable approaching-deadline view of saved roles with reliable local date handling and useful empty states.
- [x] AC50. Verify Plan, project details and Evidence. Make it clear which skills across eligible target roles are covered by work examples, and let a student act on a gap. Keep examples and personal data separate.
- [x] AC51. Check cross-page navigation, keyboard focus, form behaviour, privacy, reset, backup, install and offline use. Address verified issues, preserve local sessions, and protect against regressions. Run build and release gates and document results.

Use existing folders and public interfaces. The four existing workspace tabs, route hashes, existing integrations, workspace key, sample isolation, posting IDs, feed v1, workspace v1/v2 and backup format remain unchanged. No new environment variables, endpoints or third-party libraries. Use only derived data and transient React state for new controls. No direct storage access from views. Styling belongs to the owning feature. Workers run focused checks and leave packaging, browser suites, documentation, integration and publication to the lead.

For AC51, Discover calls `showSaved(id: string)` with the clicked saved role's existing ID. The lead passes a transient optional `targetRoleId?: string` through Contents to Tracker. Focus and scroll the matching article on arrival in My roles. Do not put IDs into URLs, DOM attributes or storage. All other public component contracts stay the same.

### Broader internship search and upcoming programs · 0.4.0

- [x] AC52. Include all 500 ranked positions each from a dated US Fortune 500, Fortune Global 500 and Australian companies by market value. Attribute the lists. Provide searchable coverage even with no postings. Distinguish available jobs, checked employers, missing sources and external research links. Never claim automatic coverage from a directory.
- [x] AC53. Add actual public employer boards. Retain the previous feed contract, bounded fetches, verified posting links, no secrets, location and stage accuracy, freshness and publication checks. Preserve Australia and US search and saved records.
- [x] AC54. Provide a discoverable upcoming programs section for internships, placements and graduate intakes by year. Distinguish future starts already recruiting from planned programs. Use explicit year evidence and source links, hide outdated dates, avoid inferring recruitment windows.
- [x] AC55. Verify ranking integrity, postings, search and mobile and desktop operation, run the gates, update documentation, deploy the site and use the reviewed publisher for the wider feed. Keep weekly updates aligned.

Use the existing src, scripts, tests and docs folders. Shared rankings contract in src/{fortune,australia500}.ts exports us500 and global500 (fortune) and au500 (Australia), each a plain object { label: string, asOf: string, source: string, names: string[] } with names in rank order, index zero is first. Production ingestion stays server-side. No API keys, new dependencies, accounts or personal data. Keep the v1 feed. Lead alone integrates, runs release checks and publishes.

### 0.4.1 · Weekly discovery and more Australian opportunities

- [x] AC56. Expand verified sources in Australia and the U.S. Keep scope, employer identity, evidence, expiry and cost safeguards. Separate program notices from available jobs.
- [x] AC57. Make weekly changes useful on Discover, distinguish posting dates from additions and communicate timing and delays accurately. Preserve privacy, saved searches, small screens and offline use.
- [x] AC58. Test the real collection and browser experience. Release the reviewed feed and site, confirm the existing Monday schedule follows this version and keep weekly publication limited to internships.json.

## Target Files

The architect maintains the three current specs plus `specs/planner.md`. Original workflow files and skills stay unchanged.

### Production Files

0.4.1 exclusive ownership. Existing folders and Node 24. Keep v1 records, provider metadata and adapter signatures compatible. The integration lead owns shared interfaces and deployment. Helpers never publish.

- Australian sources worker owns scripts/australia.mjs and scripts/au-extra.mjs, with the existing public APIs and staging rules.
- Employer worker owns src/workdayBoards.ts, scripts/workday.mjs and scripts/workday-extra.mjs. Use the existing board(company, host, site) registration and validated public job fields.
- Calendar worker owns src/programs.ts and docs/programs.md. Keep the Program interface, intakeYears and announcements exports and automatic retirement.
- Lead owns src/boards.ts, src/feed.ts, src/locations.ts, src/Discover.tsx, src/discover.css, src/DirectoryView.tsx, src/directory.ts, src/directory.css, src/explore.ts, src/Watchlist.tsx, src/weekly.ts, scripts/publish-feed.mjs (additional comparison check only), src/Privacy.tsx, src/App.tsx, src/offlineFeed.ts, src/styles.css, src/savedSearches.ts, scripts/refresh.mjs, scripts/sources.mjs, scripts/check-release.mjs, scripts/site.mjs, scripts/standalone.mjs, package.json, package-lock.json, public/sw.js, public/internships.json (ignored), docs/index.html, docs/controls.md, README.md, SECURITY.md, CHANGELOG.md, PROGRESS.md and three active specs. Pages only receives reviewed build output and the separately validated data file.


0.4.0 exclusive ownership

- Fortune worker owns src/fortune.ts, scripts/fortune.mjs, docs/fortune.md and scripts/jpmorgan.mjs.
- Australia worker owns src/australia500.ts, scripts/australia500.mjs, docs/australia500.md.
- Direct sources worker owns scripts/workday.mjs, scripts/workday-extra.mjs and src/workdayBoards.ts. The latter exports workdayBoards, a plain Record with board IDs as keys and values of shape {company: string, host: string, site: string}. Lead adds these to src/boards.ts.
- Lead owns tsconfig.json, scripts/australia.mjs, src/boards.ts, src/Discover.tsx, src/discover.css, src/DirectoryView.tsx, src/directory.css, src/directory.ts, src/programs.ts, src/App.tsx, src/feed.ts, src/locations.ts, src/offlineFeed.ts, src/Privacy.tsx, src/styles.css, src/SearchTools.tsx, src/explore.css, public/internships.json, public/sw.js, scripts/refresh.mjs, scripts/site.mjs, scripts/standalone.mjs, scripts/check-release.mjs, scripts/sources.mjs, scripts/publish-feed.mjs, scripts/amazon.mjs, package.json, package-lock.json, README.md, SECURITY.md, CHANGELOG.md, PROGRESS.md, docs/controls.md, docs/index.html and the three active specs. Only tested generated site files and the reviewed feed go to Pages.


0.3.3 exclusive ownership

- Discover worker owns `src/Discover.tsx`, `src/discover.css`, `src/feed.ts`, `src/savedSearches.ts`, `src/explore.ts`, `src/SearchTools.tsx`, `src/explore.css`, `src/Watchlist.tsx`, `src/watch.css`.
- Tracker worker owns `src/Tracker.tsx`, `src/tracker.css`.
- Plan and Evidence worker owns `src/Views.tsx`, `src/plan.css`, `src/ranking.ts`, `src/Dialogs.tsx`.
- Lead owns `src/App.tsx`, `src/styles.css`, `src/Privacy.tsx`, `src/privacy.css`, `src/Backup.tsx`, `src/backup.css`, `src/useWorkspace.ts`, `src/InstallApp.tsx`, `src/install.css`, `src/Recovery.tsx`, `package.json`, `package-lock.json`, `docs/index.html`, `README.md`, `CHANGELOG.md`, `PROGRESS.md`, `docs/controls.md` and the three active specs. Only the generated `index.html` and `sw.js` may change on gh-pages for the app release.

For AC45–47 allow `vite.config.mjs`, `.githooks/pre-commit`, `.gitignore`, `scripts/check-release.mjs`, `scripts/standalone.mjs`, `src/main.tsx`, `src/App.tsx`, `src/model.ts`, `src/storage.ts`, `src/Backup.tsx`, `src/offlineFeed.ts`, `src/Privacy.tsx`, `src/discover.css`, `src/Discover.tsx`, `public/sw.js`, `index.html`, `SECURITY.md`, `README.md` and the privacy release targets below.

Privacy release targets `src/Privacy.tsx`, `src/privacy.css`, `src/main.tsx`, `src/App.tsx`, `src/Dialogs.tsx`, `src/Discover.tsx`, `src/SearchTools.tsx`, `src/Tracker.tsx`, `src/Watchlist.tsx`, `src/Backup.tsx`, `src/styles.css`, `src/explore.css`, `src/discover.css`, `src/Recovery.tsx`, `package.json`, `package-lock.json`, `docs/index.html`, `SECURITY.md`, `README.md`, `CHANGELOG.md`, `PROGRESS.md`. Default branch may link the policy in `README.md`. Publish only built `index.html` and `sw.js` on Pages. No custom domain, analytics, ads, new storage or feed updates.

Security work may update `src/main.tsx`, `src/storage.ts`, `src/model.ts`, `src/workspace.ts`, `src/useWorkspace.ts`, `src/boards.ts`, `src/Backup.tsx`, `src/Tracker.tsx`, `src/Views.tsx`, `src/Dialogs.tsx`, `src/offlineFeed.ts`, `public/sw.js`, `index.html`, `scripts/publish-feed.mjs`, `scripts/standalone.mjs`, `scripts/check-release.mjs`, `package.json`, `package-lock.json`, `docs/index.html`, `SECURITY.md`, `README.md`, `CHANGELOG.md`, `PROGRESS.md`. The public deployment may replace the verified HTML and matching worker. No applications, user records or listing changes.

For 0.3.0 also allow `src/eligibility.ts`, `scripts/au-extra.mjs`, `src/savedSearches.ts`, `src/Watchlist.tsx`, `src/watch.css`, `scripts/site.mjs`, `public/preview.png`, and a reviewed `internships.json`, preview and icons on the Pages branch. Preserve the earlier snapshot until publication gates pass.

Additional release targets: `package-lock.json`, `SECURITY.md`, `CHANGELOG.md`, `docs/release-audit.md`, `docs/controls.md`, `.github/workflows/verify.yml`, `src/main.tsx`, `src/Artwork.tsx`, `src/catalog.ts`, `src/sample.ts`, `scripts/check-release.mjs`, `src/Recovery.tsx`, `src/Backup.tsx`, `src/backup.css`, `.gitignore`. The existing UI, storage, discovery, ingestion and release files listed below remain in scope.

- `.gitignore`
- `README.md`
- `PROGRESS.md`
- `package.json`
- `tsconfig.json`
- `scripts/standalone.mjs`
- `scripts/icons.mjs`
- `public/app.webmanifest`
- `public/sw.js`
- `public/icons/overlap-192.png`
- `public/icons/overlap-512.png`
- `public/icons/overlap-maskable.png`
- `public/icons/apple-touch-icon.png`
- `src/main.tsx`
- `src/InstallApp.tsx`
- `src/install.css`
- `src/offlineFeed.ts`
- `scripts/refresh.mjs`
- `scripts/publish-feed.mjs`
- `src/boards.ts`
- `src/feed.ts`
- `src/locations.ts`
- `src/searchSkills.ts`
- `scripts/sources.mjs`
- `scripts/amazon.mjs`
- `scripts/australia.mjs`
- `scripts/tiktok.mjs`
- `scripts/workable.mjs`
- `index.html`
- `scripts/workday.mjs`
- `scripts/wtw.mjs`
- `src/Discover.tsx`
- `src/SearchTools.tsx`
- `src/explore.css`
- `src/explore.ts`
- `src/Tracker.tsx`
- `src/tracker.css`
- `src/ranking.ts`
- `src/discover.css`
- `src/App.tsx`
- `src/Dialogs.tsx`
- `src/Views.tsx`
- `src/useWorkspace.ts`
- `src/model.ts`
- `src/storage.ts`
- `src/workspace.ts`
- `src/styles.css`
- `docs/index.html`
- `docs/discover.png`
- `public/internships.json` (local generated data, ignored)
- Pages branch only: `index.html`, `app.webmanifest`, `sw.js`, `icons/*.png` for the installable release. Keep `internships.json`, `.nojekyll` and `preview.png` intact.

### Test Files

0.4.1 ownership. Australian sources worker has tests/australia.test.mjs and tests/au-extra.test.mjs. Employer worker has tests/workday.test.mjs and tests/workday-extra.test.mjs. Calendar worker has tests/programs.test.ts. Lead has tests/weekly.test.ts, tests/refresh.test.mjs, tests/expansion.test.mjs, tests/feed.test.ts, tests/savedSearches.test.ts, tests/architecture.test.ts, tests/discover.test.tsx, tests/student.test.tsx, tests/directory.test.ts, tests/explore-ui.test.tsx, tests/browser/*.mjs, tests/security.test.ts, tests/site.test.mjs, tests/service-worker.test.mjs, tests/publish-feed.test.mjs, tests/offline-feed.test.ts and tests/release.test.mjs.


0.4.0 ownership. Fortune owns tests/fortune.test.mjs and tests/jpmorgan.test.mjs, Australia owns tests/australia500.test.mjs, direct sources owns tests/workday.test.mjs and tests/workday-extra.test.mjs. Lead owns tests/directory.test.ts, tests/programs.test.ts, tests/directory.test.tsx, tests/browser/*.mjs, tests/refresh.test.mjs, tests/expansion.test.mjs, tests/architecture.test.ts, tests/site.test.mjs, tests/security.test.ts, tests/publish-feed.test.mjs, tests/amazon.test.mjs, tests/feed.test.ts, tests/discover.test.tsx, tests/explore-ui.test.tsx, tests/au-extra.test.mjs, tests/australia.test.mjs, tests/sources.test.mjs, tests/tiktok.test.mjs, tests/service-worker.test.mjs, tests/offline-feed.test.ts and tests/release.test.mjs.


0.3.3 exclusive test ownership

- Discover owns `tests/discover.test.tsx`, `tests/explore-ui.test.tsx`, `tests/student.test.tsx`, `tests/feed.test.ts`, `tests/savedSearches.test.ts`, `tests/explore.test.ts`.
- Tracker owns `tests/track.test.tsx`.
- Plan and Evidence owns `tests/app.test.tsx` and `tests/ranking.test.ts`.
- Lead owns `tests/browser/*.mjs` including `tests/browser/journeys.mjs`, `tests/app-install.test.tsx` and `tests/workspace.test.ts`.

For AC45–47 allow `tests/site.test.mjs`, `tests/release.test.mjs`, `tests/architecture.test.ts`, `tests/security.test.ts`, `tests/storage.test.ts`, `tests/browser/security.mjs`, `tests/browser/privacy.mjs`, `tests/browser/backup.mjs` and the existing security tests listed below.

Privacy checks cover `tests/browser/discover.mjs`, `tests/browser/run.mjs`, `tests/browser/privacy.mjs`, `tests/browser/platform.mjs`, `tests/browser/accessibility.mjs`, `tests/browser/security.mjs`, `tests/app.test.tsx`, `tests/explore-ui.test.tsx`, `tests/track.test.tsx`.

Security checks cover `tests/storage.test.ts`, `tests/workspace.test.ts`, `tests/architecture.test.ts`, `tests/track.test.tsx`, `tests/security.test.ts`, `tests/feed.test.ts`, `tests/offline-feed.test.ts`, `tests/service-worker.test.mjs`, `tests/release.test.mjs`, `tests/publish-feed.test.mjs`, `tests/browser/{backup,platform,run,security}.mjs`.

- `tests/eligibility.test.ts`, `tests/au-extra.test.mjs`, `tests/savedSearches.test.ts`, `tests/student.test.tsx`, `tests/browser/student.mjs`, `tests/site.test.mjs`

- `tests/browser/{run,discover,planner,platform,fixtures,performance,accessibility,outages,backup}.mjs` and `tests/release.test.mjs`
- `tests/recovery.test.tsx`, `tests/sources.test.mjs`, `tests/security.test.ts`

- `tests/ranking.test.ts`
- `tests/track.test.tsx`
- `tests/explore-ui.test.tsx`
- `tests/explore.test.ts`
- `tests/app-install.test.tsx`
- `tests/service-worker.test.mjs`
- `tests/offline-feed.test.ts`
- `tests/refresh.test.mjs`
- `tests/publish-feed.test.mjs`
- `tests/feed.test.ts`
- `tests/expansion.test.mjs`
- `tests/workday.test.mjs`
- `tests/australia.test.mjs`
- `tests/tiktok.test.mjs`
- `tests/early-career.test.mjs`
- `tests/amazon.test.mjs`
- `tests/workable.test.mjs`
- `tests/architecture.test.ts`
- `tests/wtw.test.mjs`
- `tests/discover.test.tsx`
- `tests/app.test.tsx`
- `tests/storage.test.ts`
- `tests/workspace.test.ts`

## Out of Scope

Accounts, paid API calls, credentials in the app, scraping private content, emailing employers, automatic applications, remote storage of personal data, generating fake jobs or modifying workflow code. The only default branch change in 0.3.2 is the privacy link and disclosure in the existing `README.md`. No claim of complete coverage or second-by-second status.

## Findings

- AC56–58. Source e218365 and public release 3ab0257 have 125 checked boards and 39 Australian internships. The existing Monday 08:00 Australia/Sydney task uses a reviewed source commit and a single-file publisher. Keep its authority and cadence intact.


- AC52–55. The 72-board snapshot held 487 internships. A coverage gap is different from zero visible vacancies. The Fortune lists share 139 names. The Australian benchmark uses listed issuers by market value, including overseas issuers. A graduation year in a Twitch posting does not identify the intake. Keep eligibility, application periods and intake years distinct.

- AC48–51. Baseline 4cccaa1 matches the existing website build. Discover offers some single-field suggestions that operate on an already narrowed list. Tracker offers stage and review filters but no dedicated urgent queue. Evidence has no summary of skills required by open roles. Review all workflows together, including modal return, session persistence and accessibility.

- AC45–47. The site has no accounts, administrator interface, cart, payment processing, login codes, model endpoints, photo uploads or database. Untrusted content enters the UI via job listings, form text, local storage and backup JSON. Existing release scans recognise common credentials by value, but should also reject credential files by name and run before a commit.

- AC42–44. Existing notices address some local storage and résumé behaviour but omit a standalone privacy policy. The only website requests are site assets, the job snapshot and checks for updates. Local data is stored in `overlap:v1`. Personal backups are unencrypted. GitHub Pages hosts the public site and external employers handle their own applications.

- AC38–41. The backup validator checks HTTPS independently of the job board. The entry point starts the app in frames. The publisher re-reads the candidate and live branch at publication without binding those reads to the preflight review.

- AC28–30. The site already works in a browser. Install app occupies a prominent header slot and the logo goes to Plan. The Australian feed returns zero for “software internship” but eight using the equivalent type tab, and short terms such as AI match inside ordinary words.

- The clean branch at `16db2a2` contains the local planner. The public site at `83b7899` is an HTML snapshot with connect-src disabled. Only allow same-origin retrieval for the static feed. The original workflow branch at `364f191` is still the default.
- The current planner processes four skills and stores a strict v1 schema. Use a job-specific source identifier and preserve it through edits. Public board APIs support stable posting IDs. Individual postings can close before the next weekly update.
- Read-only API probes found published roles across multiple countries. Use a scheduled Codex task so refreshes work independently of user traffic and require no workflow on the default branch.

### Expansion baseline

The clean source branch at `b0aae0a` and published snapshot `3d9789d` contained 209 postings from 28 checked boards. Australia matched seven, a literal Sydney search matched one and Sydney plus Excel matched none. Suburb-only addresses and a three-sentence excerpt limit lost useful matches. The weekly task used the original `645bf1d` collector.

### Australian search baseline

The published snapshot `3de3b2c` has 466 openings, including 17 Australian internships. The source revision `9774c75` excludes other paths into IT at collection time. The planner stores a job ID, title, excerpt and source separately from the public feed. The app and weekly publisher must both accept the previous snapshot during rollout.

### Installability baseline

Source `8b9bd8c` and Pages `399e1e4` ship a self-contained planner and fetch the public feed on Discover. There is no app manifest, install flow or service worker. Production has an inline CSP that needs explicit allowances for same-origin app resources. Keep the reviewed weekly publisher independent of the app shell.

### Discover paging baseline

The published app at `0cf799a` appends up to 12 more results on each click at the bottom of the list. A student cannot skip ahead or return to an earlier page. The validated feed already includes all matching jobs. Page changes can be local and never need a network request. This update targets `src/Discover.tsx`, `src/discover.css`, `tests/discover.test.tsx`, the portable build, README and progress diary. Publish just the rebuilt HTML and fingerprinted worker to Pages.

### Student job search baseline

Source `1087668` stores v1 roles and evidence. The public list already supplies job IDs, employer, title, deadline and excerpt. Use those for local matching and a tracker. Sprout presents individual jobs and application tracking. Internship.sg offers employer, category and skill discovery. There is no reliable pay field or authenticated application service in this project.

## Verification

- The first 19 boards had no Australian postings. Adding nine employers and the SmartRecruiters Australia adapter expanded the checked set to 28 boards. A nominally active job with a July closing date was excluded. ISO deadlines are shown in UTC with a date and time.
- `npm run refresh` produced 209 distinct employer links across 28 healthy boards. Checked the 141 U.S. and seven Australian results against the supplied location text. A role can appear under several countries. Unknown locations remain visible worldwide. Public link spot checks returned HTTP 200 for 12 employers including Bosch Group and IMC Trading.
- `npm run lint`, `npm run typecheck`, `npm run build:standalone` and `npm test` exited 0. The 104 tests include 70 unit and architecture checks, 15 Node tests for ingestion and publication, and 19 jsdom integration tests. The first combined runs exposed an outdated navigation expectation, a missing space in an accessible button name, and long tests running past five seconds. The tests now explicitly verify the restored page, controls have readable names, and the UI test timeout accommodates the slower combined run.
- Chromium passed at 390 and 1280 pixels on a local server with the GitHub project path. Checked country, city, recent, skill and keyword filters, deadline sorting, pagination, draft cancellation, saving, reloading, original links, planner integration and absence of unexpected requests. Also checked widths from 320 to 1280 pixels. The standalone document passed both planner journeys in an offline browser with the HTML supplied as the only response.
- Read-only review found no blocking issues. The reviewer recommended showing exact cutoff times, now included.

- [GitHub Pages release](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51754101247) succeeded at `3d9789d`. The public HTML and JSON returned HTTP 200 over HTTPS and matched the verified local files byte for byte. Both Chromium journeys passed against the live site, including U.S. and Australian coverage, review, saving, source links and reload.
- A separate clean checkout of `645bf1d` passed the 15 dependency-free Node tests, fetched 209 internships from all 28 boards and passed `node scripts/publish-feed.mjs`. This read-only preflight reported zero additions, zero removals and zero missing boards. The release itself used a normal Git push. The first unattended update is still pending.
- The weekly Codex task is enabled for Monday mornings in Australia/Sydney. Its first run is scheduled for December 28, 2026. It targets only the public feed on the Pages branch. No PR, merge or default branch change was made.

- AC7. Checked [the progress diary](../PROGRESS.md) against the two successful Pages runs and the recorded test results. The live JSON matched `3d9789d:internships.json` byte for byte. Running the app’s filter functions on that snapshot returned one Sydney role, zero Sydney and Excel matches, zero Australian Excel matches and eleven Excel matches worldwide. Verified the local Markdown paths, section anchors and pinned Git objects. This documentation change leaves application code, deployed data and the schedule unchanged.

### Discovery expansion · 25 December 2026

- AC8. `npm run refresh` checked 56 of 56 boards and produced 466 distinct job URLs across 50 employers. Each URL passed the client validation rules. `node scripts/publish-feed.mjs` compared the candidate with the public release, finding 257 additions, no removals and no missing boards. The AU count rose from 7 to 17 and the U.S. count from 141 to 347. The UQ excerpt includes the employer's eligibility restriction.
- AC9. Chromium at 1280 and 390 pixels verified the audience line and all 19 skills. Sydney and Greater Sydney each returned 11 listings including Marsden Park and Kings Park. Sydney with Excel returned zero. Removing Excel showed 11 results and clearing the city kept all 31 Excel results. A Sydney search for Cybersecurity found the PayPal posting and saved it with the employer URL.
- AC10. The review caught an Excel verb, missing location aliases, incomplete Greater Sydney searches and duplicate detection based on short excerpts. Corrected all four and reran checks. The 19 filters use evidence retained from the available source text. Project exercises still use four confirmed skills.
- AC11 local checks. `npm run lint`, `npm run typecheck`, `npm run build:standalone` and `npm test` passed. 73 Vitest unit tests, 32 Node ingestion and publication tests and 20 integration tests passed. The local project path passed search, paging, deadline sorting, privacy, saving and reload at desktop and phone widths. The layout stayed within the viewport at 320, 390, 530, 768, 850, 862, 1024 and 1280 pixels. Both offline planner journeys passed.
- AC11 live checks. [Pages deployment](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51756994246) succeeded at `3de3b2c`. The live HTML and feed matched the tested build byte for byte. Chromium verified the headline, both empty-result actions, PayPal save, paging, filters, dates, source link after reload and privacy at 390 and 1280 pixels on the public URL.
- A fresh checkout of `39b1df6` passed `node --test tests/*.test.mjs` (32 checks). `node --use-env-proxy --use-system-ca scripts/refresh.mjs` reproduced 466 openings from 56 boards. `node scripts/publish-feed.mjs` reported zero additions, removals and missing boards. The existing Codex task now targets that revision. Confirmed that it remains enabled for Monday at 08:00 Australia/Sydney, starting 28 December 2026. The first unattended run is pending.

### Australian early-career release · 25 December 2026

- AC12. The expanded check at 10:00 UTC succeeded on 71 of 71 sources. The 555 distinct posting URLs passed validation. `node scripts/publish-feed.mjs` compared the new snapshot against `3de3b2c` and found 89 additions, no removals and no missing sources. Australia rose from 17 to 106 roles. The U.S. held at 347.
- AC13. Checked Australia at 1280 and 390 pixels. Counts were 38 internships, 40 graduate roles, 17 entry-level roles and 11 requiring a year of experience. Confirmed a direct link with existing work, a graduate job save, its original posting after reload, the worldwide switch, ten TikTok internships and no unexpected network requests. Confirmed the layout at nine widths from 320 to 1280. The Sydney filter matched 70 roles including two graduate postings mentioning Excel. The first browser check incorrectly expected a saved role on the first unfiltered page after reload. Reapplying the filters showed it and the correct link. Both offline planner journeys passed.
- AC14 local verification. `npm run lint`, `npm run typecheck`, `npm run build:standalone` and `npm test` passed. The 157 checks cover 75 unit tests, 59 dependency-free ingestion and publisher tests and 23 jsdom integration tests. Review caught overlapping TikTok directory pages, repeated ads under two brands for one Workday requisition and application forms hosted on Prosple. Rechecked each after correcting the adapters.
- AC14 deployment. [Pages run 51767387939](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51767387939) completed successfully for `399e1e4`. The served HTML and feed were byte-identical to the tested versions. Live Chromium checks at 390 and 1280 pixels confirmed 106 Australian results and each category count, the Sydney Excel search, saved posting links, worldwide filters, planner and reload.
- A fresh checkout of `3c52270` passed all 59 Node checks without dependencies. Collection and read-only preflight reproduced all 555 job IDs, including 106 Australian opportunities. No missing boards, additions or removals. The existing scheduled task is enabled at 08:00 on Monday in Australia/Sydney and pins the new source revision. No additional scheduled tasks, PRs or default branch changes.

### Installable app · 25 December 2026

- `npm run lint`, `npm run typecheck`, `npm run build:standalone` and `npm test` passed with 85 unit, 63 Node and 33 integration checks. Covered single-use native prompts, dismissal, platform instructions, cache failures, stale and invalid responses, worker updates, reconnection and returning to the app with a changed connection.
- AC15. Served the release under the Pages project path on localhost. Chromium accepted the manifest without installability errors. The browser derives the correct app ID from the start URL. An explicit relative ID initially resolved to the whole origin, so we removed it. Verified the keyboard, Escape and focus return on the direct install link. Chromium disabled automated system installation with `kWebAppDisabled`. No physical device installation was tested.
- AC16. Loaded 555 roles, filtered to 106 in Australia, saved one, disconnected and reloaded, opened another offline tab and reconnected. Verified role persistence, planner access, the offline notice and the network refresh. Cache Storage contained one validated public feed, the HTML, the manifest and four icons. The portable planner passed offline journeys at 390 and 1280 pixels.
- AC17. Checked the header at 14 widths from 320 to 1280 pixels and simulated standalone mode at 320, 390 and 768 pixels. Exercised all four tabs and checked that the last content cleared the navigation. Search, role types, saved links, planner and network privacy checks passed in the production build.
- AC15–17 production verification. Pushed source `381c0db` and Pages `0cf799a`. [Pages run 51773023557](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51773023557) succeeded. Checked the root, HTML, worker, manifest, icons and feed byte for byte. Chromium verified the live manifest and project ID, service worker control, offline reload and fresh tab, saved role and network refresh after reconnect. Repeated the layout, simulated standalone phone and planner checks. Live counts were 555 worldwide, 106 in Australia and 347 in the U.S. Existing weekly task, published JSON and default branch remained unchanged.

### Numbered Discover pages · 27 December 2026

- AC18. `npm run lint`, `npm run typecheck`, `npm test` and `npm run build:standalone` passed. The 184 checks include 85 unit, 63 Node and 36 integration tests. Added tests for keyboard paging, distinct slices, one-page results, saved jobs, filters, sorting, a jump past skipped numbers and clamping after a shorter refresh.
- AC19 local verification. Chromium exercised the production build at 15 widths from 320 to 1637 pixels. Checked the sticky desktop controls and the horizontal row in a simulated standalone mobile app. Across nine pages all 106 Australian links were distinct. Checked the worldwide page selector, last three roles on page 47, ordering, keyboard jumps, filters, saved state, empty search and offline navigation. Switching pages made no additional feed requests. The install guide, offline restart, reconnect and portable planner also passed.
- AC19 production verification. [GitHub Pages deployment 52068531497](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52068531497) published `19592c4` from source `e41c688`. The live root, HTML, worker and unchanged feed matched the tested files. On the public site the desktop and simulated phone checks again visited all nine Australian pages, found 106 unique links and confirmed that jumps, saved state, keyboard controls and offline paging work. Checked the positioning at all 15 widths.

### Student job search and application tracker · 27 December 2026

- AC20. Exercised the production build in Chromium at 1440, 390 and 320 pixels, with New York and Sydney time zones. Selected four skills from a five-skill pasted sample. The input emptied on detection. Storage held only the four selected skill names and no pasted text. No network requests occurred while scanning, sorting, reviewing or saving. The 54 Australian matches ranked by mention count, with the strongest first. Clearing the profile retained the application.
- AC21. Verified drill-downs to 27 estimated software engineering roles, 24 TikTok roles and 34 Python mentions in the Australian snapshot. Tested button navigation, touch events for skip and save, cancellation, focus return, confirmation and disabled duplicate saves. The earlier pagination check still visited 106 unique Australian listings across nine pages in a desktop and simulated installed mobile browser.
- AC22. Saved the Early Careers IT & Digital Internships role with its local closing date. Marked it Applied, set eligibility to Unsure, recorded a follow-up and verified exclusion from Plan and the updated stage in Discover. Reopened offline, searched notes and checked eligibility. A prior v1 role opened without a write. Changing its stage upgraded the record and preserved the original excerpt and evidence across reload.
- AC23 local verification. Tested the installable build under the Pages subpath. Chromium reported no manifest errors. Verified offline load and reopen, reconnection, mobile standalone navigation and the separate single-file planner at 1280 and 390 pixels. The portable planner test selects a role by name because the tracker now shows newest saves first. Mobile testing used browser emulation.
- Automated verification. `npm run lint`, `npm run typecheck`, `npm run build:standalone` and `npm test` passed with 102 unit, 63 Node and 42 integration checks. The staged paths passed whitespace and secret checks. The release feed matched the previous Pages snapshot byte for byte.
- AC23 production verification. [GitHub Pages run 52070896882](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52070896882) succeeded for Pages `4d18f71` from source `56bce5e`. Compared the public root, HTML, worker, manifest, four icons and job feed byte for byte with the tested build. Repeated the directory, keyword profile, review, stage, notes, privacy, offline and v1 compatibility checks against the public address in isolated Chromium contexts at 1440, 390 and 320 pixels. No employer site was contacted and no application was submitted. The public job feed and weekly schedule were left intact.

### 0.2.0 release review · 27 December 2026

- AC24. Baseline `cca4222` had four main screens. The [ledger](../docs/controls.md) groups equivalent control instances into 26 areas and records the device install gate separately. The [release report](../docs/release-audit.md) documents component boundaries, integration and runtime observations.
- AC25. Reproduced unintended writes on Keep in both forms, a stale confirmation after Back, focus loss on filter changes and a dropped search. Added browser regression checks for each. Confirmed lock stall, large-response and evidence limit regressions with three failing tests before the changes. Verified provider contract failures with controlled responses. Existing roles and evidence remain readable.
- AC26 technical pass. Lint, typecheck, 109 unit, 74 Node and 42 integration tests passed. Registry audit reported zero known vulnerabilities. The release checker scanned 23 reachable commits and built resources before staging the release. The downloadable, hosted and worker hashes are checked independently.
- AC26 rendered pass. Chromium ran all 168 actions. A dropped connection served the cached page, then reconnection fetched the current fixture. Tested 5,000 entries, 417 pages, exact expiry, outdated feeds, quota failures, two tabs and a real 15-second held request. Axe ran 16 scans. Phone and tablet sizes are browser emulations. See the report for controlled faults and manual limitations.

- AC26 clean pass. A timing race in the reload test was fixed by waiting for both loading and completion. Three dedicated reruns passed. A second fresh clone and install from the lockfile passed `npm run verify` with all 225 tests, 168 browser actions, 16 accessibility scans, layout checks and performance probes. All three release files were byte-identical across builds. A separate controlled Sydney midnight check verified the calendar transition in both tracker and planner.
- AC27. [CI](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52074449495) and [Pages](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52074722525) succeeded. Public HTML, worker, feed, manifest and icons matched the release. Live desktop and phone-sized Chromium repeated navigation, save, Keep, export, offline and reconnect checks. The existing Monday task was pinned to `e70d35b` after all 74 Node checks passed without dependencies in a fresh GitHub clone. The next unattended run and physical installation remain unverified. See the [release record](../docs/release-audit.md#github-release-record).

### Website search 0.2.1 · 27 December 2026

- AC28–30. Lint, types, 113 domain tests, 74 Node tests, 44 component tests, build and release checks passed. The Chromium run checked 172 browser actions, 16 accessibility scans and five widths. The Discover and platform suites also passed 94 checks on WebKit 27.2. The registry audit reported zero known vulnerabilities.
- With the original 25 December snapshot on loopback at 320, 390 and 1,440 CSS pixels, “software internship” found the same eight Australian postings as the tab plus “software”. Adding Sydney found six. Tech roles showed 75 of 106 Australian roles. Verified title priority, alternate sorting, highlighted employer text, the mobile jump, page two, Quick review, website home and no additional requests or local writes while filtering. The published dataset and scheduled collector remain separate.

### 0.3.0 verification · 27 December 2026

- Repeated the collector four times. Recovered a large board with an index and bounded detail requests. Broader category checks retained a Sydney role missed by a single index. The release candidate has 572 distinct URLs across 72 boards, 124 Australian roles at 64 employers, 39 Australian internships and 346 U.S. openings. The publication preflight passed.
- Checked Australia with the current feed. Both SWE and developer internship searches in Sydney found five roles. A broader software internship query found seven. Of the Australian roles, 84 had unclear work rights and three had deadlines in the coming week.
- Lint, type checks, dependency audit, release validation, 243 unit tests, 107 Node checks and 48 component tests passed. Chromium recorded 181 passing browser checks, 17 accessibility scans and four screens at five widths. Verified performance, offline recovery, stale and invalid data, storage errors, two-tab conflicts and 5,000 listings.
- Fixed a sort change dropping the new-match restriction and an inaccessible label, then repeated the affected checks and full verification. Repeated the nine student journeys in Chromium, Firefox and WebKit. Ran real-data search, quoting, deadlines, saving, review, reload and backup restore at 320, 390, 1024 and 1440 pixels.
- Built and validated a separate example HTTPS domain, checked the planner link and share metadata, then rebuilt for the existing Pages address. No custom domain is configured.

### 0.3.1 verification · 27 December 2026

- `npm audit --audit-level=low` reported zero known vulnerabilities. `npm run verify` passed lint, type checking, 255 unit tests, 116 dependency-free Node tests, 54 component tests, the packaged build and the release scan. The browser ledger recorded 184 passes, with 17 accessibility scans, four screens at five widths and desktop and phone timing checks.
- New regression tests initially failed on the previous implementation. They now cover unavailable posting links, embedded startup, misleading display controls, partial or invalid UTF-8 responses, unexpected release files, offline cache integrity and changes between review and publication. Repeated `node tests/browser/run.mjs security backup` with WebKit and Firefox. All ten checks passed in each engine.
- Confirmed all 572 currently deployed links match the accepted board and URL rules. An upgrade from the previous Pages release preserved a saved role and a new saved search through an offline reload. Other tabs on the same origin can still access browser storage.
- The publisher refused a replay of the existing snapshot. A separate `node --use-env-proxy --use-system-ca scripts/refresh.mjs` run checked 72 of 72 boards. `node scripts/publish-feed.mjs` accepted the newer candidate with 572 roles, no additions or removals, and produced a review ID. Publication tests used synthetic inputs. The security deployment preserves the previous listing file byte for byte.

### 0.3.2 verification · 27 December 2026

- AC42–44. The direct website and portable policy opened without reading or writing the personal storage key or requesting listings. The form link opened with no opener, preserved a synthetic résumé draft and cleared the input after matching. The website disclosure covers GitHub Pages IP logs. No new collection, credentials or analytics.
- AC45–46. The missing-page test initially failed on a made-up route. Unknown fragments now show a fixed page. Form text resembling markup survived a save and reload as literal text. Restoring a backup rejects duplicate fields and excessive nesting. Disposable repositories verified forced credential additions, staged content and redacted diagnostics. A synthetic prefixed environment value was absent from Vite’s resolved client variables for development and production.
- `npm audit --audit-level=low` reported zero known vulnerabilities. `npm run verify` passed lint, type checks, 259 unit, 120 Node and 54 integration tests, both builds, the release scan, 190 Chromium checks and 19 automated accessibility scans. Five screens were checked at five widths. The privacy test now waits for the first list to finish loading before leaving the page. `BROWSER=webkit node tests/browser/run.mjs security privacy backup` and the Firefox equivalent each passed 16 checks.
- AC47. Repeated policy, search, save, reset, restore and offline reload against the current job file at 320, 390, 1024 and 1440 pixels on loopback. Verified the proposed Pages changes are limited to matching HTML and worker files. The current feed, icons and manifest are byte-identical. See [the security checklist](../SECURITY.md#security-checklist-for-the-current-site). The pre-commit hook is opt-in. GitHub’s separate repository push protection setting could not be confirmed with the available integration.

### 0.3.3 verification · 30 December 2026

- AC48. Empty searches offer up to three changes with counts drawn from the same filters as the result list. Regression checks cover pairs of filters, expired listings and typed role types. Returning from My roles previously lost the new-only alert filter. The test now passes and marking the alert as seen clears the filter.
- AC49. The tracker tests cover today through seven local calendar days ahead, the midnight boundary, deadline order, search, eligibility and application changes. Selecting the older of two saved postings in Discover focuses its own card in My roles.
- AC50. The project and example tests cover role counts, eligibility, gaps and completed examples. Practice data remains separate. A browser check follows a role from Discover to a project and saved evidence.
- AC51. The original phone workflow lost the Australian search after visiting Plan. A regression test now verifies page two, terms, country and listing order across navigation. Reset clears remembered filters. A local upgrade from the previous Pages build preserved the saved role, notes and application history byte for byte through an offline reload.
- `npm audit --audit-level=low` found no known vulnerabilities. `npm run verify` passed lint, type checks, 261 unit, 120 Node and 60 integration tests, both builds, release checks, 197 Chromium checks and 23 automated accessibility scans. Five screens were checked at five widths. Desktop and mobile performance checks passed.
- Checked the unchanged 572-role snapshot on loopback at 320, 390, 1024 and 1440 pixels. Verified search, saved filters, eligibility text, deadlines, export, reset, restore, privacy and offline restart with isolated test records. The [website checklist](../docs/controls.md) explains the limits of this review.
- WebKit 27.2 and Firefox 162.0.1 each passed the 20 checks in `node tests/browser/run.mjs journeys student privacy` with the corresponding `BROWSER` setting.

### 0.4.0 verification · 30 December 2026

- AC52. Verified 500 positions per source, including U.S. ties. The directory uses 190 distinct careers destinations across 250 ranked entries, with a separate public-name search for other employers. In the reviewed snapshot 31 U.S. Fortune 500 entries, 26 Global 500 entries and 5 ASX entries matched checked direct boards. The counts overlap. Partner listings can also appear.
- AC53. Added 35 Workday sources, 17 Greenhouse and Ashby sources, and the JPMorgan campus board. Public job checks sampled all 25 Workday additions with vacancies, the other new providers, Employment Hero and Prosple. Dropped one new Prosple category after its response failed validation. Reran the collector with five additional validated categories. The second snapshot checked 125 of 125 boards with 1,390 distinct posting URLs. Preflight found 827 additions, nine removals and no missing boards. Australia went from 124 to 123 roles, with 39 internships, 43 graduate, 26 entry-level and 15 one-year roles. The U.S. count rose from 346 to 1,109.
- AC54. The calendar has 22 employer announcements and editorial retirement dates. At review, 852 postings named the 2027 cohort and five named the 2028 cohort. Two graduation-year labels were excluded. Only verified listings enter the save flow. Covered the 2027/28 crossover, old cohorts, expired applications and registration-only notices.
- AC55. Lint, typecheck, 267 Vitest unit tests, 138 Node tests, 60 component tests, portable build and release scan passed. No npm advisories. Chromium exercised the new routes, rank 500 on all three lists, outbound search privacy, saving a future role and restoring Australian search state. Corrected accessible link labels and made the policy test target the workspace navigation after adding a second navigation landmark. See [the browser checklist](../docs/controls.md) and the Verify Overlap workflow on the source commit for the full release results. The data-only publisher and weekly cadence stay unchanged.

### 0.4.1 verification · 2 January 2027 in Sydney

- AC56. 45 additional boards, ten dual-country SmartRecruiters checks, four new Australian categories, and 36 notices from 34 source pages. A draft collection omitted a trial board with unsupported paths and a transient Workday outage. We left the incompatible board out of the registry and repeated collection using the final adapters. The new file contains 1,887 distinct, accepted posting URLs from 170 of 170 sources. The publisher counted 585 added IDs and 88 removed. Australia moved from 123 to 128 (39 internships, 44 graduate, 30 entry, 15 one-year). Ten Australian IDs appeared, including a repost. The US count rose from 1,109 to 1,568. Checked all directory records and sampled direct postings, including all 27 added Workday employers. No duplicated URLs. No automatic assertion about work authorization from missing evidence.
- AC57. The CLI attaches a validated comparison to the previous public check. Preflight checks the IDs again against the live branch. Tests cover changed baselines, unknown or repeated IDs, no change, daylight-saving boundaries, rolling deadlines and saved history. The actual candidate passed local Chromium checks at 320, 390 and 1440 pixels, including filtering the ten Australian additions, 585 worldwide additions, program search, all three rankings, saving, offline reload, deletion and private queries.
- AC58. Lint and type checking passed, as did 273 Vitest unit, 152 Node and 62 integration tests, both builds, the release scan, 202 Chromium checks, 30 accessibility scans and the dependency audit. The release uses the existing GitHub Pages branch, first the shell and then the reviewed data file. The recurring task retains its single-file authority and Monday 08:00 Australia/Sydney schedule.
