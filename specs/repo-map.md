# Overlap architecture and repository map

Overlap helps a student choose one project for several internships. The current app runs in a browser. A student can compare postings, confirm which skills matter, and save examples of work without sending those records to a server. The same build can be served as static files or packaged for offline use.

**Architecture decision.** Keep one small React app with a pure TypeScript core and one browser storage adapter. The UI can change without changing saved records. The planner applies stage, eligibility and deadline rules in one place.

## Repository Status

The branch `feat/overlap-first-project` is based on [364f191](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/364f19149729126501108b3fe905834987f9bf0d) in [Jimmygodlight/Spec-Driven-PR-Agent](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent). That revision on `chore/workflow-setup` contains the workflow files. The feature branch contains the first application and a static copy for GitHub Pages. [The active spec](active-pr.md) defines the allowed files and records verification. [The roadmap](roadmap.md) distinguishes later milestones from current behavior.

## Privacy and data access

The [visitor policy](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#privacy) is rendered from [Privacy.tsx](../src/Privacy.tsx) in both builds. Direct policy visits and invalid fragment routes bypass the workspace controller. Normal views link to the policy in the footer. Dialog notices open a separate tab to preserve drafts. Revisit the disclosure whenever storage, analytics, hosting, automation or third-party access changes.

The [Vite configuration](../vite.config.mjs) disables environment files and client variable prefixes. [Architecture tests](../tests/architecture.test.ts) constrain browser capabilities and access to the feed. The [security checklist](../SECURITY.md#security-checklist-for-the-current-site) describes the current boundaries and prerequisites for future features.

## Weekly discovery

[Australian results](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) open directly from the hash route. Only the chosen country is preset. Discover splits the filtered and sorted results into pages of 12 in memory. Page changes require no requests. New filters reset paging and a shorter update moves the current page back into range. No private search terms are sent. The v1 feed accepts an optional `careerType` of `graduate`, `entry` or `oneYear`. An absent value means internship. The role tabs count jobs after applying all other filters. For one unambiguous typed stage, the website highlights the corresponding tab and preserves the text while editing. Switching tabs keeps the remaining keywords. Keyword searches default to title matches first unless a skill profile or another sort takes priority. The optional Tech roles shortcut groups four estimated fields. A result can show a literal passage from the employer excerpt to explain a match. Press Enter in either search box or use the phone result count to focus the list. The `#internships` bookmark opens **My roles**.

[Metro search](../src/locations.ts) groups known suburbs by state and displays the employer’s original location. [Skill matching](../src/searchSkills.ts) checks 19 terms in the available posting text before excerpt selection. The browser uses the same rules on those excerpts. The four project exercises retain their own confirmation rules.

[Search tools](../src/SearchTools.tsx) read the full filtered list before pagination. [Directory and ranking functions](../src/explore.ts) group titles by an estimated field, count exact company names and count each skill once per posting. Best match sorts by the number of selected skills in the excerpt, preserving feed order for ties. Résumé text is held in the input only, scanned with the same keyword rules and cleared after detection. Only approved skill names reach the workspace. Quick review starts at the current page offset and opens the same confirmation form as a listing. Skipping changes only the review position.

[Work rights](../src/eligibility.ts) selects short source quotes during collection and evaluates the visible excerpt again on the device. Unclear text stays unclassified. The seven-day deadline view only includes future confirmed timestamps. [Saved searches](../src/savedSearches.ts) apply the same filters to each validated snapshot. The [saved searches dialog](../src/Watchlist.tsx) stores up to eight sets of criteria and seen posting IDs with the local workspace. A partial snapshot preserves earlier seen IDs. Alerts are local to Discover.

On Mondays at 8 am Sydney time, a scheduled Codex agent runs the reviewed collector and audits public openings before updating the site. The task pins a reviewed Git commit in its instructions. Point the task at a newly reviewed revision when changing the collector, publisher, validation rules or source list. It needs Node 24, network access to the public board APIs and authorized GitHub access. No Node packages, application server, AI provider key or student data are required for this task. The schedule belongs to the Codex account and does not travel with forks.

1. [The collector](../scripts/refresh.mjs) checks Greenhouse, Ashby and [Lever](../scripts/sources.mjs) worldwide, [Amazon Jobs](../scripts/amazon.mjs) in the U.S. and Australia, SmartRecruiters and [Workday](../scripts/workday.mjs) in the U.S. and Australia, and [WTW](../scripts/wtw.mjs) in Australia. It also checks [Workable](../scripts/workable.mjs), [TikTok](../scripts/tiktok.mjs), [Prosple Australia](../scripts/australia.mjs) and [Employment Hero](../scripts/au-extra.mjs). Employment Hero checks the Australian sitemap and public structured posting data. Cross-check employer links when a listing also appears on Prosple. TikTok uses Prosple for candidate IDs and deadlines, then checks the direct job page for an active application. Prosple category pages supply other public opportunities. Require open applications, no placement fee, an Australian location, and a live directory record. Exclude fee programs, preregistration and listings without a closing date after 90 days. Only request fixed categories and validated public paths. Never follow employer-provided application URLs when collecting directory data. Deduplicate shared links and use the most recent record. The collector normalizes short source excerpts, dates and posting IDs. A new snapshot includes only boards that returned usable data. Check the employer list, title samples, excluded boards, new and removed counts, and any surprising changes before publishing. Treat posting text as untrusted.
2. [The publisher](../scripts/publish-feed.mjs) reads an isolated clone of the Pages branch and compares IDs. It refuses snapshots older than two hours, regressions, expired deadlines, coverage below 70%, fewer than five jobs or a drop of more than half. From a baseline of ten or more Australian roles, a drop of more than 30% in that country also blocks publication. The preflight review ID binds the exact candidate and deployed snapshot to the Pages commit. Changed inputs require another preflight and review. Check the live timestamp after every release. On a failed check, investigate and leave the public copy in place. No force push or changes to the workflow branch.
3. [The shared schema](../src/boards.ts) restricts URLs to known HTTPS employer destinations and expected posting IDs. [Discover](../src/Discover.tsx) loads one same-origin JSON file with no cookies, search query or referrer, revalidates every six hours while open and when the tab becomes visible. [Filtering](../src/feed.ts) matches the employer’s location text against known names and cities, applies cutoffs every minute, and hides snapshots at two weeks. The country shortcuts count all matching entries before other filters. Ambiguous locations remain available worldwide.
4. Only the review dialog can turn a listing into a personal role. Its stable ID uses provider board and posting ID. The optional source stores a link and location. A restored source can be active only when its board, ID and URL are compatible. Existing v1 roles remain readable. The import copies an exact closing timestamp to an editable local calendar date. Older builds cannot read v2 records. Use the current app if an older tab reports an unknown record. Do not reset storage on a downgrade.

The refresh CLI reads the previous public snapshot from the fixed GitHub Pages URL. It adds a v1 `changes` object with the previous `since` timestamp and the ordered `added` keys (`board:id`). Preflight recomputes both from the current Pages commit. A mismatch or regression to a feed without comparisons stops publication. Browsers can read the previous format during rollout. Deploy the updated site and worker before the first new feed. [Sydney scheduling](../src/weekly.ts) accounts for daylight saving. The temporary additions view affects the current list, including role counts, but saving a search records all matching IDs to prevent false unread alerts.

## Employer directory and intake calendar

[DirectoryView](../src/DirectoryView.tsx) serves `#companies` and `#upcoming` under Discover. These routes retain the last search in memory and use the same verified listings and save dialog. Their search text is never persisted. [Company matching](../src/directory.ts) uses explicit aliases, board health, and names from the [Fortune](../docs/fortune.md) and [ASX](../docs/australia500.md) snapshots. A user-initiated Google search uses a public ranking name and fixed terms. No background requests to ranking or search sites occur.

[Programs](../src/programs.ts) stores [manually reviewed employer dates](../docs/programs.md), their sources and retirement dates. It also extracts cohorts from titles of non-expired current listings. Interest forms stay separate from the automatically updated feed. Review the editorial records as application windows change. Refresh the ranked data separately following the linked provenance guides.

[Workday board definitions](../src/workdayBoards.ts) are shared by the collector and client posting allowlist. [Workday filters](../scripts/workday-extra.mjs) require placement language and verify the country of the primary office. [JPMorgan Chase](../scripts/jpmorgan.mjs) uses public campus results and requisition detail checks. All adapters feed the existing v1 schema. Node imports the type-strippable shared definitions by file extension. TypeScript checks those imports with no emit.

## Moving between views

[App](../src/App.tsx) remembers the last discovery route while the tab is open. Each route retains its own filters, page and new-match restriction. Only a saved search persists its criteria. A saved listing sends its role ID through the view props once to focus the corresponding application. Tab titles use fixed labels. No search text, personal work or role identity goes into the URL.

[Discover](../src/Discover.tsx) uses the same eligibility and listing tests to count useful changes when a search is empty. [Tracker](../src/Tracker.tsx) compares local calendar days for the upcoming week. [Plan and Evidence](../src/Views.tsx) share the ordered skills from [ranking](../src/ranking.ts) and only count eligible roles. The [cross-view tests](../tests/browser/journeys.mjs) follow one student across all four views and back to a cleared workspace.

## Optional installation and offline browsing

The website logo returns to Discover and the optional install guide is in the footer. The portable planner logo returns to Plan. The [manifest](../public/app.webmanifest) uses the project URL for its scope and launches Discover. The browser derives the identity from that start URL, excluding the fragment. The [install guide](../src/InstallApp.tsx) handles deferred browser prompts and platform instructions. In standalone mode, small screens use bottom navigation.

[The service worker](../public/sw.js) caches only the application HTML, manifest and four icons. Each build gets a cache name based on project scope and content. It tries the network first and verifies cached assets against build-time SHA-256 digests during installation and offline reads. Production checks limit artefacts to declared public files. Embedded pages skip workspace access, feed requests and worker registration. The [feed loader](../src/offlineFeed.ts) independently validates the live and saved public lists, prefers the newest valid snapshot, and checks for updates on reconnect. A quota error must leave online search usable. Private work remains in browser storage under the existing key. Clearing site data deletes both the cached files and saved work.

## GitHub Pages

The [live app](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/) serves the root of `gh-pages`. Run `npm run build:standalone`, verify the build under the project path, then publish only `dist/preview.png`, `dist/index.html`, `dist/app.webmanifest`, `dist/sw.js` and `dist/icons/` at the deployment root with approval. Use the generated worker with the build fingerprint. Preserve `.nojekyll` and the live `internships.json` unless also publishing an audited snapshot. [Domain configuration](../scripts/site.mjs) reads `OVERLAP_SITE_URL` when building and verifying an alternative HTTPS root. See [deployment steps](../README.md#use-your-own-domain). The separate `docs/index.html` is a portable planner without install resources. A normal weekly data release only changes the JSON file.

## How a posting becomes a recommendation

```mermaid
flowchart TD
  UI["React views and forms"] -->|Typed change| Controller["useWorkspace · choose a workspace"]
  Controller -->|Current data and change| Changes["applyChange · validate and merge"]
  Changes -->|Invalid input| Error["Keep the draft and show the error"]
  Changes -->|Example edit| Demo["Sample state in memory"]
  Changes -->|Personal edit| Mine["Personal state in memory"]
  Mine -->|Guarded save| Store["storage.ts · overlap:v1"]
  Store -->|Load and validate| Mine
  Demo -->|When selected| Rank["planFor · rank the remaining skills"]
  Mine -->|When selected| Rank
  Catalog["Practice project catalog"] --> Rank
  Rank --> Output["One recommendation, supporting quotes and skill table"]
```

1. **Review.** The role form extracts the first matching sentence for each supported skill. Exact token matching and highlighting share the same rule. A student can deselect a mention. Overlap does not infer eligibility from posting text.
2. **Apply.** A new role always goes into My search, even from Example. Edits and removals affect the current workspace only. The change function validates input, merges just the editable fields by ID and retains independent evidence.
3. **Store.** Personal changes stay available in memory if persistence fails. Only a successful write advances the saved baseline. Example edits last until reload.
4. **Rank.** Start with Saved roles marked Consider. Include unknown deadlines and local closing dates of today or later. Refresh the date at local midnight and on visibility changes. Count each distinct qualifying role once per confirmed skill. Exclude skills with evidence. Prefer more supporting roles, then shorter projects, then English alphabetical order. The denominator includes roles without confirmed skills. The headline, table and supporting excerpts use the same plan.

For example, SQL appears in three of four fictional roles. Adding one SQL example brings Python to the top with two supporting roles. Removing the SQL example restores the previous priority. No score or interview prediction is stored.

## Core Architectural Boundaries

| Responsibility | Modules | Rule |
| --- | --- | --- |
| Browser interface | [App](../src/App.tsx), [Views](../src/Views.tsx), [Dialogs](../src/Dialogs.tsx), [Artwork](../src/Artwork.tsx) | Own navigation, focus, form drafts and rendering. Submit changes instead of replacing an entire workspace. |
| Job search | [Discover](../src/Discover.tsx), [SearchTools](../src/SearchTools.tsx), [explore](../src/explore.ts), [feed](../src/feed.ts) | Browse validated openings, show keyword overlap and hand reviewed drafts to the posting form. |
| Application tracker | [Tracker](../src/Tracker.tsx) | Filter by stage or eligibility, search roles and notes, and submit stage, deadline, note and eligibility changes independently of posting edits. |
| Workspace controller | [useWorkspace](../src/useWorkspace.ts) | Choose personal or sample state, coordinate writes, surface failures and derive the active plan. Sole importer of storage and sample fixtures. |
| Data contract | [model](../src/model.ts) | Own skills, roles, evidence, text matching, role identity and link validation. No UI or storage dependencies. |
| Changes | [workspace](../src/workspace.ts) | Validate edits and return a new workspace. Stamp new saves and stage transitions with the local day. No persistence. |
| Planning | [ranking](../src/ranking.ts), [catalog](../src/catalog.ts) | Produce ordered skills, matching roles and denominator. The catalog supplies task details and duration. |
| Data sources | [storage](../src/storage.ts), [sample](../src/sample.ts) | Only storage touches localStorage. Each mounted app gets fresh sample records. |
| Tests | [architecture](../tests/architecture.test.ts), [workspace](../tests/workspace.test.ts), [ranking](../tests/ranking.test.ts), [storage](../tests/storage.test.ts), [app](../tests/app.test.tsx), [search](../tests/explore.test.ts), [review](../tests/explore-ui.test.tsx), [tracker](../tests/track.test.tsx) | Check permitted imports and storage access, domain rules, compatibility, and user flows. |

## Data contract and recovery

The browser key `overlap:v1` stores one JSON object per origin and browser profile. The app never writes on startup. The personal footer exposes a [local backup dialog](../src/Backup.tsx). Restore accepts a reviewed UTF-8 JSON file up to 8 MiB only into an empty writable personal workspace. The storage adapter checks the current bytes again at confirmation. Existing v1 roles default to Saved and Consider with no deadline, notes or invented history. Adding a role, saving a profile or changing tracking fields upgrades the workspace to v2. Existing IDs, sources and evidence remain intact.

| Record | Fields | Invariant |
| --- | --- | --- |
| Workspace | `version`, `roles`, `evidence`, v2 `profile` | Validate every record. A v2 profile contains unique names from the 19 skill filters. Keep sample data, views and recommendations out of storage. |
| Role | `id`, `company`, `title`, `text`, `skills`, optional `source` and v2 `tracking` | Stable IDs for imports, normalized company/title for manual entries. Confirmed skills must occur in the text. |
| Tracking | `stage`, `eligibility`, `deadline`, `notes`, `history` | A deadline is empty or a valid YYYY-MM-DD date. Limit notes to 4,000 characters. Each stage change records the local date. The latest stage must agree with the history. |
| Evidence | `skill`, `did`, `check`, `ai`, `url` | One example per skill. Require the contribution and check. Optional AI note and HTTPS link use empty strings when omitted. Deleting a role keeps its evidence. |

- **Missing record** — Start empty. A failed read is a different state and never authorizes a write.
- **Unknown version or malformed JSON** — Preserve the original. Offer an explicit reset only if the same record is still present.
- **Concurrent edit** — Compare the exact stored string to the last successful read or write before saving or clearing. On a mismatch, preserve the stored record, warn the user and keep this tab’s edits available to copy. This check cannot make simultaneous browser writes atomic.
- **Write failure** — Retain the draft and show a session-only warning. A later save can retry against the last successful baseline.
- **Privacy** — A person sharing the browser profile may see stored notes. Clearing site data removes them. Different preview URLs and downloaded files may have separate storage. Backup is a manual, unencrypted download. There is no account, cloud backup or cross-device sync.

## Extension points

These are design decisions for future PRs.

| Milestone | Change | Verification before rollout |
| --- | --- | --- |
| Project exercises and packets | Version exercises and store the student-selected evidence snapshot at application time. Keep the full role history separate from the eligible set for recommendations. | Later edits never change a previously shared packet. Omit private notes unless explicitly selected. |
| AI interview practice | Send only a student-approved excerpt and answer through a server endpoint with rate limits, a size cap and response validation. Keep keys server-side and treat posting text as untrusted. | Verify no request before consent. Test injected instructions, cancellation and offline fallback. |
| Optional sync | Add authentication and an owner-scoped database only if students need multi-device access. Use an explicit import with revision checks. | Test account isolation, duplicate imports, deletion and conflicts with offline changes. |

## Tech Stack, Language Versions & Package Manager

Use Node 24.5 or later in the 24.x series and npm 11. The checked versions are Node 24.22.3, npm 11.19.1, React 19.3.1, strict TypeScript 5.9.3, Vite 8.4.5, Biome 2.6.12, Vitest 4.1.12 and jsdom 28.1.0. DM Sans and Lucide icons are bundled locally. [package.json](../package.json) defines the scripts and [package-lock.json](../package-lock.json) pins dependencies.

## Exact Commands

Run from the repository root. On a machine with a read-only home, set `npm_config_cache` to a writable directory outside the repository.

| Purpose | Exact command | Expected result |
| --- | --- | --- |
| Inspect environment | `node --version` and `npm --version` | Node 24, npm 11 |
| Install dependencies | `npm ci` | Reproduce the lockfile |
| Test weekly collector without dependencies | `node --test tests/*.test.mjs` | Check all source adapters and publishing safeguards |
| Collect public listings | `npm run refresh` | Generate public/internships.json atomically for local use |
| Check update | `node scripts/publish-feed.mjs` | Read-only comparison with the last GitHub Pages feed |
| Publish approved weekly data | `node scripts/publish-feed.mjs --publish <reviewId>` | Substitute the exact review ID from the preflight after reviewing the snapshot. Push only internships.json |
| Lint | `npm run lint` | Check src, tests and scripts with Biome |
| Typecheck | `npm run typecheck` | Check both source and tests without emitting files |
| Unit tests | `npm run test:unit` | Domain, feed, storage, architecture, ingestion and publishing checks |
| Integration tests | `npm run test:integration` | Rendered app in jsdom |
| Combined tests | `npm test` | Both suites |
| Browser setup | `npx --no-install playwright install --with-deps chromium` | One-time setup after installing dev dependencies |
| Browser journeys | `npm run test:browser` | Playwright 1.66.1 with local disposable jobs, axe-core 4.14.1 and Chromium timings. Build first |
| Check staged files | `node scripts/check-release.mjs --staged` | Local index check, also available through the optional pre-commit hook |
| Artifact verification | `npm run check:release` | Full Git history and built assets, including the portable planner |
| Dependency audit | `npm audit --audit-level=high` | Registry advisories in the current lockfile |
| Local release gate | `npm run verify` | Lint, types, automated tests, build, artifact scan, browser and performance tests |
| Regenerate app artwork | `npm run icons` | Write four home-screen PNGs using Node built-ins |
| Build | `npm run build` | Package the installable site in dist |
| Package for GitHub Pages and offline use | `npm run build:standalone` | Build dist and regenerate docs/index.html with inline assets. Run after app changes and include the updated file in the same commit. |
| Dev server / browser | `npm run dev` | http://127.0.0.1:5173/ |
| Static preview | `npm run preview` | Port 3000 when available. The managed Cloud preview already serves dist on that port. |

## Directory Tree

```text
.
├── AGENTS.md
├── README.md, PROGRESS.md, .gitattributes
├── .agent/skills/              Five workflow runbooks
├── .githooks/pre-commit        Optional staged-file guard
├── docs/                       Portable planner, .nojekyll and screenshots
├── public/                     app.webmanifest, sw.js and icons/
├── public/internships.json     Ignored local copy of public data
├── scripts/                    check-release.mjs, refresh.mjs, publish-feed.mjs, standalone.mjs, icons.mjs, sources.mjs, amazon.mjs, workday.mjs, wtw.mjs, workable.mjs, tiktok.mjs, australia.mjs, au-extra.mjs, site.mjs
├── specs/                      Active PR, repository map and roadmap
├── src/
│   ├── main.tsx                Browser entry
│   ├── App.tsx, Views.tsx, Dialogs.tsx, Artwork.tsx, styles.css, plan.css
│   ├── InstallApp.tsx, install.css, offlineFeed.ts, Recovery.tsx
│   ├── Backup.tsx, backup.css, Privacy.tsx, privacy.css
│   ├── Discover.tsx, discover.css, feed.ts, boards.ts, locations.ts, searchSkills.ts
│   ├── Watchlist.tsx, watch.css, savedSearches.ts, eligibility.ts
│   ├── SearchTools.tsx, explore.ts, explore.css
│   ├── Tracker.tsx, tracker.css
│   ├── useWorkspace.ts         State and coordination
│   ├── model.ts, workspace.ts, ranking.ts
│   └── sample.ts, catalog.ts, storage.ts
├── tests/                      Vitest, Node, and browser/ Playwright, accessibility and timing tests
├── index.html, vite.config.mjs, tsconfig.json, .nvmrc, .gitignore
└── package.json, package-lock.json
```

The [release report](../docs/release-audit.md) and [action ledger](../docs/controls.md) describe browser coverage. The [security policy](../SECURITY.md) documents data loss risks, deployment boundaries and recovery. The [release script](../scripts/check-release.mjs) checks Git, the manifest, worker, CSP and published files before release.

The Spec Architect keeps this map aligned with stack, command and boundary changes. The [workflow contract](../AGENTS.md) defines file ownership and approval requirements.
