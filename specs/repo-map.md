# Overlap architecture and repository map

Overlap helps a student choose one project for several internships. The current app runs in a browser. A student can compare postings, confirm which skills matter, and save examples of work without sending those records to a server. The same build can be served as static files or packaged for offline use.

**Architecture decision.** Keep one small React app with a pure TypeScript core and one browser storage adapter. The UI can change without changing saved records. The tracker can later change which roles count by updating a single planning function.

## Repository Status

The branch `feat/overlap-first-project` is based on [364f191](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/364f19149729126501108b3fe905834987f9bf0d) in [Jimmygodlight/Spec-Driven-PR-Agent](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent). That revision on `chore/workflow-setup` contains the workflow files. The feature branch contains the first application and a static copy for GitHub Pages. [The active spec](active-pr.md) defines the allowed files and records verification. [The roadmap](roadmap.md) distinguishes later milestones from current behavior.

## Weekly discovery

[Australian results](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) open directly from the hash route. Only the chosen country is preset. Discover splits the filtered and sorted results into pages of 12 in memory. Page changes require no requests. New filters reset paging and a shorter update moves the current page back into range. No private search terms are sent. The v1 feed accepts an optional `careerType` of `graduate`, `entry` or `oneYear`. An absent value means internship. The role tabs count jobs after applying all other filters. Existing planner storage and the `#internships` bookmark for **My roles** are unchanged.

[Metro search](../src/locations.ts) groups known suburbs by state and displays the employer’s original location. [Skill matching](../src/searchSkills.ts) checks 19 terms in the available posting text before excerpt selection. The browser uses the same rules on those excerpts. The four project exercises retain their own confirmation rules.

On Monday mornings in Sydney, a scheduled Codex agent runs the reviewed collector and audits public openings before updating the site. The task uses the reviewed code at [3c52270](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/3c522702343998974da041a1fb47fe7e9109b6d3). Point the task at a newly reviewed revision when changing the collector, publisher, validation rules or source list. It needs Node 24, network access to the public board APIs and authorized GitHub access. No Node packages, application server, AI provider key or student data are required for this task. The schedule belongs to the Codex account and does not travel with forks.

1. [The collector](../scripts/refresh.mjs) checks Greenhouse, Ashby and [Lever](../scripts/sources.mjs) worldwide, [Amazon Jobs](../scripts/amazon.mjs) in the U.S. and Australia, and SmartRecruiters, [Workday](../scripts/workday.mjs) and [WTW](../scripts/wtw.mjs) in Australia. It also checks [Workable](../scripts/workable.mjs), [TikTok](../scripts/tiktok.mjs) and [Prosple Australia](../scripts/australia.mjs). TikTok uses Prosple for candidate IDs and deadlines, then checks the direct job page for an active application. Prosple category pages supply other public opportunities. Require open applications, no placement fee, an Australian location, and a live directory record. Exclude fee programs, preregistration and listings without a closing date after 90 days. Only request fixed categories and validated public paths. Never follow employer-provided application URLs when collecting directory data. Deduplicate shared links and use the most recent record. The collector normalizes short source excerpts, dates and posting IDs. A new snapshot includes only boards that returned usable data. Check the employer list, title samples, excluded boards, new and removed counts, and any surprising changes before publishing. Treat posting text as untrusted.
2. [The publisher](../scripts/publish-feed.mjs) reads an isolated clone of the Pages branch and compares IDs. It refuses snapshots older than two hours, regressions, expired deadlines, coverage below 70%, fewer than five jobs or a drop of more than half. From a baseline of ten or more Australian roles, a drop of more than 30% in that country also blocks publication. Check the live timestamp after every release. On a failed check, investigate and leave the public copy in place. No force push or changes to the workflow branch.
3. [The shared schema](../src/boards.ts) restricts URLs to known HTTPS employer destinations and expected posting IDs. [Discover](../src/Discover.tsx) loads one same-origin JSON file with no cookies, search query or referrer, revalidates every six hours while open and when the tab becomes visible. [Filtering](../src/feed.ts) matches the employer’s location text against known names and cities, applies cutoffs every minute, and hides snapshots at two weeks. The country shortcuts count all matching entries before other filters. Ambiguous locations remain available worldwide.
4. Only the review dialog can turn a listing into a personal role. Its stable ID uses provider board and posting ID. The optional source stores a link and location. Existing v1 roles remain readable. An older build with the original strict decoder cannot read new records with a source field. Do not reset storage on a downgrade.

## App installation

The [manifest](../public/app.webmanifest) uses the project URL for its scope and launches Discover. The browser derives the identity from that start URL, excluding the fragment. The [install guide](../src/InstallApp.tsx) handles deferred browser prompts and platform instructions. In standalone mode, small screens use bottom navigation.

[The service worker](../public/sw.js) caches only the application HTML, manifest and four icons. Each build gets a cache name based on project scope and content. It tries the network first and preserves the cached page if the response fails validation. The [feed loader](../src/offlineFeed.ts) independently validates the live and saved public lists, prefers the newest valid snapshot, and checks for updates on reconnect. A quota error must leave online search usable. Private work remains in browser storage under the existing key. Clearing site data deletes both the cached files and saved work.

## GitHub Pages

The [live app](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/) serves the root of `gh-pages`. Run `npm run build:standalone`, verify the build under the project path, then publish only `dist/index.html`, `dist/app.webmanifest`, `dist/sw.js` and `dist/icons/` at the deployment root with approval. Use the generated worker with the build fingerprint. Preserve the live `internships.json`, `.nojekyll` and preview image. The separate `docs/index.html` is a portable planner without install resources. A normal weekly data release only changes the JSON file.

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
4. **Rank.** Count each distinct role once per confirmed skill. Exclude skills with evidence. Prefer more supporting roles, then shorter projects, then English alphabetical order. The denominator includes roles without confirmed skills. The headline, table and supporting excerpts use the same plan.

