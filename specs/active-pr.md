# PR Spec

- **Roadmap PR** — PR 1, Overlap
- **Branch** — `feat/overlap-first-project`
- **Base Branch** — `chore/workflow-setup`, inspected at `364f19149729126501108b3fe905834987f9bf0d`
- **Status** — in review. The owner approved pushing the feature branch to GitHub and publishing the fictional demo on GitHub Pages.

## Context & Goal

A student has saved several internships and has limited time before applying. They need a single practical answer to “What can I show these employers?” Build a private, no-login web page where a student compares pasted postings, sees why a specific project is recommended and can substitute coursework they already completed. A mention is a clue for the student to review. It never implies a hiring score or verified competence.

**First visit** — Show a fictional example and a prominent way to start a personal list. Lead with one recommended project and its time estimate. Place the supporting job excerpts beside it on desktop and directly below on mobile. Use a plain language action to add work the student already has. A compact role-by-skill table lets the student inspect the remaining overlap.

**Example inputs** — Use these fictional excerpts so product, unit and browser checks agree.

| Company | Internship | Posting excerpt |
| --- | --- | --- |
| Mica Labs | Data Analyst Intern | Write SQL queries to investigate purchase patterns. Build reports in Excel. |
| Tandem Bay | Product Insights Intern | Use SQL to measure conversion across the signup funnel. Automate reports with Python. |
| Pocket Atlas | Data Engineering Intern | Clean event streams in Python. Validate SQL joins against raw event totals. |
| Daymark Studio | Frontend Intern | Build accessible filters and forms in React. |

**Project catalog** — Each brief should stand on its own using a small local or made-up input. An optional companion CSV is provided outside the repo. Use the four-session example below to keep the first PR self-contained.

| Skill | Estimate | Brief and deliverable | Interview question |
| --- | --- | --- | --- |
| SQL | 45 min | Find the checkout drop-off. Produce a query, completion rates split by guest and member, and one limitation. | What if every completion were logged twice? |
| Python | 60 min | Clean a messy event log. Return one row per session, an audit count of repeated starts and tests for an incomplete session. | How would you distinguish a retry from a second purchase? |
| Excel | 45 min | Compare two checkout segments. Build a session-level pivot table and chart, label denominators and reconcile counts. | How could a small sample mislead someone? |
| React | 90 min | Build a keyboard-friendly session explorer with segment and outcome filters, reset and a zero-result state. | How did you check focus and empty results? |

Practice input for all briefs, in arrival order. Guest G1 starts then completes twice. Guest G2 starts twice and never completes. Member M1 and member M2 each start and complete once. Nine events include four completion events across three completed sessions. There are four sessions in total. Expected session rates are 50% for guests and 100% for members. No causal conclusion follows.

## Acceptance Criteria

