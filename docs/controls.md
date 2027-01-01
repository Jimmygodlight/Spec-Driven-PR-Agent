# Overlap website checks

## 0.4.1 · 2 January 2027 (Sydney)

- [Weekly timing](../tests/weekly.test.ts) checks the Sydney Monday schedule through the year boundary and both daylight-saving transitions. [Browser checks](../tests/browser/directory.mjs) cover returning to additions, expired postings and restoring all results.
- [Source validation](../tests/refresh.test.mjs) covers public-only comparisons, US posting details and unique IDs. [Preflight](../tests/publish-feed.test.mjs) checks the prior snapshot timestamp and every addition before writing. Comparisons survive weekly checks with zero changes.
- [Australian directories](../tests/australia.test.mjs), [Employment Hero](../tests/au-extra.test.mjs) and [employer checks](../tests/workday-extra.test.mjs) cover misleading titles, seniority, shared applications, explicit deadlines and incomplete results.

## 0.4.0 · 30 December 2026

- [Directory checks](../tests/browser/directory.mjs) reach the last position in each 500-company list, verify a matching role, restore Australian search state and ensure typed text stays out of external links. [Matching tests](../tests/directory.test.ts) cover aliases and the two Fortune ties.
- [Program checks](../tests/programs.test.ts) cover expiry, two-year placements and graduation-year exclusions. The browser suite saves a future placement to the correct application card. Accessibility and layout checks include both new sections.
- Public listing checks include the [Workday](../tests/workday-extra.test.mjs) and [JPMorgan Chase](../tests/jpmorgan.test.mjs) adapters. A successful check means the configured public search completed. It does not establish that every opening at a given company has been found.

## 0.3.3 · 30 December 2026

