# Overlap

[**Install Overlap**](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#install) · [Browse Australian roles](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) · [Worldwide internships](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover) · [Plan a project](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#plan) · [Progress diary](PROGRESS.md) · [Download the offline planner](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/docs/index.html)

For uni students and graduates chasing their first IT role in Australia or the U.S. Search worldwide, save roles and choose a project that demonstrates the skills employers mention. No account required.

![Overlap’s Australian job search and role types](docs/discover.png)

## Get the app

[Open the installation guide](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#install) in your regular browser. You can also choose **Install app** at the top of Overlap.

- **iPhone or iPad** — In Safari, tap **Share → Add to Home Screen**. Enable **Open as Web App** if offered and tap **Add**.
- **Android** — In Chrome, open the menu and choose **Add to Home screen → Install**.
- **Computer** — Choose **Install** in Chrome or Edge, or **File → Add to Dock** in Safari on a Mac.

Open **Discover** in the installed app while online once. On supported devices, Overlap keeps the latest validated job list for offline searches and checks for updates when you reconnect. Online access is required to view employer sites and apply. Installed apps can have separate local storage, so save roles in the copy you plan to use. There is no account sync.

## From a posting to a project

1. In **Discover**, search by keyword or city. Use the **Worldwide** menu to choose a country. The U.S. and Australia buttons show counts across the full list. **Past 7 days** uses the publication date supplied by the employer.
2. Check the excerpt and select **View posting** for full terms and the official application. **Save** opens an editable draft. Uncheck irrelevant skill mentions and confirm to add it to **My search**. The original link stays in **My roles** even if the listing leaves the feed.
3. Open **Plan**. Overlap counts confirmed SQL, Python, Excel and React mentions once per role and suggests a project for the most common skill without an example. Break ties by time required, then alphabetically. You can also add a manual posting and record coursework you already did.

![Example project recommendation and the three postings that support it](docs/preview.png)

## Find more relevant roles

Discover shows 12 roles per page. Choose a numbered button beside the listings, or above them on a phone. Use the **Page** menu next to the result count to jump directly to any page. Changing filters or the sort order takes you back to the first page.

- Open [Australia](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) for internships, graduate jobs and other paths into IT. **Entry level** includes cadets, trainees and junior hires. **1+ year** separates postings with a stated one-year experience minimum. Check each full posting for eligibility, required skills and work rights.
- Use **Internships** to keep only placements and internships. Role counts update as you change city, skill and other filters. Country shortcuts show totals for the entire feed.
- Try **Sydney** with **Cybersecurity**, or **Australia** with **Python**. The city field includes known suburbs of Sydney, Melbourne, Brisbane and Perth. Overlap keeps the original address beside the metro label.
- The 19 skill filters match terms in the posting text available from the employer. A mention can be optional. The planner offers exercises for SQL, Python, Excel and React.
- When a search returns zero, choose a suggestion to change one filter. Each button shows how many roles that change would return. The list also includes non-IT internships.

## How the weekly update works

A scheduled Codex agent checks public employer boards, reviews the results and publishes a snapshot on GitHub Pages. Sources include Greenhouse, Ashby, Lever, SmartRecruiters, Workday, Workable, Amazon Jobs, TikTok, WTW and Prosple Australia. Cards marked **via Prosple** link to its public job pages. Other cards link to employer postings. The browser filters the published file locally. Reload fetches the latest snapshot. The planner uses fixed, inspectable rules and never predicts hiring outcomes.

- Coverage is limited to [the configured sources](src/boards.ts). A job may count in several countries. Unrecognized locations stay in Worldwide. Remote roles can have geographic restrictions.
- Each update replaces the previous discovery list. Posted deadlines with exact timestamps are enforced in the browser. Employers can still close jobs early. Always confirm availability, eligibility and dates on the employer’s site.
- Missing boards are flagged. After eight days the list shows a warning. At fourteen days it hides the old openings. Changes to the public list never delete saved roles.

**Privacy.** Search terms, saved postings and notes stay in this browser. Other people using the same profile and other sites on the same GitHub Pages origin can access that storage. Avoid sensitive information. Clearing site data removes saved work. The fictional example resets on reload. For offline planning, choose **Download raw file** on the HTML page and open the downloaded file in a browser that allows it. The separate HTML download is a planner only. Use the installed app to search cached listings.

## Develop locally

Use Node 24.5 or newer in the 24.x series and npm 11.

```sh
git clone --branch feat/overlap-first-project https://github.com/Jimmygodlight/Spec-Driven-PR-Agent.git
cd Spec-Driven-PR-Agent
npm ci
npm run refresh
npm run dev
```

Visit [localhost on port 5173](http://127.0.0.1:5173/). Refresh writes an ignored local snapshot used by Vite. Run the following checks after source changes.

```sh
npm run lint
npm run typecheck
npm test
npm run build:standalone
```

The build packages the installable app in `dist/` and a single-file planner in `docs/index.html`. Use `npm run preview` to check the installable build on localhost. The development server skips service worker registration. The weekly task updates only `internships.json` on `gh-pages`. Source changes and public site releases are separate.

[Architecture and refresh procedure](specs/repo-map.md) · [Verification](specs/active-pr.md) · [Roadmap](specs/roadmap.md)