- [x] **AC1 · Bootstrap.** A fresh clean install from the lockfile, lint, strict typecheck, both test suites and production build pass using repo-map.md. The dev command serves the root page without accounts, keys or a backend.
- [x] **AC2 · First use.** Show four visibly fictional roles in a sample workspace. SQL leads with “3 of 4” and 45 minutes. All three source excerpts are accessible. Switching to a new personal list shows an empty state and an Add internship action. Never mix examples into personal counts.
- [x] **AC3 · Capture.** Add, edit and remove a role with company and title (1–100 trimmed characters each) and posting text (1–12,000 trimmed characters). Reject blank fields and duplicate company/title pairs after trimming, collapsing whitespace and ignoring case within the same list. Preserve fields after a validation error. Confirm removal. Recompute after each change.
- [x] **AC4 · Review.** Match SQL, Python, Excel and React as standalone case-insensitive tokens. Reject substrings like NoSQL, PostgreSQL, ReactNative and Excellent. React.js counts. Split excerpts on line boundaries or sentence-ending punctuation followed by whitespace. Keep the first matching excerpt verbatim. Show candidate skills and their source before save. Let the user deselect irrelevant or negated mentions. When text changes refresh the review. Allow zero matches with an explicit limited-vocabulary note. The role-by-skill table must reflect confirmed mentions only, updating after every save.
- [x] **AC5 · Rank.** For each skill without evidence count distinct saved roles with that confirmed skill, once per role. Exclude zero counts. Sort descending by count, then ascending by minutes, then ascending by English skill label. The denominator includes every role in the current list. Show title, time, count, supporting companies and exact source text. Provide separate messages for no roles, no confirmed skills and every confirmed skill having evidence. Never infer suitability or eligibility.
- [x] **AC6 · Act.** Opening the highest-ranked brief gives an input, task, deliverable, way to check the result and interview question. A student can skip the exercise and attach prior work. Require a nonblank personal contribution and verification note. Allow an optional AI-use note and an optional valid HTTPS link. Label evidence as self-reported. Never prefill an achievement or send an application.
- [x] **AC7 · Reuse.** Save, edit and remove one example per skill. Show which roles it supports. After adding SQL evidence in the sample, Python leads with 2 of 4. Removing the example restores SQL. Removing a role never deletes the work.
- [x] **AC8 · Local data.** Personal roles and examples survive reload in the same browser when storage is available. Sample data resets. Confirm before clearing only Overlap's own personal data. On blocked storage, show a session-only warning and allow use. On malformed or unknown stored data, preserve the original and offer explicit reset. Render pasted HTML as text. Reject unsafe URLs. Do not send user data over the network.
- [x] **AC9 · Usability.** At 390 and 1280 CSS pixels there is no page overflow or clipped control. Support keyboard-only use, visible focus, labeled inputs, accessible inline errors and a text equivalent for every color or icon. Closing a dialog restores focus. Announce a changed recommendation or save result.
- [x] **AC10 · Evidence.** Helper 3 logs exact commands, exit codes and summaries for install, lint, typecheck, unit tests, integration tests and build. Helper 4 logs AC2–AC9 browser scenarios, including an empty personal workspace, editing a negated mention, reloading a personal list and inspecting console and network. Helper 5 reviews newly created untracked files directly and maps AC1–AC10 to the diff and logs in chat. Unknown or skipped checks are never passes.

- [x] **AC11 · One workspace update path.** Forms submit typed changes. Only the workspace controller decides which collection receives an action. Adding from Example must validate against and extend My search. Other sample edits never write personal data. Editing a role preserves its ID, unrelated fields and all evidence.
- [x] **AC12 · Storage protection.** Keep existing v1 records readable without writing on load. Compare exact stored contents with the last successful baseline before both save and reset. Reject changed or unreadable records, including a new schema from a second tab. Allow an explicit reset of the unchanged invalid record. Preserve unsaved edits in the tab after failed writes.
- [x] **AC13 · Planning consistency.** Derive the eligible role list, ordered recommendations and supporting roles together. Use the same source for counts, excerpts and the matrix. Keep all roles available in history. Share the matching rule between detection and highlighting.
- [x] **AC14 · Architectural boundaries.** Keep types and business rules independent of UI and storage. Separate sample fixtures from the project catalog. Cover boundaries, changes, v1 compatibility and browser flows in tests. Document the tracker, AI and sync extension points in the repo map. No dependency, data format or product scope expansion.

- [x] **AC15 · GitHub access.** Publish a self-contained build with the fictional example, bundled fonts and dependency licenses. Verify the app in a browser under the repository path and offline from a downloaded file. Include a screenshot, how to run it and browser storage limits in the README. Keep the default branch intact.

## Target Files

Only the following root-relative paths belong to the implementation. Architect changes to the three specs precede this assignment. Helper 1 may append Findings. Helpers 3 and 4 append Verification one at a time. Record the starting diff, staged state and untracked paths before each handoff. Escalate any additional path before editing it.

### Production Files

