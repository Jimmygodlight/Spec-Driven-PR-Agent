# Overlap development diary

[Open Discover](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover) · [Try the planner](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#plan) · [Roadmap](specs/roadmap.md)

Overlap started with a question. If a student has one afternoon and several internship applications, which project would give them something useful to discuss in the most interviews?

## 23 December 2026 · A first working planner

We started with a [repository containing the development workflow](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/364f19149729126501108b3fe905834987f9bf0d). The first prototype let students paste internship descriptions, review mentions of SQL, Python, Excel and React, and attach examples of work they had already done.

Four fictional postings gave us a repeatable test. Three mentioned SQL, so the planner suggested a 45-minute checkout analysis. Once we recorded a SQL example, Python moved to the top. Keeping the employer excerpts beside each suggestion made the ranking easy to check.

**Result.** [49 tests passed](specs/planner.md#initial-automated-checks-2026-12-23). The first browser checks covered desktop, mobile and offline use.

## 24 December 2026 · Protecting saved work

We separated the sample data, ranking rules and browser storage. A student can experiment with the fictional roles without changing their own list. If another tab changes a saved record, the older tab keeps its draft visible and warns before it can overwrite the newer work.

**Result.** [76 tests passed](specs/planner.md#architecture-verification-2026-12-24), including tests for blocked storage, malformed records and conflicting edits.

## 25 December 2026 · From prototype to public app

The preview was hard to access. We [published the planner on GitHub Pages](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51751131900) so anyone could try it in a browser. We also packaged an offline version with its fonts and icons included.

The planner still depended on students finding jobs elsewhere. We added [Discover](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/645bf1df5eed7a10b5b109c85ea0fdbdc978aa90) to search employer postings, open the original listing and save a reviewed excerpt to **My search**. A saved role keeps its application link even after it disappears from the public list.

### What the first release covered

The first 19 boards produced 186 postings and no Australian matches. We added nine boards, including employers recruiting in Australia. One listing was still marked active after the closing date in its description, so we added a check for that deadline format.

| Measure | [Published snapshot, 25 December at 08:14 UTC](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/3d9789d2353737c65984aa3675867ab7c0393262/internships.json) |
| --- | ---: |
| Employer boards checked | 28 |
| Employers with matching postings | 24 |
| Distinct postings worldwide | 209 |
| U.S. matches | 141 |
| Australian matches | 7 |

Country counts can overlap when a role lists several locations. The weekly feed covers selected employers on Greenhouse, Ashby and SmartRecruiters. An employer may close a role between checks.

### Why a Sydney search could show zero

The country buttons show totals before the other filters apply. The city field looks for text in the employer's location label. The skill filter checks the short excerpt saved with the posting.

| Search in the release snapshot | Matches |
| --- | ---: |
| Sydney with all skills | 1 |
| Sydney with Excel | 0 |
| Australia with Excel | 0 |
| Worldwide with Excel | 11 |

The one listing labeled Sydney mentioned Python. Two other Greater Sydney roles used the suburb names Marsden Park and Kings Park. Clearing the city and skill filters and selecting **Australia** surfaced all seven Australian matches. A zero here tells us about the coverage of this feed and its excerpts. It cannot tell us how many such internships exist across Sydney.

### How we checked the release

[104 automated tests passed](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/8bc2128f586c6bbec1c5719c3b286bb8f0423c4d/specs/active-pr.md#verification). We tested the [live release](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51754101247) at desktop and phone widths, including country filters, deadline sorting, saving a role and reopening its original link after a reload.

We scheduled a Codex agent to review public listings on Monday mornings in Sydney. The collector fetches employer data and checks for duplicates, invalid links, expired deadlines and large drops in coverage. The planner ranks confirmed skills locally using fixed rules. Search terms and personal notes stay in the browser.

A dry run from a clean checkout matched all 209 published postings. As of this entry, the first unattended run was scheduled for 28 December. [Refresh procedure and safeguards](specs/repo-map.md#weekly-discovery)

## 25 December 2026 · A wider search for a first IT role

The first Sydney search returned one role, even though two more postings listed suburbs in Greater Sydney. We expanded the employer list and taught the city filter to recognize those suburbs. The opening line now tells uni students and graduates that Overlap is for people looking for their first IT role in Australia or the U.S.

| What we checked | First release | Expanded snapshot |
| --- | ---: | ---: |
| Employer boards checked | 28 | 56 |
| Distinct posting links worldwide | 209 | 466 |
| United States | 141 | 347 |
| Australia | 7 | 17 |
| Sydney, including recognized suburbs in the expanded search | 1 | 11 |
| Sydney with Excel | 0 | 0 |
| Worldwide with Excel | 11 | 31 |

The extra 257 openings came from broader coverage. They were not all posted this week. All 56 boards responded, and 50 had qualifying listings. The Australian results include PayPal’s cybersecurity internship, Tower Research Capital’s quantitative research internships and a University of Queensland data internship with a specific eligibility condition. These counts include other fields and multi-location roles.

The collector scans the available description for 19 skills before selecting the short excerpt. We caught a false positive from the phrase “those that excel” during review. We also kept two different postings separate when their excerpts matched but their descriptions differed.

There was still no exact Sydney and Excel match. At the time of the check, **Remove Excel** showed 11 local roles and **Any city** kept the Excel filter for 31 worldwide. Choosing Python in Sydney returned three. The page now calculates these alternatives from the current list.

All 125 automated checks passed. We tested the headline, suggestions, posting links and saving on desktop and mobile after the [deployment](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51756994246). A clean run of the [expanded collector](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/39b1df6441e1b48d8e7583fcab12696708aa2e3e) reproduced the same 466 posting IDs. The existing Monday task now uses this version. [Verification notes](specs/active-pr.md#verification)

## 25 December 2026 · Australian roles beyond internships

Seventeen internships left students with few options. The [Australian search](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) now includes graduate programs, junior jobs and traineeships. Students who only want placements can choose **Internships**. The weekly check keeps these categories separate.

| Australian opportunities | Listings at 10:00 UTC |
| --- | ---: |
| Internships | 38 |
| Graduate roles | 40 |
| Entry-level roles, including trainees and cadets | 17 |
| Roles asking for at least one year of experience | 11 |
| **Total** | **106** |

We found 89 additional listings, including 21 more internships. The worldwide total rose from 466 to 555. The feed still includes internships in other fields, along with technical and business roles open to IT graduates. Multi-office jobs appear once per posting. Availability and eligibility can change.

**What made the difference?** The collector checks 71 sources, including Australian Workday and Workable employers. TikTok’s directory listed 36 candidates. Its careers pages confirmed 24, including ten internships. We dropped the 12 closed listings. Prosple also supplied 27 Australian listings, identified on the cards. We excluded paid placement services and programs that only accepted preregistrations.

Sydney returned 70 roles. Two graduate jobs mentioned Excel, one at Johnson Controls and one at FDM Group Australia. Neither counts as an internship. An AI internship at Reosteel asked candidates to show how they used AI and checked its output, the kind of example students can record in **Evidence**.

All 157 automated checks passed. We also tested desktop and mobile search, saving and reopening a job. The publisher now stops a weekly update if Australian coverage falls by more than 30% from a baseline of at least ten, even if worldwide coverage stays healthy.

The [public release](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51767387939) passed a second round of tests on the live site. A fresh copy of [the weekly collector](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/3c522702343998974da041a1fb47fe7e9109b6d3) reproduced all 555 posting IDs. The Monday task now uses that same revision and reports Australian counts for each role type.

## 25 December 2026 · Overlap on the home screen

[Install Overlap](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#install) from the browser. Students can open it as a standalone app. On phones, **Discover**, **Plan**, **My roles** and **Evidence** sit along the bottom of the screen.

We tested a commute without signal. We loaded Australian jobs, saved one, went offline and opened the app again. All 106 listings were still searchable, the saved job retained its original link, and the planner worked. Discover fetched a fresh copy when the connection returned. Employer websites still need a connection. Old listings continue to expire, even offline.

All 181 automated checks passed. We exercised the browser layout at 14 widths, including a 320-pixel phone, and simulated the installed phone layout. Chromium accepted the app manifest. The test environment disabled system installation, so real-device installation remains unverified.

[GitHub Pages published the app](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/51773023557) from [the installable build](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/381c0db8664fe4cfd73f50375d6ba06210dc03c2). We repeated the offline and reconnect checks at the public address. All seven app files matched the tested build. The weekly feed stayed unchanged at 555 roles worldwide, including 106 in Australia and 347 in the U.S.

## 27 December 2026 · Jump between pages of jobs

Students can now jump to a page in [Australian results](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) without scrolling through every earlier listing. The numbered buttons stay on the right as you scroll on desktop and above the listings on a phone. The **Page** menu beside the role count reaches any page, including the last of 47 worldwide.

We checked that all 106 Australian jobs appeared exactly once across nine pages. Switching pages kept the chosen filters, sort order and saved jobs, including offline. Changing a filter or sort started a fresh list on page one. All 184 automated checks passed.

[The published update](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52068531497) passed the same navigation checks in Chromium on desktop and in the simulated mobile app. Switching pages used the jobs already on the device.

## 27 December 2026 · Match skills and track applications

A student looking at 106 Australian roles can now answer two questions before opening a posting. Which employers are hiring in my field, and which jobs mention skills I already have?

We used [Internship.sg’s skill rankings](https://internship.sg/in-demand-internship-skills) and [Sprout’s job review](https://www.usesprout.com/mobile) and [application tracker](https://www.usesprout.com/features/application-tracking) as references. Overlap calculates counts from the current filtered list. In the 25 December snapshot, 34 Australian excerpts mentioned Python. Choosing Python, SQL, React and AWS together found 54 distinct postings mentioning at least one of those four skills. These counts describe excerpts. Check full requirements on the posting.

**My skills** scans pasted text locally and keeps only confirmed skill names. **Quick review** lets you skip, go back or open a draft before saving. A swipe never applies for a job. [My roles](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#internships) now shows stages, notes, closing dates and an eligibility review queue. Marking a role Applied removes it from the project plan and keeps the posting and evidence available.

We tested desktop and phone layouts down to 320 pixels. The browser sent no requests during matching and review. We checked the stage history, then reopened the application offline and searched its notes. A list saved with the previous version still opened with its evidence intact.

All 207 automated checks passed. [GitHub Pages deployment 52070896882](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52070896882) published [the app](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/4d18f71f7c540c120cbdc991b04e379941da3f4e) from [source 56bce5e](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/56bce5e4369d734a837e15bd5d1ac0a71336d582). We repeated the search, review, tracking, offline and upgrade checks against the live site in Chromium at desktop and two emulated phone widths. The weekly feed was unchanged.

## 27 December 2026 · Prepare for public use

We reproduced a bug where choosing **Remove → Keep** saved the draft. Choosing Keep now leaves the draft open and the original record intact. Browser Back dismisses old confirmations and restores Discover filters and the current page. Search terms stay out of the address bar.

**Backup** in the personal footer downloads a private JSON file. We tested restoring work in a new profile, rejecting invalid files, and protecting a list that changed in another tab. Keep this unencrypted file somewhere private.

The [release audit](docs/release-audit.md) links to the [per-control results](docs/controls.md). The automated checks now exercise browser journeys, failures, responsive layouts, accessibility and packaging. The collector rejects incomplete pagination and impossible dates, caps response sizes and ignores hidden markup in excerpts.

[0.2.0 source](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/commit/e70d35bcfdecf2cc407980ed8810589fd3db62b7) passed 225 automated tests and 168 browser actions in a clean checkout. [GitHub Actions](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52074449495) repeated the release checks. After [deployment](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/actions/runs/52074722525), the nine public resources matched the tested files. Desktop and phone-sized Chromium sessions verified saving, cancelling, backup, offline access and reconnection. The existing Monday collector now uses the reviewed code. No posting or date changed during this release.

## 27 December 2026 · Make the website easier to search

In the same 25 December snapshot, typing “software internship” under Australia used to return zero even though the Internships tab and the keyword “software” found eight. The website now finds those same eight, including six in Greater Sydney. The new Tech roles filter identified 75 of the 106 Australian postings by title. These are search results from one snapshot. Listings can change or close.

Title matches come first in a keyword search by default. When the match is buried in the employer’s posting, a short passage shows the original wording. We also fixed accidental matches like “AI” inside “emails”. A phone visitor can tap the result count to jump straight to the list. Installing the site remains optional.

## 27 December 2026 · Finding roles worth applying for

We checked 72 boards. Australian coverage grew from 106 roles at 47 employers to 124 at 64. The 124 break down into 39 internships, 42 graduate roles, 28 entry-level jobs and 15 requiring at least a year. Only one of the 18 additional Australian roles is an internship. Worldwide the list grew from 555 to 572, including 346 in the U.S.

Four collection runs exposed two gaps. A large SpaceX response exceeded the size limit. Fetching the index and then relevant postings recovered 14 roles. One Sydney internship disappeared from a Prosple category even though its application page stayed open. Checking additional categories found it again and added a robotics internship in Adelaide. The last collection had no duplicate posting URLs.

Searching Australia for “SWE internship in Sydney” found five openings at two employers. The broader “software internship in Sydney” found seven. Three Australian listings explicitly mentioned support for international students. For 84 others we could find no clear work rights statement. Visitors can read the source wording and check with the employer.

Students can save a search, return after a weekly update and review new matches. The alert stays in this browser. Three Australian postings had confirmed deadlines in the next seven days. We tested what happens when a role expires mid-review, when a board goes missing and when two tabs edit the same saved list. We also fixed a sort that dropped the new-match filter and a control whose accessible name differed from its visible label.

## 27 December 2026 · Protecting saved work and weekly updates

We tested recovery with a saved job whose link no longer matched its board. Overlap now keeps the notes, explains the missing link and leaves it inactive. All 572 links in the deployed feed passed the format checks. A site that embeds Overlap gets an instruction to open a separate tab. The embedded page never opens the planner.

A damaged offline copy should never replace the last working build. We now verify each cached asset against the released bytes. We also tested changing a weekly job file after review. The publisher stops when the candidate or the deployed revision changes. The scheduled task has to review the new pair before trying again.

## 27 December 2026 · Privacy before the first save

A visitor can open the [privacy policy](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#privacy) without loading a personal workspace or requesting job listings. We added short notices where people paste a résumé, save searches, edit applications or export a backup. The policy explains GitHub Pages logging, who can see records in a shared browser, and how to delete local data and downloaded copies.

An unsupported link now stops at a missing-page message. We tested that a saved role containing markup still reads as text after a reload. Backup import rejects duplicate fields and excessive nesting. Build and Git checks guard against publishing credentials or a personal backup. The [security checklist](SECURITY.md#security-checklist-for-the-current-site) records what must change if Overlap adds accounts, payments or a backend.

## 30 December 2026 · Following a job from search to application

A phone test reproduced a frustrating detour. A student on page two of Australian results could open Plan, tap Discover and land back in worldwide results. The website now remembers which search to reopen. A saved posting takes the student straight to the right application card. The URL contains no personal search terms or role IDs.

Discover can suggest a pair of changes when adjusting one filter would still leave an empty list. My roles puts upcoming deadlines in one place. Evidence uses the same roles as Plan to show where an example would help. We tested the whole sequence with two fictional postings, then checked that clearing personal data also clears the remembered filters.

## 30 December 2026 · Finding employers before applications open

The first problem was coverage. The previous 72 boards had 487 internships. We expanded to 125 boards and added a separate directory with all 500 entries in each of three rankings. A company whose openings we cannot collect automatically remains searchable. The directory makes that gap visible.

The second problem was timing. One posting mentioned spring 2028 only because that was when applicants needed to graduate. We excluded that pattern from intake matching. The new calendar keeps expressions of interest separate from live postings and links students to the original dates. The program year filter includes both years of a cross-year summer program.

We rejected a first collection because an unrecognised Australian category knocked out Prosple. We removed that new category, kept the validation rules and repeated the collection. All 125 boards responded. The new snapshot has 1,306 internships, with 39 in Australia, and 84 additional Australian early-career roles.

## 2 January 2027 in Sydney · See what changed this week

Discover now compares the latest published list with the previous one. **Show additions only** works with country, city, skill and career filters. It also catches undated roles that the posting-date filter misses. The next check follows Sydney's Monday 8 am schedule through the daylight-saving changes. When a check is late, the page says it is waiting for an update.

All 170 configured boards responded in the final collection. We added 27 Workday sites, 18 other employer boards and four Australian directory categories. The reviewed file held 1,887 roles, including 1,798 internships. The previous check had 1,390 roles. Of the 585 added posting IDs, some came from sources we had just started checking. Another 88 IDs dropped out. A removal alone cannot establish that a vacancy closed.

Australia moved from 123 to 128 roles. There were ten added posting IDs and five removals, including an employer repost under a new ID. One newly surfaced internship at Notre Dame was for enrolled students. The overall internship count stayed at 39. The rest were 44 graduate positions, 30 entry-level roles and 15 requiring a year of experience.

We reviewed [36 program announcements](docs/programs.md), including 18 in Australia. The calendar distinguishes application windows, interest forms and planned intakes. The weekly listings below it are collected separately. They included 1,096 titles mentioning a 2027 intake and 30 mentioning 2028.

## What to check next

- Check the first unattended refresh against the public snapshot and record missing sources.
- Compare the counts by career stage, city and employer. Look for gaps in internships outside Sydney.
