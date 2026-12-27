# Security and privacy

## Report a problem privately

Use the repository’s private vulnerability reporting channel if it is enabled. Otherwise contact the maintainer privately before sharing reproduction details. Include the app version, route, browser, a synthetic reproduction and the impact. Never send a résumé, a saved workspace, credentials or private application links in a public issue.

## What stays on the device

Overlap serves a static app and a public list of openings. There is no application account, server-side user database, tracking pixel, hosted model, payment service, email integration or automatic submission. GitHub Pages receives ordinary HTTP request metadata. Employer sites apply their own policies when you choose to follow a link.

- Search words, locations and review position are absent from network requests and URLs. Active filters survive navigation in memory and reset on reload. Choosing **Save this search** stores the criteria and seen posting IDs in this browser for on-site alerts. Pasted résumé text is scanned locally and discarded after detection. Only confirmed profile skill names are saved.
- The personal workspace in `overlap:v1` includes saved searches, roles, posting text, deadlines, history, notes, skills, evidence and optional links. These records are **unencrypted**. Anyone with access to this browser profile or another script on the same origin can potentially read them. The project path and cache names are not security boundaries. Avoid secrets and sensitive personal information. Use a dedicated origin before handling confidential records.
- **Clear my data** removes that local workspace after confirmation. Browser site-data settings can also remove the app and cached jobs. Neither action removes downloaded files. Other devices and browser profiles are independent. The example resets on reload.
- **Backup** creates a plain JSON file including saved searches only on request. Store it privately and delete obsolete copies. Restore only a file you trust, review its record counts and confirm in an empty, writable personal workspace. Validation checks UTF-8, schema, dates, links, limits and duplicate identities. Maximum size is 8 MiB. Files are never uploaded. An existing or concurrently changed list blocks restore. A stale tab cannot intentionally merge its changes into a newer list. Local storage has no atomic cross-tab compare-and-swap.
- If storage is unavailable, the warning means work may only last until the tab closes. Download a backup before reloading. An unreadable record stays untouched unless you confirm a reset. Do not reset data just because an older app build cannot read it.

## Release controls

The review follows applicable OWASP ASVS and Top 10 themes for input validation, access boundaries, configuration, failure handling, dependency integrity, transport and logging. It is not a certification.

- The job collector reads fixed public sources, bounds response sizes and uses timeouts. Only data is accepted. The browser validates employer identities, HTTPS destinations, dates, content lengths and posting IDs again. Display strings are rendered as text. External links use isolated browsing contexts without referrers. Confirm the destination and work rights before applying.
- Production builds bind the inline module and stylesheet to their hashes in the content security policy. Other scripts, objects, form submissions and base changes are disallowed. Only the hosted app can retrieve the same-origin feed and use the worker. The worker caches the app shell by project scope, not arbitrary traffic. The public feed cache holds only validated snapshots. A warning appears after eight days and the list expires at fourteen.
- GitHub controls response headers. Pages serves public resources with wildcard CORS. No credentialed private API exists here. Meta CSP cannot enforce frame ancestry. Use a separately hosted origin with explicit anti-framing and other controlled response headers before adding authentication or sensitive operations.
- Pin dependencies via the lockfile. Use a complete Git checkout and run `npm audit --audit-level=high` and `npm run verify` before publishing. The pattern scan covers reachable local history, index, non-ignored project files and built artifacts. It excludes dependencies, ignored private files and unreachable history. It cannot identify every possible secret. Rotate any exposed credential immediately before remediating history.
- Never put a publishing token in the repository, frontend, test fixtures or logs. The release checks require no secrets. Only the authorized maintainer or scheduled task publishes to the Pages branch. The scheduled task does not have access to private browser data. Keep it pinned to a reviewed revision.

## Monitoring and rollback

Check the Pages deployment result, hosted HTML and worker fingerprints, manifest, icons and public feed timestamp after release. Inspect the weekly task result, source coverage and any snapshot decline. There is no remote client error telemetry. Reproduce reports with synthetic data, never user storage dumps.

To roll back the app, make a new commit on the latest Pages branch restoring the last verified matching HTML, worker, manifest and icon set. Preserve the current validated feed, preview and Pages settings. Recheck bytes, fresh and cached navigation, and old saved records. Avoid rolling back to a reader incompatible with saved workspaces. For collection errors, keep the last validated public file until a fresh snapshot passes checks. Never relabel old data with a new timestamp.
