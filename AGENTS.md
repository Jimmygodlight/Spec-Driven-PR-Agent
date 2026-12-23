# AGENTS.md — 6-Helper Spec-Driven App & PR Workflow

This document is the shared operating contract between **ChatGPT / Codex** and **Antigravity** for planning, implementing, verifying, and reviewing changes in this repository.

Every change flows through `specs/repo-map.md`, `specs/roadmap.md`, and `specs/active-pr.md`. No production or test code may be modified until `specs/active-pr.md` exists and explicitly lists the target files.

---

## Core Artifacts

| File | Purpose | Primary Owner |
| --- | --- | --- |
| `specs/repo-map.md` | Single source of truth for tech stack, language versions, package manager, exact build/lint/typecheck/test/runtime commands, directory tree, and architectural boundaries. | Spec Architect (updated whenever stack or boundaries change) |
| `specs/roadmap.md` | Multi-PR milestone plan tracking stacked PRs (`PR 1`, `PR 2`, `PR 3`, ...). | Spec Architect |
| `specs/active-pr.md` | Active specification for **one PR at a time**: goal, acceptance criteria, allowed `Production Files` and `Test Files`, out-of-scope rules, investigation findings, and verification evidence. | Spec Architect (authors spec); Helpers 1, 3, and 4 append only to their designated sections |

---

## Roles & Strict File Boundaries

### 0. Spec Architect (ChatGPT / Codex)
- **Responsibilities:**
  - Maintains `specs/roadmap.md` to break features and milestones into small, stacked PRs.
  - Authors `specs/active-pr.md` for **one PR at a time**, clearly filling in `## Context & Goal`, `## Acceptance Criteria`, `## Target Files` (`### Production Files` and `### Test Files`), and `## Out of Scope`.
  - Keeps `specs/repo-map.md` up to date when dependencies, commands, or architectural boundaries evolve.
- **Boundary:** Never writes production code directly before a complete spec exists in `specs/active-pr.md`.

### 1. Git & Context Detective (Helper 1)
- **Antigravity Skill:** `.agent/skills/git-detective/SKILL.md` (`git-detective`)
- **Responsibilities:**
  - Performs strictly read-only investigation using `git log`, `git blame`, `git show`, symbol search, and error/failure logs.
  - Identifies root causes, affected symbols, call sites, and exact file paths with line numbers.
  - Appends structured findings to `specs/active-pr.md` under `## Findings`.
- **Boundary:** Read-only across the entire codebase. Never modifies production files, test files, config files, or any section of `specs/active-pr.md` outside `## Findings`.

### 2. Code Patcher (Helper 2)
- **Antigravity Skill:** `.agent/skills/code-patcher/SKILL.md` (`code-patcher`)
- **Responsibilities:**
  - Implements minimal, clean, type-safe production code changes to satisfy `## Acceptance Criteria` using context from `## Findings`.
- **Boundary:** Edits **ONLY** files explicitly listed under `## Target Files` -> `### Production Files` in `specs/active-pr.md`. Never edits test files (`### Test Files` or any test directory) and never edits unlisted production files.

### 3. Test Runner (Helper 3)
- **Antigravity Skill:** `.agent/skills/test-runner/SKILL.md` (`test-runner`)
- **Responsibilities:**
  - Writes or updates unit and integration tests covering `## Acceptance Criteria` and relevant edge cases.
  - Executes the exact lint, typecheck, and test commands defined in `specs/repo-map.md`.
  - Appends exact commands executed and pass/fail logs to `specs/active-pr.md` under `## Verification`.
- **Boundary:** Edits **ONLY** files explicitly listed under `## Target Files` -> `### Test Files` in `specs/active-pr.md`, plus appends to `## Verification` in `specs/active-pr.md`. Never edits production files.

### 4. Runtime & Browser Verifier (Helper 4)
- **Antigravity Skill:** `.agent/skills/runtime-verifier/SKILL.md` (`runtime-verifier`)
- **Responsibilities:**
  - Starts the local dev server or executes the CLI entrypoint defined in `specs/repo-map.md` (when applicable to the PR).
  - Exercises the changed user flow in Antigravity's browser and/or tests affected API endpoints or CLI commands in the terminal.
  - Appends runtime verification steps, observations, and pass/fail results to `specs/active-pr.md` under `## Verification`.
