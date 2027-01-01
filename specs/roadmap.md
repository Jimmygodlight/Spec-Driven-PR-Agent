# Project Roadmap (Stacked PRs)

## Initiative Overview

**Overlap** is a working name for a private internship planning tool. A student with an afternoon free and several openings wants to know which example of their work would be worth preparing. Start with students pursuing data, business operations and software internships who have projects or coursework but little paid experience.

**Product promise** — Paste the internships you care about. See the shared skills, use work you already have, and pick one small project for the biggest remaining gap. Walk into an interview able to explain your contribution and how you checked it.

**First result** — Three of four sample roles mention SQL. The student can point to a database lab they already did or spend 45 minutes investigating why a synthetic checkout funnel looks different for guests and members. One saved example can support three applications. This counts mentions, never a probability of getting hired.

**Target branch** — `chore/workflow-setup` at `364f191` is the observed default. Base later work on the latest accepted state of the target branch. The owner requested weekly discovery on the live feature branch ahead of the application tracker. The original planner is documented in [planner.md](planner.md). The [architecture map](repo-map.md) describes the boundaries for the next milestones.

**0.4.1** expands early career sources and the program calendar, and helps returning students find additions after each weekly refresh.

## Status Legend

`planned` = candidate scope, `active` = in active-pr.md, `in-review` = audited and awaiting a decision, `merged` = accepted, `blocked` = needs a decision.

## Stacked PR Tracker