The current checks follow what a student does across the website. [Run them locally](../README.md#develop-locally) with `npm run verify`. To rerun just the workflows added in this release, build with `npm run build:standalone`, then run `node tests/browser/run.mjs journeys student accessibility`.

| Area | What to verify | Automated checks |
| --- | --- | --- |
| Discover | Country, metro area, career stage and skill selections agree with the cards. Every suggested way out of an empty search returns its advertised count. Paging and quick review follow the same order. | [Discover](../tests/browser/discover.mjs) · [Search logic](../tests/savedSearches.test.ts) |
| Saved searches | The unread filter survives a trip to My roles. Opening an alert leaves it unread until the student marks it as seen. A missing board cannot generate false alerts when it recovers. | [Student workflows](../tests/browser/student.mjs) |
| Navigation | From page two of Australian results, open Plan or Evidence and return. The same posting should be in the same position. Choosing a saved stage focuses that exact application. No role IDs or private terms appear in the URL. | [Cross-page workflows](../tests/browser/journeys.mjs) |
| My roles | Due soon includes today through seven days ahead using local dates. An application leaves the view on submission, exclusion or expiry. Deadline, eligibility and notes edits update filters. | [Tracker](../tests/track.test.tsx) |
| Plan and Evidence | Only eligible postings count. Inspect a source, open a project brief, record a checked example, and see the next uncovered skill. Example mode stays separate from personal work. | [Planner](../tests/browser/planner.mjs) · [Skill coverage](../tests/app.test.tsx) |
| Privacy and recovery | Open the policy before reading personal records. Preserve drafts. Reject invalid files and conflicting writes. Export, clear and restore an isolated test workspace. | [Privacy](../tests/browser/privacy.mjs) · [Security](../tests/browser/security.mjs) · [Backups](../tests/browser/backup.mjs) |
| Install and offline | Check install guidance, successive feed versions, offline restart, expiry, network recovery and portable HTML. | [Platform](../tests/browser/platform.mjs) · [Outages](../tests/browser/outages.mjs) |
| Accessibility and layout | Check important screens and dialogs with axe, keyboard focus, mobile navigation and overflow at 320, 390, 768, 1024 and 1440 pixels. | [Accessibility](../tests/browser/accessibility.mjs) · [Timing](../tests/browser/performance.mjs) |

The browser suites use synthetic records and intercept external links. Physical-device installation, manual screen-reader review and the availability of individual employer listings require separate checks. Automated tests alone cannot verify them.

## Archived 0.2.0 interaction checklist

Counts describe distinct actions by purpose and context. All instances of a repeated job row, page number, skill choice, stage selector or daily date field share one action. Different screens with different results have separate entries. Browser history and gestures count. A device-level installation is a separate manual gate, recorded below. Network scenarios, responsive widths and accessibility scans are additional tests rather than additional controls.

Each row records the rendered result in an isolated Chromium profile and its clean-checkout rerun. The section link names the executable Playwright method. Tests use loopback and synthetic jobs. External navigations are intercepted and checked for destination and tab isolation. An intercepted destination does not establish that an employer is still accepting applications. A dash indicates that the control required no specific change.

| Area and method | Control | Expected | Observed | Result | Change | Clean retest |
|---|---|---|---|---|---|---|
| [Search](../tests/browser/discover.mjs) | Role or keyword | Combine keywords and ignore case and surrounding spaces | Combined terms narrowed to Figma data roles. Long unmatched input cleared safely | PASS | Limit input and cache searchable text | PASS |
| [Search](../tests/browser/discover.mjs) | City | Include matching metro suburbs | 34 results, exact page 1 posting URLs verified | PASS | Limit input and cache searchable text | PASS |
| [Search](../tests/browser/discover.mjs) | Country | Return the exact country or combined market | Australia, U.S., Singapore, combined markets and Worldwide matched | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | Skill | Match each available skill independently, including Java vs JavaScript | All 19 counts, visible rows and All skills verified | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | U.S. | Restrict results and toggle off | 12 matching roles, then all 118 | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | Australia | Restrict results and toggle off | 101 matching roles, then all 118 | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | Past 7 days | Restrict results and toggle off | 27 matching roles, then all 118 | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | Remote | Restrict results and toggle off | 6 matching roles, then all 118 | PASS | — | PASS |
| [Role type](../tests/browser/discover.mjs) | Internships | Update role count and cards within Australia | 29 results, exact page 1 posting URLs verified | PASS | Expose count as a description | PASS |
| [Role type](../tests/browser/discover.mjs) | Graduate | Update role count and cards within Australia | 24 results, exact page 1 posting URLs verified | PASS | Expose count as a description | PASS |
| [Role type](../tests/browser/discover.mjs) | Entry level | Update role count and cards within Australia | 24 results, exact page 1 posting URLs verified | PASS | Expose count as a description | PASS |
| [Role type](../tests/browser/discover.mjs) | 1+ year | Update role count and cards within Australia | 24 results, exact page 1 posting URLs verified | PASS | Expose count as a description | PASS |
| [Role type](../tests/browser/discover.mjs) | All roles | Update role count and cards within Australia | 101 results, exact page 1 posting URLs verified | PASS | Expose count as a description | PASS |
| [Results](../tests/browser/discover.mjs) | Numbered page | Show the chosen page within the active market | 101 results, exact page 9 posting URLs verified | PASS | — | PASS |
| [Results](../tests/browser/discover.mjs) | Previous page | Return to the prior block of results | 101 results, exact page 8 posting URLs verified | PASS | — | PASS |
| [Results](../tests/browser/discover.mjs) | Go to page | Jump to any page, including one hidden by an ellipsis | 101 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Results](../tests/browser/discover.mjs) | Next page | Visit every Australian posting once across all pages | Checked all 101 posting URLs in order | PASS | — | PASS |
| [Results](../tests/browser/discover.mjs) | Sort results | Put nearest deadlines first, then restore publication order | Both sorts reset to page one, missing deadlines ordered last | PASS | — | PASS |
| [Search history](../tests/browser/discover.mjs) | Back and forward | Keep search position within this tab only | Back restored page 3 and both filters. Forward returned to Plan. Reload cleared the private search | PASS | Keep search state in memory | PASS |
| [Search](../tests/browser/discover.mjs) | Clear filters | Clear all criteria at once | 118 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | All role types | Restore exactly the suggested roles | 1 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | Remove SQL | Restore exactly the suggested roles | 15 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | Any city | Restore exactly the suggested roles | 101 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | All countries | Restore exactly the suggested roles | 6 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | All posting dates | Restore exactly the suggested roles | 1 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | Include on-site | Restore exactly the suggested roles | 101 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | Clear keyword | Restore exactly the suggested roles | 6 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [No results](../tests/browser/discover.mjs) | Show all | Restore exactly the suggested roles | 118 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | Fields | Display accurate Software engineering count for Australia | Software engineering: 26 of 101 on both bar and label | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | Companies | Display accurate Stripe count for Australia | Stripe: 67 of 101 on both bar and label | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | In-demand skills | Display accurate Python count for Australia | Python: 37 of 101 on both bar and label | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | Mobile Explore | Show field breakdown at narrow width and permit tab switching | Collapsed toolbar opened the same field counts | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | Search directory | Restrict the directory without changing role results | Unmatched search explained, mixed-case search narrowed to one field | PASS | — | PASS |
| [Explore tabs](../tests/browser/discover.mjs) | Companies | Change category and clear directory search | Stripe visible with correct count | PASS | — | PASS |
| [Explore tabs](../tests/browser/discover.mjs) | In-demand skills | Change category and clear directory search | Python visible with correct count | PASS | — | PASS |
| [Explore tabs](../tests/browser/discover.mjs) | Fields | Change category and clear directory search | Software engineering visible with correct count | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | Close directory | Dismiss without applying a filter | 101 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | Fields row | Filter jobs by the selected directory entry | 26 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | Remove fields filter | Remove one filter and retain Australia | 101 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | Companies row | Filter jobs by the selected directory entry | 67 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | Remove companies filter | Remove one filter and retain Australia | 101 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Explore](../tests/browser/discover.mjs) | In-demand skills row | Filter jobs by the selected directory entry | 37 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Match my skills | Show supported skills and prevent a blank profile save | 19 skills available, save disabled with no choices | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Résumé text | Accept pasted text without storing personal information | Text remained in the field only | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Find skills | Detect supported terms once, clear raw text and allow review | Repeated Python counted once. Input emptied after detection | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Select skills | Toggle individual skills and remove unwanted detections | Deselected Git. A quick double toggle left Java off | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Show matches first | Save approved names only and rank by match count | 118 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Search](../tests/browser/discover.mjs) | My matches | Keep only roles with at least one selected skill | 58 matched, then all rows restored in match order | PASS | — | PASS |
| [Results](../tests/browser/discover.mjs) | Best match | Restore profile order after sorting and clearing filters | 118 results, exact page 1 posting URLs verified | PASS | Reset keeps profile ordering | PASS |
| [My skills](../tests/browser/discover.mjs) | My skills count | Reopen the saved selection after refresh | Both skills restored and used for ranking | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Clear selection | Clear only the draft before confirmation | Stored skills untouched | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Cancel | Revert unsaved selections | Both selections returned on reopen | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Close | Discard unsaved résumé and return focus | Restored focus. Reopened a blank résumé field | PASS | — | PASS |
| [My skills](../tests/browser/discover.mjs) | Remove my skills | Forget the profile and reset ordering | 118 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Listings](../tests/browser/discover.mjs) | Posting excerpt | Expand the exact excerpt and collapse it again | Matched fixture text and collapsed via keyboard | PASS | — | PASS |
| [Listings](../tests/browser/discover.mjs) | Title link | Follow the exact posting in a new tab | Stripe link opened in an isolated tab with no referrer | PASS | — | PASS |
| [Listings](../tests/browser/discover.mjs) | View posting | Follow the exact posting in a new tab | Figma link opened in an isolated tab with no referrer | PASS | — | PASS |
| [Listings](../tests/browser/discover.mjs) | Save | Prefill draft without a write | Correct employer, title, excerpt and local closing date with no saved role | PASS | — | PASS |
| [Discover save draft](../tests/browser/discover.mjs) | Full posting | Keep access to the exact imported source | Stripe link opened in an isolated tab with no referrer | PASS | — | PASS |
| [Discover save draft](../tests/browser/discover.mjs) | Cancel | Discard edits without saving a draft | Fresh employer name on reopen. No write | PASS | — | PASS |
| [Discover save draft](../tests/browser/discover.mjs) | Review skill mentions | Allow a suggested planner skill to be removed | React deselected and checked against storage in the following save | PASS | — | PASS |
| [Discover save draft](../tests/browser/discover.mjs) | Save role | Persist one role with reviewed skills and the correct source | One imported role with intact link and no rejected skill | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Quick review | Use the current results page as the starting offset | Started at result 25 on page three | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | View posting | Open the current card destination | Stripe link opened in an isolated tab with no referrer | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Skip | Move one forward without saving | Result 26 displayed with original saved count | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Back | Return to the previous card | Result 25 restored | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Close | Keep pagination and restore the trigger | 118 results, exact page 3 posting URLs verified | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Swipe left | Skip in filtered order and ignore small touches | Short touch ignored, simulated left gesture picked the next filtered role | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Swipe right | Open review without automatic submission | Simulated right gesture opened the correct draft. Escape canceled only that draft | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Save | Persist after confirmation and prevent duplicate saves | Second role persisted exactly once with the original URL | PASS | Retested shared save dialog | PASS |
| [Quick review](../tests/browser/discover.mjs) | Next | Advance from a saved card | Advanced to the next unsaved posting | PASS | — | PASS |
| [Quick review](../tests/browser/discover.mjs) | Done | Reach the end, revisit the last role, then return to results | 10 results, exact page 1 posting URLs verified | PASS | — | PASS |
| [Listings](../tests/browser/discover.mjs) | Saved stage | Open the corresponding persisted application in My roles | Both roles and original URLs available in the personal tracker after reload | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | View project | Open the top suggestion by keyboard with the correct sample and duration. | Three of four roles supported the 45-minute SQL exercise. Enter opened its assignment. | PASS | — | PASS |
| [Project brief](../tests/browser/planner.mjs) | Preview the dataset | Reveal all nine synthetic checkout events and toggle closed. | Preview contained a header and nine rows. A second click hid the table. | PASS | — | PASS |
| [Project brief](../tests/browser/planner.mjs) | Download checkouts.csv | Save the same dataset shown in the preview. | Downloaded checkouts.csv matched the preview byte for byte. | PASS | — | PASS |
| [Project brief](../tests/browser/planner.mjs) | Check your answer | Explain completion rates computed from distinct sessions. | Recalculation from the download confirmed 50% guest and 100% member completion. | PASS | — | PASS |
| [Project brief](../tests/browser/planner.mjs) | Add my work | Open evidence for the project skill in practice mode. | SQL contribution received focus and the form explained the temporary scope. | PASS | — | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | Cancel | Discard a draft and return focus to the opening control. | Unsaved text did not enter storage. Focus returned to View project. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | I have an example | Save practice work for the current recommendation without writing student data. | SQL evidence promoted Python with two matching roles. Storage stayed empty. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Edit a matrix role | Open the right posting and apply an edit to the matrix. | Editing Mica Labs increased Python coverage to three of four in the example only. | PASS | Match visible wording to accessible name | PASS |
| [Plan](../tests/browser/planner.mjs) | Show source in matrix | Show the selected role’s exact excerpt for confirmed and covered skills. | SQL, Python and React cells all highlighted the clicked term in the edited role. | PASS | — | PASS |
| [Skill sources](../tests/browser/planner.mjs) | View project | Use the selected skill even when it differs from the top suggestion. | Reload restored the sample. React, Python and Excel excerpts each opened their own task and answer. | PASS | — | PASS |
| [Skill sources](../tests/browser/planner.mjs) | Edit posting | Target the exact role from a highlighted term. | The Excel source opened the fictional Mica Labs analyst role. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | My search | Switch to an empty personal workspace. | Fictional rows disappeared. No personal roles existed. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Empty workspace Add role | Start a manual role and reject missing required fields. | The empty form stayed open and flagged the required company without writing. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Cancel | Abandon a posting without creating a role. | The workspace remained empty. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Header Add role | Start a fresh manual posting from the global action. | The previous cancelled draft was absent. Title and requirements were editable. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Company | Reject overlong input and accept a corrected company. | 101 characters were rejected before storage. Surrounding spaces were accepted. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Role title | Reject overlong input and accept a corrected role title. | 101 characters were rejected. A valid role title replaced them. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Posting or requirements | Check the length and detect distinct planner skills in corrected text. | 12,001 characters were rejected. SQL and Python appeared after correction, with markup inert. | PASS | Skip matching oversized text and explain limits | PASS |
| [Role editor](../tests/browser/planner.mjs) | Closing date | Select a valid local calendar day. | Tomorrow’s local date remained selected until submission. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Review skill mentions | Keep actual requirements separate from optional or negated mentions. | Both optional and negated terms could be excluded. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Save role | Persist a single trimmed posting and its selections across refresh. | A double click created one trimmed role. Reload retained the date and zero confirmed skills. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Review roles without confirmed skills | Reach the saved posting even without a recommendation. | The tracker showed the correct company, title and due-tomorrow label. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Edit | Reopen the selected posting with existing choices and guard duplicate saves. | A duplicate differing by case and spacing was blocked. The original posting and choices reopened. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Save changes | Update an existing posting without replacing the tracking record. | The original role ID and tracking data remained. Only SQL was confirmed. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Confirmed skill | Verify which sentence supplied the skill. | The SQL chip opened the right first sentence and omitted unrelated text. | PASS | — | PASS |
| [Skill sources](../tests/browser/planner.mjs) | Add example | Target the highlighted skill without an existing record. | An empty SQL form required a contribution and saved nothing. | PASS | — | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | Personal contribution | Reject whitespace and accept a real description. | A blank contribution left the form open for correction. | PASS | — | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | How I checked it | Require a meaningful verification note. | Whitespace alone did not pass as verification. A regular note was accepted. | PASS | — | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | AI assistance | Record optional notes without affecting the chosen skill. | A separate AI note left the contribution intact. | PASS | — | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | Work sample link | Block non-HTTPS and credential-bearing links, then accept HTTPS. | Neither invalid URL was saved. A valid HTTPS link remained for submission. | PASS | — | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | Save example | Persist the four fields for one skill and refresh the plan. | All evidence fields survived reload. The covered SQL skill no longer needed a project. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Review my evidence | Navigate to the work supporting the plan. | The evidence view showed the contribution, verification and AI notes. | PASS | — | PASS |
| [Evidence](../tests/browser/planner.mjs) | Open work sample | Open the saved portfolio without leaking referrer data. | Opened the expected HTTPS destination in a separate tab with no opener or referrer. The test intercepted navigation. | PASS | — | PASS |
| [Evidence](../tests/browser/planner.mjs) | Related role | Match saved evidence to the correct role. | The role chip opened the associated SQL excerpt. | PASS | — | PASS |
| [Skill sources](../tests/browser/planner.mjs) | Edit example | Recover the saved item from its source. | The quoted source reopened the original SQL evidence. | PASS | — | PASS |
| [Evidence](../tests/browser/planner.mjs) | Add example | Show all four options with the existing record marked. | SQL was marked for editing and all three unrecorded skills were selectable. | PASS | — | PASS |
| [Evidence](../tests/browser/planner.mjs) | Choose a skill | Open the selected skill, including an already saved item, without duplicating evidence. | All four forms targeted the correct skill. Cancelling left a single SQL example. | PASS | — | PASS |
| [Evidence](../tests/browser/planner.mjs) | Edit | Save a revision without duplicating the record. | A single revised SQL example remained after reload. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Example | Keep fictional and personal changes separate. | The original sample plan remained separate. Switching back restored the covered role. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Manage roles | Open the current workspace in the tracker. | The tracker opened with the personal role. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Details & notes | Start with the correct calendar day and history. | The stored date and original save day were shown in local time. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Posting and requirements | Show the original requirements as plain text. | The disclosure toggled and displayed markup literally. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Cancel details | Discard changed fields and restore focus. | The note remained empty and focus returned to the same role. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Application deadline | Exclude past deadlines, count today through the local day and preserve the date. | The previous local day displayed as passed and removed the role from Plan. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Review roles outside planning | Reach excluded roles and return one to consideration. | Changing yesterday to today immediately restored the role to the plan. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Eligibility | Exclude a role manually and flag it for review. | An excluded role left the plan and changing the draft to Unsure required a save. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Application notes | Allow a long local draft and review it before saving. | 4,000 characters fit. The replacement note stayed a draft. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Save details | Persist eligibility and notes without inventing stage transitions. | Reload preserved today’s date, the note, Unsure eligibility and the single original stage. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Close details | Close by icon or Escape without committing a pending edit. | Both dismissals left the saved note untouched. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Original posting | Follow the saved listing URL. | Opened the expected HTTPS destination in a separate tab with no opener or referrer. The test intercepted navigation. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Full posting | Reach the same source in the saved role editor. | Opened the expected HTTPS destination in a separate tab with no opener or referrer. The test intercepted navigation. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Sort my roles | Order by closing date, then restore most recent save. | Today’s role came first by deadline. Last saved put the imported role back first. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Search my roles | Find records using mixed-case tokens in company, skills, notes and location. | Mixed terms matched a personal role, location found the import, and an absent word showed zero results. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Show all roles | Recover from an empty search without deleting records. | The query cleared and both saved records returned. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Review all roles | Reach all applications when only a subset qualifies. | A single planning role led to both records, including the Unsure role. | PASS | — | PASS |
| [My roles](../tests/browser/planner.mjs) | Needs review | Isolate Unsure roles and keep focus when the last flagged case is resolved. | Resolving the only flagged role focused the empty queue control. A second click restored both roles. | PASS | Return focus when a card leaves its filter | PASS |
| [My roles](../tests/browser/planner.mjs) | Stage | Move a role between stages and retain keyboard focus when a filter removes it. | Focus stayed in the interface. Reload retained Closed and all five stages in chronological order. | PASS | Return focus when a card leaves its filter | PASS |
| [My roles](../tests/browser/planner.mjs) | Filter by stage | Show only the active stage, handle an empty stage and restore every record. | Counts and visible cards matched Saved, Applied, Interview, Offer and Closed. All roles restored both rows. | PASS | — | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | Remove | Require confirmation and move focus to the safe choice. | Focus moved to Keep and the pending edit remained uncommitted. | PASS | Separate buttons and restore keyboard focus | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | Keep | Cancel deletion without submitting, closing, or losing pending text. | The draft stayed open, the saved value remained unchanged and focus returned to Remove. | PASS | Separate buttons and restore keyboard focus | PASS |
| [Evidence editor](../tests/browser/planner.mjs) | Confirm removal | Remove only the selected evidence and reconsider that skill. | Reload showed no evidence. Both roles remained and SQL returned to the project plan. | PASS | — | PASS |
| [Plan](../tests/browser/planner.mjs) | Show all sources | Show the complete source list once support exceeds three roles. | The compact panel showed three of four SQL sources. All four were available, and new evidence promoted React. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Back during confirmation | Dismiss a pending deletion when browser history changes the workspace. | Back dismissed the confirmation without changing any saved data. | PASS | Dismiss confirmation on navigation | PASS |
| [Role editor](../tests/browser/planner.mjs) | Remove | Require confirmation and move focus to the safe choice. | Focus moved to Keep and the pending edit remained uncommitted. | PASS | Separate buttons and restore keyboard focus | PASS |
| [Role editor](../tests/browser/planner.mjs) | Keep | Cancel deletion without submitting, closing, or losing pending text. | The draft stayed open, the saved value remained unchanged and focus returned to Remove. | PASS | Separate buttons and restore keyboard focus | PASS |
| [Role editor](../tests/browser/planner.mjs) | Confirm removal | Permanently remove only one selected role and preserve work examples. | Four other roles and the work sample survived reload. The removed role was absent. | PASS | — | PASS |
| [Role editor](../tests/browser/planner.mjs) | Close | Drop a pending edit and do not change the posting on refresh. | Both closing and reloading the unfinished form preserved its last saved version. | PASS | — | PASS |
| [Clear personal data](../tests/browser/planner.mjs) | Clear my data | Show the scope and consequences of a reset without deleting anything yet. | The confirmation warned that deletion is irreversible. Records stayed intact. | PASS | — | PASS |
| [Clear personal data](../tests/browser/planner.mjs) | Cancel | Keep all personal data and recover focus. | The original records remained and focus returned to Clear my data. | PASS | — | PASS |
| [Clear personal data](../tests/browser/planner.mjs) | Confirm reset | Remove only this app’s saved work from the isolated browser profile. | No personal roles or evidence returned. A separate storage key was untouched. | PASS | — | PASS |
| [Backup](../tests/browser/backup.mjs) | Backup | Offer local recovery only in My search and identify unencrypted private data. | The fictional workspace had no backup. My search explained privacy and offered restore only. | PASS | Added local backup and verified restore | PASS |
| [Backup](../tests/browser/backup.mjs) | Close | Dismiss the file chooser dialog without data changes and restore keyboard focus. | Focus returned to Backup and storage was unchanged. | PASS | Added local backup and verified restore | PASS |
| [Backup](../tests/browser/backup.mjs) | Download backup | Download a private copy matching stored personal records, with no server request. | The downloaded JSON exactly matched the personal role, stage history, note and SQL example. No requests were sent. | PASS | Added local backup and verified restore | PASS |
| [Backup](../tests/browser/backup.mjs) | Done | Close after export without losing or clearing the original. | Original records remained byte-identical after download and dismissal. | PASS | Added local backup and verified restore | PASS |
| [Backup](../tests/browser/backup.mjs) | Backup file | Validate a selected file locally before showing counts, with no automatic save. | Rejected five invalid files. A valid file showed counts from 320 to 1440 px, without network or storage changes. | PASS | Added local backup and verified restore | PASS |
| [Backup](../tests/browser/backup.mjs) | Cancel | Discard the preview and require a fresh file choice. | Reopening showed an empty file input with no restore action. | PASS | Added local backup and verified restore | PASS |
| [Backup](../tests/browser/backup.mjs) | Confirm restore | Restore only into an empty list and refuse a concurrent update. | Reload retained the restored stage, note and evidence. An unlisted source stayed inert and a newer profile from another tab was preserved. | PASS | Added local backup and verified restore | PASS |
| [Discover](../tests/browser/outages.mjs) | Reload listings | Replace changed listings, retain validated data on failure and recover on retry | Recovered after malformed, stale and timed-out feeds. Validated 5,000 results and a final retry to one. | PASS | Bound cache waits and response size | PASS |
| [Navigation](../tests/browser/platform.mjs) | Skip to content | Reach the current main region from the keyboard. | First tab stop moved focus past the navigation. | PASS | Added keyboard bypass | PASS |
| [Navigation](../tests/browser/platform.mjs) | Plan | Reach What to build next and reopen the same view. | Opened #plan with the matching active tab after reload. | PASS | — | PASS |
| [Navigation](../tests/browser/platform.mjs) | My roles | Reach Your roles and reopen the same view. | Opened #internships with the matching active tab after reload. | PASS | — | PASS |
| [Navigation](../tests/browser/platform.mjs) | Evidence | Reach Your evidence and reopen the same view. | Opened #evidence with the matching active tab after reload. | PASS | — | PASS |
| [Navigation](../tests/browser/platform.mjs) | Discover | Reach Discover jobs & internships and reopen the same view. | Opened #discover with the matching active tab after reload. | PASS | — | PASS |
| [Navigation](../tests/browser/platform.mjs) | Overlap home | Reach What to build next and reopen the same view. | Opened #plan with the matching active tab after reload. | PASS | — | PASS |
| [Help](../tests/browser/platform.mjs) | How it works | Explain sources, scoring, application status and storage. | Read the rules and privacy notice from the dialog. | PASS | — | PASS |
| [Help](../tests/browser/platform.mjs) | Close | Dismiss without modifying the workspace. | Focus returned to Help, storage remained empty. | PASS | — | PASS |
| [Install](../tests/browser/platform.mjs) | Install app | Open instructions and keep the current page. | Opened the install guide from Plan. | PASS | — | PASS |
| [Install](../tests/browser/platform.mjs) | Android | Change the visible installation steps. | Displayed Android instructions including three-dot. | PASS | — | PASS |
| [Install](../tests/browser/platform.mjs) | iPhone / iPad | Change the visible installation steps. | Displayed iPhone / iPad instructions including Share. | PASS | — | PASS |
| [Install](../tests/browser/platform.mjs) | Computer | Change the visible installation steps. | Displayed Computer instructions including Edge. | PASS | — | PASS |
| [Install](../tests/browser/platform.mjs) | Close installation guide | Restore the trigger or resolve the install shortcut to Discover. | Both trigger and #install paths recovered correctly. | PASS | — | PASS |
| [Install](../tests/browser/platform.mjs) | Install Overlap prompt handler | Consume one browser install event once and keep help after dismissal. | One simulated prompt call. Device guide remained available. | PASS | — | PASS |
| [Recovery](../tests/browser/platform.mjs) | Reset stored data | Preserve an invalid record until confirmed. | Cancel preserved the original bytes, confirmation cleared only test data. | PASS | — | PASS |
| [Recovery](../tests/browser/platform.mjs) | Reload Overlap | Recover from a controlled render fault without deleting saved work. | Rendered recovery without disclosing exception details. Reload recovered the saved application. | PASS | Added error boundary and retry | PASS |
| [Offline planner](../tests/browser/platform.mjs) | Browse openings online | Open online Discover in an isolated tab from the downloaded planner. | The portable build opened the intercepted Discover URL without a dead search form. | PASS | Hide disconnected search controls | PASS |
| Device and OS | Complete native installation | Add an app icon and launch outside the browser | Headless sessions cannot install on a physical device. The manifest, instructions, prompt handler and simulated standalone layout were checked separately. | BLOCKED | — | BLOCKED |

## Inapplicable features

No account creation, login, logout, password reset, expiring auth session, server-side database, remote profile sync, billing, currency conversion, notification service, hosted model, real-time hiring status or theme toggle exists. The interface uses a single light theme. File interactions are local JSON backup and restore plus the practice CSV download. The only recurring task checks the public feed. Its production schedule is separate from this test suite.
