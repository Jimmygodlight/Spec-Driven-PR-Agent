# Repository Map

> **Maintenance Rule:** Keep this file synchronized whenever a PR introduces a new tech stack, package manifest, toolchain command, or top-level architectural boundary. Helpers rely on this file as the single source of truth for commands and boundaries.

## Repository Status

- **Inspection State:** Greenfield repository (`main` branch, no commits yet).
- **Detected Manifests / Configs:** None found (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `pom.xml`, `tsconfig.json`, etc. are not present yet).
- **Application Source Code:** None yet (workflow scaffolding only).

---

## Tech Stack, Language Versions & Package Manager

| Category | Detected Value | Notes |
| --- | --- | --- |
| Primary Language(s) | _Not initialized yet_ | Update when PR 1 scaffolds the application. |
| Runtime / Language Version(s) | _Not pinned yet_ | Record pinned versions (e.g., `.nvmrc`, `.python-version`, `rust-toolchain.toml`, `engines`). |
| Framework(s) | _Not initialized yet_ | e.g., Next.js, FastAPI, Express, Axum, etc. |
| Package Manager | _Not initialized yet_ | Record exact manager and lockfile (e.g., `pnpm` + `pnpm-lock.yaml`, `uv` + `uv.lock`, `cargo` + `Cargo.lock`). |
| Database / Storage | _Not initialized yet_ | Record ORM, migration tool, and local dev database setup. |

---

## Exact Commands

> **Status:** No application build, lint, typecheck, test, or runtime commands are configured yet. Populate exact executable commands below as soon as the project manifest is created so **Test Runner (Helper 3)** and **Runtime & Browser Verifier (Helper 4)** run verified commands without guessing.

| Purpose | Exact Command | Working Directory | Notes |
| --- | --- | --- | --- |
| Install Dependencies | _TBD (no manifest yet)_ | `.` | Populate after stack initialization |
| Build | _TBD (no manifest yet)_ | `.` | Populate after stack initialization |
| Lint | _TBD (no manifest yet)_ | `.` | Populate after stack initialization |
| Typecheck | _TBD (no manifest yet)_ | `.` | Populate after stack initialization |
| Unit Tests | _TBD (no manifest yet)_ | `.` | Populate after stack initialization |
| Integration Tests | _TBD (no manifest yet)_ | `.` | Populate after stack initialization |
| Dev Server / CLI Entrypoint | _TBD (no manifest yet)_ | `.` | Used by Runtime & Browser Verifier (Helper 4) |

---

## Directory Tree

Repository structure up to 3 levels deep (excluding `.git/`, dependencies, and build outputs such as `node_modules/`, `.venv/`, `dist/`, `build/`, `target/`):

```text
.
├── .agent/
│   └── skills/
│       ├── code-patcher/
│       ├── diff-reviewer/
│       ├── git-detective/
│       ├── runtime-verifier/
│       └── test-runner/
├── AGENTS.md
└── specs/
    ├── active-pr.md
    ├── repo-map.md
    └── roadmap.md
```

---

## Core Architectural Boundaries

### Active Workflow & Specification Boundaries

| Boundary | Path(s) | Owner / Allowed Editors | Responsibility |
| --- | --- | --- | --- |
| Workflow Contract | `AGENTS.md` | Human / Spec Architect | Shared rules, role definitions, file boundaries, and guardrails |
| Specs & Plans | `specs/roadmap.md`, `specs/repo-map.md`, `specs/active-pr.md` | Spec Architect (primary); Helpers 1, 3, 4 append only to designated sections of `specs/active-pr.md` | Multi-PR roadmap, repo metadata, active PR spec, findings, and verification logs |
| Antigravity Skills | `.agent/skills/*/SKILL.md` | Human / Spec Architect | Role-specific runbooks enforcing helper boundaries |

### Application Boundaries (To Be Populated on Scaffolding)

| Layer / Boundary | Path(s) | Responsibility | Notes |
| --- | --- | --- | --- |
| Frontend / UI | _TBD_ | Client pages, components, styles, and browser interactions | Verified by Helper 4 in Antigravity browser |
| Backend / API | _TBD_ | HTTP/RPC handlers, services, business logic | Verified by Helper 3 & Helper 4 |
| Database / Schema | _TBD_ | Data models, schema definitions, local migrations | Production migrations require explicit human approval |
| Shared Types / Contracts | _TBD_ | Shared DTOs, schemas, validation types | Audited for type safety by Helper 5 |
| Automated Tests | _TBD_ | Unit and integration test suites | Owned exclusively by Helper 3 (`Test Files`) |