| PR # | Title | Branch | Depends on | Status | PR link |
| --- | --- | --- | --- | --- | --- |
| PR 1 | Turn saved internships into a project and evidence | `feat/overlap-first-project` | `chore/workflow-setup` | in-review | — |
| PR 1b | Discover and save employer openings with weekly updates | `feat/overlap-first-project` | PR 1 | in-review | [Live](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover) |
| PR 1c | Installable Overlap app with offline access | `feat/overlap-first-project` | PR 1b | in-review | [Install](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#install) |
| PR 1d | Numbered pages for Discover results | `feat/overlap-first-project` | PR 1c | in-review | [Discover](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) |
| PR 2 | Skill matching, employer discovery and application tracking | `feat/overlap-first-project` | PR 1d | in-review | [My roles](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#internships) |
| PR 2b | Launch audit, recovery and browser coverage | `feat/overlap-first-project` | PR 2 | in-review | [Audit](../docs/release-audit.md) |
| PR 2c | Website-first discovery and accurate student searches | `feat/overlap-first-project` | PR 2b | in-review | [Discover](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover) |
| PR 2d | Student search, eligibility, more employers, saved searches, deadlines and custom domains | `feat/overlap-first-project` | PR 2c | in-review | [Discover](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) |
| PR 2e | Secure job links, browser startup and the weekly publisher | `feat/overlap-first-project` | PR 2d | in-review | [Security](../SECURITY.md) |
| PR 2f | Privacy policy, data collection notices and security guardrails | `feat/overlap-first-project` | PR 2e | in-review | [Privacy policy](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#privacy) · [Security](../SECURITY.md) |
| PR 2g | Website verification, search recovery, deadlines and project evidence | `feat/overlap-first-project` | PR 2f | in-review | [Website checks](../docs/controls.md) |
| PR 2h | Top 500 employer directories, more internship sources and future programs | `feat/overlap-first-project` | PR 2g | in-review | [Employers](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#companies) · [Upcoming programs](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#upcoming) |
| PR 3 | Put the project brief and checks to work | `feat/practice-lab` | PR 2b | planned | — |
| PR 4 | Share the right work with each application | `feat/evidence-packets` | PR 3 | planned | — |
| PR 5 | Rehearse an interview with an AI reviewer | `feat/defend-your-work` | PR 4 | planned | — |
| PR 6 | Optional sync and student pilot | `feat/pilot-sync` | PR 5 + pilot demand | planned | — |

## Milestone Details

### PR 1 — Pick a useful project today

- **Goal** — A student can paste real text, check literal skill mentions against the source, attach prior work or open an original short practice brief. The priority updates as evidence changes.
- **Boundaries** — One local web page, transparent ranking, user-owned notes and a separate fictional example. No sign-in or external service.
- **Exit** — Meet every check in active-pr.md. In a first usability session, observe whether students understand why SQL appeared and can replace it with their own example.

### PR 1b — Discover internships

The [progress diary](../PROGRESS.md) records the first weekly feed, deployment checks and gaps in city and skill coverage. The [active spec](active-pr.md) covers the release.

The second discovery release expands coverage of Australian and U.S. IT internships, searches suburbs and technical skills, and gives students a way to broaden empty searches.

The Australian release broadens discovery to IT graduate and entry-level roles, with a separate internship filter and direct links to the Australian results.

### PR 2 — Keep the right roles in view

- **Discovery** — Match a student’s selected skills to the excerpts. Let students browse companies, estimated fields and skill demand within their search, then review one role at a time. Keep the résumé text on device and discard it after detection.
- **Tracker** — Save the source URL and local closing date. Let students record eligibility, search notes, and move a role from Saved to Applied, Interview, Offer or Closed. Preserve dates and stage history.
- **Boundaries** — Accept v1 in the storage adapter, upgrade on an intentional write, keep tracked fields separate from editable posting fields, and apply eligibility and deadline filters in `planFor`. Provide stage filters, date sorting and keyboard alternatives to dragging. Eligibility is user-set to Consider, Unsure or Exclude. Never infer immigration status.
- **Exit** — Only non-expired Saved roles marked Consider affect project ranking. Unknown dates are labeled. Today still counts through local midnight. Unsure roles have a review queue. Closing a role keeps its evidence.

### PR 3 — Practise using inspectable data

- **Goal** — Embed the checkout dataset, a self-check and an interview question. Add a time filter and a custom requirement with a user-selected source excerpt. Expand the project library only after observing repeated gaps.
- **Boundaries** — Original, synthetic datasets, brief and rubric versions, client-side checks. No privileged code execution or employer assets.
- **Exit** — Students can compare session-level results, explain a duplicated event, and save their own check. Changing a time budget reveals the best feasible option or an explicit empty state.

### PR 4 — Reuse a truthful example

- **Goal** — Select one role, review which requirements have examples, and export a one-page project note with an artifact link, individual contribution, AI assistance, limitations and verification.
- **Boundaries** — Preview, edit, redact and copy. Freeze a private copy when marking Applied so later edits cannot change what was sent. No automatic submission.
- **Exit** — Every included claim links to a user-selected example. Missing metrics remain blank. A student can omit private prompts and export a version that excludes job text and private notes.

### PR 5 — Defend your work

- **Goal** — The student opts in to a short interview about a specific decision, a test and a failure mode. A skeptical follow-up asks for an explanation if the student repeats a model answer.
- **Boundaries** — Preview and redact one excerpt and selected answers before sending. Server holds secrets, enforces size and rate limits, validates structured output and treats all posting text as untrusted data. No tools or URL fetching. Retain a local question bank for offline use.
- **Exit** — Test prompt injection, unsupported metrics, timeout and cancellation. Each question refers to the student's work or a quoted requirement. No invented experience or automated assessment of employability.

### PR 6 — Pilot only if repeat use warrants it

- **Goal** — An optional account lets one student move between a laptop and phone. Start with a small invited cohort and keep the local path.
- **Boundaries** — Authentication, private Postgres records with per-user access, explicit import, export and deletion. Never silently upload local notes.
- **Exit** — Cross-account reads and writes fail, import is idempotent, delete is testable, and the user can recover from offline edits. Require a separate decision before deployment or production migration.

## Decision before expanding

Recruit five students outside the team. Give each three current openings of their choice and observe the first session. Count an activation only if they save a real example or choose a relevant brief they can explain. Aim for four of five within ten minutes and two returning with an actual artifact within seven days. These are pilot targets, not measured outcomes. If students spend the session fixing matches, improve coverage first. If they already have good work, prioritize evidence reuse ahead of new projects. Track interviews separately as a later outcome.
