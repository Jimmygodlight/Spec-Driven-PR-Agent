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

## What to check next

- Compare the first scheduled refresh with the public snapshot and record any missing boards.
- Track Australian IT coverage by city and employer. Prioritize new sources that publish student roles with clear requirements and application links.
