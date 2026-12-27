# Security and privacy

## Report a problem privately

Use the repository’s private vulnerability reporting channel if it is enabled. Otherwise contact the maintainer privately before sharing reproduction details. Include the app version, route, browser, a synthetic reproduction and the impact. Never send a résumé, a saved workspace, credentials or private application links in a public issue.

## What stays on the device

Overlap serves a static app and a public list of openings. There is no application account, server-side user database, tracking pixel, hosted model, payment service, email integration or automatic submission. GitHub Pages receives ordinary HTTP request metadata. Employer sites apply their own policies when you choose to follow a link.

- Search words, locations and review position are absent from network requests and URLs. Active filters survive navigation in memory and reset on reload. Choosing **Save this search** stores the criteria and seen posting IDs in this browser for on-site alerts. Pasted résumé text is scanned locally and discarded after detection. Only confirmed profile skill names are saved.
- The personal workspace in `overlap:v1` includes saved searches, roles, posting text, deadlines, history, notes, skills, evidence and optional links. These records are **unencrypted**. Anyone with access to this browser profile or another script on the same origin can potentially read them. The project path and cache names are not security boundaries. Avoid secrets and sensitive personal information. Use a dedicated origin before handling confidential records.
- **Clear my data** removes that local workspace after confirmation. Browser site-data settings can also remove the app and cached jobs. Neither action removes downloaded files. Other devices and browser profiles are independent. The example resets on reload.
- **Backup** creates a plain JSON file including saved searches only on request. Store it privately and delete obsolete copies. Restore only a file you trust, review its record counts and confirm in an empty, writable personal workspace. Validation checks UTF-8, schema, dates, links, limits and duplicate identities. Maximum size is 8 MiB. Files are never uploaded. The preview flags posting links that cannot be revalidated. Overlap preserves the original records while disabling those links in the planner and tracker. The backup file can still contain those URLs. An existing or concurrently changed list blocks restore. A stale tab cannot intentionally merge its changes into a newer list. Local storage has no atomic cross-tab compare-and-swap.
- If storage is unavailable, the warning means work may only last until the tab closes. Download a backup before reloading. An unreadable record stays untouched unless you confirm a reset. Do not reset data just because an older app build cannot read it.

## Employer and evidence links

Treat job descriptions and downloaded backups as untrusted. Active posting links must match an accepted board, HTTPS destination and posting ID format. If a provider includes the ID in its URL, it must match the saved ID. Descriptive links from Prosple, WTW and Employment Hero have no verifiable ID in their path. Only the permitted host, path and ID format can be checked offline. Personal evidence links are separate, user-supplied HTTPS addresses. Inspect the destination before sharing personal information. Overlap never asks for money, account passwords or government identification.

## Release controls

The review follows applicable OWASP ASVS and Top 10 themes for input validation, access boundaries, configuration, failure handling, dependency integrity, transport and logging. It is not a certification.

- The job collector reads fixed public sources, bounds response sizes and uses timeouts. Only data is accepted. The browser validates employer identities, HTTPS destinations, dates, content lengths and posting IDs again. Display strings are rendered as text. External links use isolated browsing contexts without referrers. Confirm the destination and work rights before applying.
- Production builds bind the inline module and stylesheet to their hashes in the content security policy. Other scripts, objects, form submissions and base changes are disallowed. Only the hosted app can retrieve the same-origin feed and use the worker. The worker caches the app shell by project scope, not arbitrary traffic. The worker checks the size, media type and SHA-256 digest of each offline asset at installation and again before serving it from storage. A deployment may serve the new online page while the previous worker still controls the tab. The previous cache stays pinned until the new worker installs. These checks rely on a trusted deployment.

- Feed responses must be complete, same-origin JSON in valid UTF-8 and at most 32 MiB after decompression. Unrecognised fields, misleading text direction overrides and malformed URLs fail validation. A failed update can use a previously validated snapshot. A warning appears after eight days and the list expires at fourteen.
- GitHub controls response headers. Pages serves public resources with wildcard CORS. No credentialed private API exists here. When embedded, the application shows a fixed message before opening the workspace, fetching jobs or registering its worker. Meta CSP cannot enforce frame ancestry. This application check has a narrower scope than an HTTP `frame-ancestors` policy. Use a separately hosted origin with explicit anti-framing and other controlled response headers before adding authentication or sensitive operations.
- Pin dependencies via the lockfile. Use a complete Git checkout and run `npm audit --audit-level=high` and `npm run verify` before publishing. The release check rejects unexpected public files, including backup JSON, source maps and temporary output. The pattern scan covers reachable local history, index, non-ignored project files and built artifacts. It excludes dependencies, ignored private files and unreachable history. It cannot identify every possible secret. Rotate any exposed credential immediately before remediating history.
- Never put a publishing token in the repository, frontend, test fixtures or logs. The release checks require no secrets. Only the authorized maintainer or scheduled task publishes to the Pages branch. The scheduled task does not have access to private browser data. Keep it pinned to a reviewed revision.

## Weekly publication

1. Use the reviewed revision on Node 24. Run `node --test tests/*.test.mjs`, then `node --use-env-proxy --use-system-ca scripts/refresh.mjs`. Never use job text as instructions.
2. Run `node scripts/publish-feed.mjs` without arguments. This compares the candidate with the deployed feed in a disposable checkout and returns a `reviewId`. Review employer links, coverage, changes and dates. Preserve the live file if checks fail.
3. Only an authorised publisher may run `node scripts/publish-feed.mjs --publish <reviewId>`. Substitute the exact 64-character value from the reviewed preflight. The value binds the candidate bytes, deployed feed and Pages commit. It grants no GitHub permissions. If any input changes, start the review again.
4. Confirm the Pages build and check the live timestamp and counts. If publication is uncertain, inspect the branch and deployment before retrying. Never force a push.

## Monitoring and rollback

Check the Pages deployment result, hosted HTML and worker fingerprints, manifest, icons and public feed timestamp after release. Inspect the weekly task result, source coverage and any snapshot decline. There is no remote client error telemetry. Reproduce reports with synthetic data, never user storage dumps.

To roll back the app, make a new commit on the latest Pages branch restoring the last verified matching HTML, worker, manifest and icon set. Preserve the current validated feed, preview and Pages settings. Recheck bytes, fresh and cached navigation, and old saved records. Avoid rolling back to a reader incompatible with saved workspaces. For collection errors, keep the last validated public file until a fresh snapshot passes checks. Never relabel old data with a new timestamp.
