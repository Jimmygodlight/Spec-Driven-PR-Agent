# Changelog

## 0.4.1 · 2 January 2027 (Sydney)

- Compare the latest check with the previous public snapshot. Filter by additions, see the next scheduled check in Sydney time and keep saved-search alerts independent.
- Expand from 125 to 170 sources, including 27 Workday boards and 18 additional SmartRecruiters, Greenhouse, Ashby and Lever boards. Check US placements on two existing boards and Australian early-career roles on five more.
- Add four Australian directory categories and more Sydney suburbs. Check technical titles on the detail page and exclude stale deadlines in employer text.
- Expand the [program calendar](docs/programs.md) from 22 to 36 notices. Search the timing notes and filter by intake year.
- Validate every added ID and the comparison timestamp against the deployed file before publication. Existing saved data and older snapshots remain readable.

## 0.4.0 · 30 December 2026

- Search three ranked employer lists by name or rank. See which companies have current results, which boards were checked and which employers need a separate search.
- Explore upcoming programs by year and location. View employer announcements separately from dated listings that can be saved in My roles.
- Expand from 72 to 125 sources, including 35 additional Workday career sites, JPMorgan Chase campus postings and 17 Greenhouse and Ashby boards.
- Add five Australian search categories. Preserve the weekly feed and backup formats. Explain outbound directory searches in the privacy policy.

## 0.3.3 · 30 December 2026

- Recover from an empty search with counted suggestions that change one or two filters.
- Return to the same Discover view and page, including new matches. Jump from a saved posting to the matching application.
- Find upcoming applications with **Due soon** in My roles. Use **Clear search** to keep the current stage or deadline filter.
- See how many skills in your plan have examples. Open a project brief or record your work directly from Evidence.
- Use **Back to search** from the footer and identify each view by its browser tab title. No changes to the feed, saved data format or hosting.

## 0.3.2 · 27 December 2026

- Read the [privacy policy](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#privacy) online or offline. See how GitHub Pages logs visits, what stays in your browser and how to delete saved records.
- Check privacy notices before entering personal information. Opening a form’s policy link keeps the draft intact.
- Keep unknown links out of the workspace and reject ambiguous or excessively nested backups.
- Restrict client environment access and check for credential files and named personal backups before release. Include an optional pre-commit check.

## 0.3.1 · 27 December 2026

- Keep the planner closed inside embedded pages. Flag unverified posting links before backup restore and preserve the associated roles and notes.
- Validate complete JSON responses and verify the offline page, manifest and icons against the installed build. Reject unexpected public files during release.
- Require a matching preflight review ID for every weekly publication. A changed candidate or Pages revision requires a new review.

## 0.3.0 · 27 December 2026

- Search for related software roles with SWE, developer and programmer terms. Expanded Australian coverage through Employment Hero and more Prosple categories.
- Filter by work rights and read the source wording. Find confirmed deadlines in the next seven days and automatically remove expired opportunities from live results.
- Save up to eight searches, review new matches on return and include searches in personal backups.
- Added a branded sharing image and a validated HTTPS domain setting for future deployments.

## 0.2.1 · 27 December 2026

- Made the website the main experience. The logo returns to Discover and optional installation moved to the footer. Press Enter or use the phone’s result count to jump to matches.
- Searches like “software internships” and “entry level” now use the same categories as the role tabs. Short technical keywords have stronger word boundaries.
- Added a Tech roles filter, title-first ordering and short excerpts that show why less obvious results matched. The existing snapshot, weekly collector and personal data format are unchanged.

## 0.2.0 · 27 December 2026

- Fixed a form bug that could save unconfirmed role and evidence edits when choosing Keep. Navigating away now dismisses the previous page’s confirmation. Keyboard focus follows the action after filtering, cancelling or returning.
- Discover remembers filters and page position in the open app. Clearing filters restores Best match when a profile exists. The portable planner shows a direct link instead of inactive search fields.
- Added a local JSON backup, validated restore to an empty list and an explicit recovery screen. Existing records remain readable.
- Bounded storage waits and response sizes. Tightened date checks, SmartRecruiters pagination and text extraction. Restricted both script and style execution to the built hashes.
- Added a keyboard shortcut to main content, clearer counts, reduced motion support, loading space, sharing metadata and reusable browser, accessibility, performance and release checks.

## 0.1.0 · Prior releases

The initial planner, public weekly discovery, installable app, numbered search results, matching, quick review and tracker are described in the [development diary](PROGRESS.md).
