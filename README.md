# Overlap

[**Find internships**](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover) · [Plan a project](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#plan) · [Progress diary](PROGRESS.md) · [Download the offline planner](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/docs/index.html)

Overlap helps you find internships and decide what to build for the ones you save. Start worldwide or jump to the United States, Australia, or both. No account required.

![Overlap’s search tools and internship listings](docs/discover.png)

## From a posting to a project

1. In **Discover**, search by keyword or city. Use the **Worldwide** menu to choose a country. The U.S. and Australia buttons show counts across the full list. **Past 7 days** uses the publication date supplied by the employer.
2. Check the excerpt and select **View posting** for full terms and the official application. **Save** opens an editable draft. Uncheck irrelevant skill mentions and confirm to add it to **My search**. The original link stays in **Internships** even if the listing leaves the feed.
3. Open **Plan**. Overlap counts confirmed SQL, Python, Excel and React mentions once per role and suggests a project for the most common skill without an example. Break ties by time required, then alphabetically. You can also add a manual posting and record coursework you already did.

![Example project recommendation and the three postings that support it](docs/preview.png)

## How the weekly update works

A scheduled Codex agent checks public employer boards, reviews the results and publishes a snapshot on GitHub Pages. The collector uses Greenhouse, Ashby and SmartRecruiters. The browser filters the published file locally. Reload fetches the latest snapshot. The planner uses fixed, inspectable rules and never predicts hiring outcomes.

- Coverage is limited to [the configured employers](src/boards.ts). A job may count in several countries. Unrecognized locations stay in Worldwide. Remote roles can have geographic restrictions.
- Each update replaces the previous discovery list. Posted deadlines with exact timestamps are enforced in the browser. Employers can still close jobs early. Always confirm availability, eligibility and dates on the employer’s site.
- Missing boards are flagged. After eight days the list shows a warning. At fourteen days it hides the old openings. Changes to the public list never delete saved roles.

**Privacy.** Search terms, saved postings and notes stay in this browser. Other people using the same profile and other sites on the same GitHub Pages origin can access that storage. Avoid sensitive information. Clearing site data removes saved work. The fictional example resets on reload. For offline planning, choose **Download raw file** on the HTML page and open the downloaded file in a browser that allows it. Discovery requires the online site.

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

The build writes the Vite site to `dist/` and a single-file planner to `docs/index.html`. The weekly task updates only `internships.json` on `gh-pages`. Source changes and public site releases are separate.

[Architecture and refresh procedure](specs/repo-map.md) · [Verification](specs/active-pr.md) · [Roadmap](specs/roadmap.md)