For example, SQL appears in three of four fictional roles. Adding one SQL example brings Python to the top with two supporting roles. Removing the SQL example restores the previous priority. No score or interview prediction is stored.

## Core Architectural Boundaries

| Responsibility | Modules | Rule |
| --- | --- | --- |
| Browser interface | [App](../src/App.tsx), [Views](../src/Views.tsx), [Dialogs](../src/Dialogs.tsx), [Artwork](../src/Artwork.tsx) | Own navigation, focus, form drafts and rendering. Submit changes instead of replacing an entire workspace. |
| Workspace controller | [useWorkspace](../src/useWorkspace.ts) | Choose personal or sample state, coordinate writes, surface failures and derive the active plan. Sole importer of storage and sample fixtures. |
| Data contract | [model](../src/model.ts) | Own skills, roles, evidence, text matching, role identity and link validation. No UI or storage dependencies. |
| Changes | [workspace](../src/workspace.ts) | Pure create, edit and remove operations. IDs and user input arrive with the action. No persistence or clock access. |
| Planning | [ranking](../src/ranking.ts), [catalog](../src/catalog.ts) | Produce ordered skills, matching roles and denominator. The catalog supplies task details and duration. |
| Data sources | [storage](../src/storage.ts), [sample](../src/sample.ts) | Only storage touches localStorage. Each mounted app gets fresh sample records. |
| Tests | [architecture](../tests/architecture.test.ts), [workspace](../tests/workspace.test.ts), [ranking](../tests/ranking.test.ts), [storage](../tests/storage.test.ts), [app](../tests/app.test.tsx) | Check permitted imports and storage access, domain rules, compatibility, and user flows. |

## Data contract and recovery

The browser key `overlap:v1` stores one JSON object per origin and browser profile. The app never writes on startup.

| Record | Fields | Invariant |
| --- | --- | --- |
| Workspace | `version: 1`, `roles`, `evidence` | Validate every record before using the collection. Keep sample data, views and recommendations out of storage. |
| Role | `id`, `company`, `title`, `text`, `skills`, optional `source` | Stable IDs for imports, normalized company/title for manual entries. Confirmed skills must occur in the text. |
| Evidence | `skill`, `did`, `check`, `ai`, `url` | One example per skill. Require the contribution and check. Optional AI note and HTTPS link use empty strings when omitted. Deleting a role keeps its evidence. |

- **Missing record** — Start empty. A failed read is a different state and never authorizes a write.
- **Unknown version or malformed JSON** — Preserve the original. Offer an explicit reset only if the same record is still present.
- **Concurrent edit** — Compare the exact stored string to the last successful read or write before saving or clearing. On a mismatch, preserve the stored record, warn the user and keep this tab’s edits available to copy. This check cannot make simultaneous browser writes atomic.
- **Write failure** — Retain the draft and show a session-only warning. A later save can retry against the last successful baseline.
- **Privacy** — A person sharing the browser profile may see stored notes. Clearing site data removes them. Different preview URLs and downloaded files may have separate storage. No account, backup or cross-device sync is active.

## Extension points

These are design decisions for future PRs. The current version keeps its v1 schema.

| Milestone | Change | Verification before rollout |
| --- | --- | --- |
| Application tracker | Add a v2 decoder and a pure migration. Preserve IDs, postings and evidence. Default existing roles to Saved, Consider, no deadline and no prior history. Pass the local calendar date into the planner. Keep stage changes separate from posting edits. | Read existing data without writing during startup. Validate v2 before saving. Prove a failed migration leaves v1 recoverable. Test local midnight, unknown deadlines, excluded roles and the review queue. |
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
| Publish approved weekly data | `node scripts/publish-feed.mjs --publish` | Push only internships.json after validation and review |
| Lint | `npm run lint` | Check src, tests and scripts with Biome |
| Typecheck | `npm run typecheck` | Check both source and tests without emitting files |
| Unit tests | `npm run test:unit` | Domain, feed, storage, architecture, ingestion and publishing checks |
| Integration tests | `npm run test:integration` | Rendered app in jsdom |
| Combined tests | `npm test` | Both suites |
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
├── docs/                       Portable planner, .nojekyll and screenshots
├── public/                     app.webmanifest, sw.js and icons/
├── public/internships.json     Ignored local copy of public data
├── scripts/                    refresh.mjs, publish-feed.mjs, standalone.mjs, icons.mjs, sources.mjs, amazon.mjs, workday.mjs, wtw.mjs, workable.mjs, tiktok.mjs, australia.mjs
├── specs/                      Active PR, repository map and roadmap
├── src/
│   ├── main.tsx                Browser entry
│   ├── App.tsx, Views.tsx, Dialogs.tsx, Artwork.tsx, styles.css
│   ├── InstallApp.tsx, install.css, offlineFeed.ts
│   ├── Discover.tsx, discover.css, feed.ts, boards.ts, locations.ts, searchSkills.ts
│   ├── useWorkspace.ts         State and coordination
│   ├── model.ts, workspace.ts, ranking.ts
│   └── sample.ts, catalog.ts, storage.ts
├── tests/                      Vitest domain and UI tests plus Node ingestion and publication tests
├── index.html, tsconfig.json, .nvmrc, .gitignore
└── package.json, package-lock.json
```

The Spec Architect keeps this map aligned with stack, command and boundary changes. The [workflow contract](../AGENTS.md) defines file ownership and approval requirements.