- `README.md`
- `.gitattributes`
- `scripts/standalone.mjs`
- `docs/.nojekyll`
- `docs/index.html`
- `docs/preview.png`
- `.gitignore`
- `.nvmrc`
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `index.html`
- `src/main.tsx`
- `src/App.tsx`
- `src/Dialogs.tsx`
- `src/Artwork.tsx`
- `src/styles.css`
- `src/catalog.ts`
- `src/model.ts`
- `src/sample.ts`
- `src/workspace.ts`
- `src/useWorkspace.ts`
- `src/Views.tsx`
- `src/ranking.ts`
- `src/storage.ts`

### Test Files

- `tests/ranking.test.ts`
- `tests/storage.test.ts`
- `tests/app.test.tsx`
- `tests/workspace.test.ts`
- `tests/architecture.test.ts`

## Out of Scope

- PR 2–6 features, live jobs, browser extensions, scraped content, AI calls, accounts, backend, telemetry, cloud storage, resume parsing, automatic outreach, hosting outside GitHub Pages and payment.
- Using a competitor's code, brand assets, trade dress, datasets or exercise content. The standalone design prototype, founder documents and sample CSV are external references. Do not add them to the app tree.
- Changes to the shared contract or skills, default branch changes, merges and PR creation.

## Findings

### Investigation summary

- HEAD `364f191` is the initial workflow commit. The new local branch `feat/overlap-first-project` started clean. The architect applied and checked the three specs. No staged or untracked files at investigation time.
- `git ls-files` lists only AGENTS.md, five skill runbooks and three specs. All fourteen production and three test paths are new. No legacy code, failures or existing symbols. Node v24.22.3 and npm 11.19.1 available.
- Keep sample changes in memory, isolate the personal storage key, treat excerpts as plain text and guard against duplicate role counting and invalid persisted records.

### Architecture review, 2026-12-24

- Same local HEAD and branch. Three specs modified, 17 existing implementation and test files untracked, nothing staged. Preserve all work. Source ZIP saved separately before this revision.
- App.tsx handles sample routing, storage and navigation. Dialogs.tsx replaces entire roles and assembles complete workspaces. The current stale-tab check in App.tsx only compares valid data, which can permit clearing a different or newer record.
- The recommendations, source dialog and table independently filter roles. Share a selector before adding deadline rules. Remove the mutual type dependency between catalog and ranking.

### GitHub handoff

The remote still has one branch at `364f191`. The local tree contains three modified specs, 19 new app and configuration files, five new tests and no staged changes. GitHub Pages was disabled. The user approved publication to GitHub and a live Pages site. Package only the verified app and fictional data. The earlier prototype and private working materials stay outside the repository.

## Verification

### Initial automated checks, 2026-12-23

Local Codex run on Node 24.22.3 and npm 11.19.1. The default npm cache could not be created. Setting npm_config_cache to a writable folder outside the repo resolved the setup failure. Initial code review found pasted field truncation and a stale tab overwrite. Both were corrected and covered by regression tests before the final checks.

| Command | Exit code | Evidence |
| --- | --- | --- |
| `npm install --cache=/workspace/scratch/npm-cache` | 0 | Initial resolution and lockfile, 116 packages |
| `npm ci` | 0 | Clean installation of the 116 locked packages |
| `npm run lint` | 0 | 11 files checked, no diagnostics |
| `npm run typecheck` | 0 | Strict TypeScript including tests, no diagnostics |
| `npm run test:unit` | 0 | 40 passed across ranking.test.ts and storage.test.ts |
| `npm run test:integration` | 0 | 9 passed in app.test.tsx |
| `npm run build` | 0 | Production HTML, JS, CSS and local fonts emitted by Vite |

### Initial runtime verification, 2026-12-23

Codex ran Playwright with Chromium at 1280 and 390 CSS pixels against `npm run dev` on 127.0.0.1:5173, the built dist on port 3000 and the standalone HTML bundle with network disabled after providing the document. Six browser journeys passed. The development server was stopped after the check. The private Cloud preview serves dist.

