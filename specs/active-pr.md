# PR Spec

**Weekly internship discovery** on `feat/overlap-first-project` after `16db2a2`. The owner requested ongoing live weekly updates to the existing GitHub Pages app. Keep the workflow default untouched. The [planner spec](planner.md) preserves the initial requirements and checks.

## Context & Goal

Help students find actual internships on public employer boards and use the existing private planner. A scheduled Codex agent runs the collector, audits the public results, and publishes only the validated data file on the existing Pages branch. The planner stays deterministic. No student records are needed to discover openings.

## Acceptance Criteria

- [x] AC1. Fetch public Greenhouse, Ashby and SmartRecruiters board APIs. Identify internships and co-ops, exclude obvious staff roles, expired deadlines, unlisted and malformed entries. Preserve distinct employer identifiers, dates, locations, brief plain-text excerpts and trustworthy application links. No inferred requirements or invented dates.
- [x] AC2. Validate snapshots at collection and in the browser. Rebuild from successfully checked boards, remove disappeared roles, disclose partial coverage, refuse failed or implausibly empty results and keep the last public snapshot on failure. Hide expired roles between refreshes. Flag stale data and handle missing data without disrupting planning.
- [x] AC3. Provide a prominent direct link to Discover, keyword, city, skill and country filters with Worldwide as the default and priority for the US and Australia, posting dates, employer links, result counts and mobile-friendly navigation. Show freshness and explain weekly limits. Support long-lived tabs and a manual reload. Keep the example clearly separate.
- [x] AC4. Save to My search with review of matched skills and a recoverable source link. Prevent duplicate saves and retain distinct location variants. Preserve existing v1 records, manual editing, role removal and evidence. Local user input never travels with feed requests.
- [x] AC5. Cover ingestion, privacy, validation, time boundaries, partial failures, saved data and interactions with automated tests. Verify live desktop and mobile journeys and production packaging. Keep the offline planner usable.
- [x] AC6. Publish reviewed app and first snapshot on GitHub Pages, activate one weekly Codex task, document its scope and confirm scheduling. The only recurring write authorized by this request is `internships.json` on `gh-pages` in Jimmygodlight/Spec-Driven-PR-Agent. Never force a push, change the default branch or create or merge a PR.
- [x] AC7. Publish a dated progress diary linked from the project README. Ground milestones in test logs and releases, and reproduce the Sydney and Excel filter result against the published snapshot. Leave the live app, feed and schedule unchanged.

## Target Files

The architect maintains the three current specs plus `specs/planner.md`. Original workflow files and skills stay unchanged.

### Production Files

- `.gitignore`
- `README.md`
- `PROGRESS.md`
- `package.json`
- `tsconfig.json`
- `scripts/standalone.mjs`
- `scripts/refresh.mjs`
- `scripts/publish-feed.mjs`
- `src/boards.ts`
- `src/feed.ts`
- `src/Discover.tsx`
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
- Pages branch only: `index.html`, `internships.json`, `discover.png`

### Test Files

- `tests/refresh.test.mjs`
- `tests/publish-feed.test.mjs`
- `tests/feed.test.ts`
- `tests/discover.test.tsx`
- `tests/app.test.tsx`
- `tests/storage.test.ts`
- `tests/workspace.test.ts`

## Out of Scope

Accounts, paid API calls, credentials in the app, scraping private content, emailing employers, automatic applications, remote storage of personal data, generating fake jobs or writing to the workflow branch. No claim of complete coverage or second-by-second status.

## Findings

- The clean branch at `16db2a2` contains the local planner. The public site at `83b7899` is an HTML snapshot with connect-src disabled. Only allow same-origin retrieval for the static feed. The original workflow branch at `364f191` is still the default.
- The current planner processes four skills and stores a strict v1 schema. Use a job-specific source identifier and preserve it through edits. Public board APIs support stable posting IDs. Individual postings can close before the next weekly update.
- Read-only API probes found published roles across multiple countries. Use a scheduled Codex task so refreshes work independently of user traffic and require no workflow on the default branch.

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