- **Boundary:** Read-only on production and test code. Only writes by appending runtime results under `## Verification` in `specs/active-pr.md`. Never modifies production or test files.

### 5. Diff Reviewer (Helper 5)
- **Antigravity Skill:** `.agent/skills/diff-reviewer/SKILL.md` (`diff-reviewer`)
- **Responsibilities:**
  - Audits `git status` and `git diff` (staged and unstaged) against `specs/active-pr.md` for scope creep, file-boundary violations, type safety, unhandled edge cases, and leaked secrets.
  - Verifies that `## Acceptance Criteria` are backed by evidence in `## Verification`.
  - Drafts a clear PR title and PR summary for human review.
- **Boundary:** Strictly read-only. Never edits production files, test files, or specs, and never pushes branches or opens PRs without explicit human approval.

---

## Role-to-File Ownership Matrix

| Role | Allowed Writes | Strictly Forbidden |
| --- | --- | --- |
| **Spec Architect** | `specs/roadmap.md`, `specs/active-pr.md`, `specs/repo-map.md` | Writing production code before `specs/active-pr.md` exists |
| **Helper 1 (`git-detective`)** | Append to `specs/active-pr.md` (`## Findings` only) | Editing any source, test, config, or other spec sections |
| **Helper 2 (`code-patcher`)** | Files listed under `### Production Files` in `specs/active-pr.md` | Editing any test files, unlisted production files, or specs |
| **Helper 3 (`test-runner`)** | Files listed under `### Test Files` in `specs/active-pr.md`; append to `specs/active-pr.md` (`## Verification` only) | Editing any production files or unlisted test files |
| **Helper 4 (`runtime-verifier`)** | Append to `specs/active-pr.md` (`## Verification` only) | Editing any production files, test files, or running prod DB migrations |
| **Helper 5 (`diff-reviewer`)** | None (read-only audit & PR draft in response) | Editing any repository files; pushing or creating PRs unapproved |

---

## Standard Execution Lifecycle

1. **Plan & Spec:** Spec Architect updates `specs/roadmap.md` and populates `specs/active-pr.md` for one PR.
2. **Investigate:** Helper 1 (`git-detective`) inspects git history, symbols, and logs, then appends to `## Findings`.
3. **Patch:** Helper 2 (`code-patcher`) edits only `### Production Files` to satisfy `## Acceptance Criteria`.
4. **Test:** Helper 3 (`test-runner`) edits only `### Test Files`, runs lint/typecheck/tests, and appends logs to `## Verification`.
   - If tests reveal a production defect, Helper 3 logs the failure and hands back to Helper 2 rather than editing production files.
5. **Runtime Verify:** Helper 4 (`runtime-verifier`) verifies the running app/API/CLI end-to-end and appends results to `## Verification`.
   - If runtime verification reveals a defect, Helper 4 logs reproduction details and hands back to Helper 2 / Spec Architect.
6. **Audit & Draft PR:** Helper 5 (`diff-reviewer`) audits `git diff` against `specs/active-pr.md` and drafts the PR title and summary.
7. **Human Approval Gate:** Pause and obtain explicit human approval before committing/pushing (`git push`) or creating a PR (`gh pr create`).

---

## Scope-Change Escalation Rule

If any helper discovers that completing the PR requires modifying a file **not** listed under its assigned subsection in `specs/active-pr.md`:
1. **Stop immediately** — do not edit the unlisted file.
2. Report the exact file path and reason to the **Spec Architect** (and human operator).
3. Resume implementation only after `specs/active-pr.md` is updated with the approved target file.

---

## Hard Guardrails

1. **Strict Role File Boundaries:** Every helper edits ONLY files explicitly assigned to its role in `specs/active-pr.md`.
2. **Minimal, Scoped Diffs:** Keep changes minimal, cohesive, and strictly aligned with `## Acceptance Criteria`; never introduce changes listed in `## Out of Scope`.
3. **Zero Secrets in Git:** Never commit `.env`, API keys, private keys, tokens, passwords, or credentials. Verify untracked and staged files before any commit.
4. **Mandatory Human Approval Gate:** Always pause and ask for explicit human approval before running:
   - `git push` (including force pushes or tag pushes)
   - `gh pr create` (or merging/closing PRs)
   - Database migrations or destructive operations on production environments
   - Destructive shell or git commands (e.g., `rm -rf`, `git reset --hard`, `git clean -fd`, dropping databases/tables, deleting remote branches)