| Criteria | Checked behavior | Result |
| --- | --- | --- |
| AC1, AC10 | Fresh install, lint, strict types, unit, integration, build, browser run and evidence above | Pass |
| AC2, AC5 | Fictional SQL at 3 of 4, switch to empty My search, rankings change after accepting evidence, unrelated roles in denominator, deterministic tie and empty states | Pass |
| AC3, AC4 | Add, edit, duplicate, remove, preserve overlong draft, reject substrings and deselect a negated mention, verify table and original excerpts | Pass |
| AC6, AC7 | Open brief by keyboard, download the nine-event CSV, inspect answer, reject an unsafe URL, save evidence, rerank to Python, remove example and keep work when removing a role | Pass |
| AC8 | Reload personal list, inert pasted markup, explicit reset, no external requests with user data. Unit and integration checks also cover corrupt records, blocked storage and stale-tab edits | Pass |
| AC9 | Checked widths on both layouts, visible labels, Escape and focus return, keyboard activation and status messages. No unexpected console or HTTP errors | Pass |

At this stage, the standalone HTML and packaging materials were workspace artifacts outside the repo. No publication, external AI call or real application submission took place.

### Architecture verification, 2026-12-24

On the same branch with the writable npm cache, the following commands passed with exit code 0. These results supersede the previous counts.

| Command | Result |
| --- | --- |
| `npm ci --offline` | Reproduced 116 packages from the existing lockfile and local cache. No dependency changes. |
| `npm run lint` | 18 files, no diagnostics |
| `npm run typecheck` | Strict application and test types passed |
| `npm run test:unit` | 63 passed in 4 files, including 8 architecture checks |
| `npm run test:integration` | 13 passed in 1 file |
| `npm run build` | Vite generated the production build in dist |

**AC1–10** — Repeated the original six Chromium journeys at 1280 and 390 CSS pixels on the development server (`npm run dev`), the rebuilt production preview and an offline browser context supplied with the standalone HTML. Verified focus return, dataset download, role and evidence edits, rank changes, persistence, reset and layout. No unexpected requests, HTTP errors or console errors. Stopped the temporary dev server. The private preview continues serving the static build.

**AC11** — Workspace and app tests verify distinct example records on each mount, personal-only adds even from Example, no sample persistence, normalized duplicate detection, preservation of other fields on a posting edit and independent evidence.

**AC12** — Adapter tests cover blocked reads, unknown versions, malformed JSON, failed writes and resets. Two Chromium tabs confirmed that loading an existing v1 record leaves it unchanged. A v2 replacement blocked a stale reset. A later save from an older tab kept the draft visible and left the newer saved edit intact. These checks detect changes before a write. They do not serialize simultaneous writes.

**AC13** — Planning tests verify consistent unique IDs, denominator, supporting sets, ties and evidence exclusion. The rendered source list test shows the same four companies counted by the recommendation.

**AC14** — The architecture suite checks the core dependency directions and isolation of sample fixtures and localStorage. The [repository map](repo-map.md) describes the current data flow and future migrations. Read-only review found no blocking issues with the new boundaries. No commit, push, public deployment or PR creation.

### GitHub packaging checks

- `npm run lint`, `npm run typecheck`, `npm test` and `npm run build:standalone` exited 0. Biome checked 19 files. All 63 unit and architecture tests and 13 integration tests passed. Running the packaging script again produced identical HTML.
- Chromium passed at 1280 and 390 pixels under `/Spec-Driven-PR-Agent/` on a local HTTP server and with the packaged HTML supplied as the only response in an offline browser context. Verified the fictional example, focus return, CSV download, posting review, evidence, ranking, reload, reset, layout and absence of unexpected requests or console errors. Browser policy blocked direct file navigation, so opening via the OS file manager was not verified.
- The GitHub download matched the packaged file byte for byte. The [GitHub Pages deployment](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51751131900) from `83b7899` succeeded. The [live page](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/) returned HTTP 200 with the same HTML. Both desktop and mobile Chromium journeys passed on the public URL, including adding and editing internships, downloading the practice CSV, reloading saved evidence and resetting the test data. The workflow branch stayed at `364f191`.
