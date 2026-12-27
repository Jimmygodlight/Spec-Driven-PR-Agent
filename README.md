[![Overlap — Find your first tech role. Internships and graduate jobs in Australia, the US and worldwide.](https://raw.githubusercontent.com/Jimmygodlight/Spec-Driven-PR-Agent/762a529115055227533975bbac3f913eca7e9b16/public/preview.png)](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover)

<p align="center">
  <strong><a href="https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover">Try Overlap →</a></strong>
  &nbsp; · &nbsp;
  <a href="https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia">Australian roles</a>
  &nbsp; · &nbsp;
  <a href="https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#plan">Project planner</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/feat/overlap-first-project">Source code</a>
</p>

# About Overlap

**What could you build this weekend that would help with three different applications?**

Overlap helps university students and recent graduates find tech internships and graduate jobs, track applications and choose a portfolio project. Save a few roles and confirm the skills each posting mentions. The planner highlights skills that appear across your shortlist and suggests a project for the most common skill you haven’t demonstrated yet.

Search worldwide, with a focus on **Australia and the US**. Listings update weekly. No account or installation required.

## Try the planner in a minute

Open [Plan][plan], select **Example** and choose **View project**. The example uses four fictional roles and resets on reload.

| What the planner finds | What you can do |
| --- | --- |
| Three of the four roles mention SQL. | Read the exact lines from each posting to check why SQL ranks first. |
| The suggested project takes 45 minutes. | Download `checkouts.csv` for **Find the checkout drop-off** and compare checkout completion rates for guests and members. |
| Some checkout events appear twice. | Check your query against the expected result and explain how you avoided double-counting. |

To keep your own work, switch to **My search** in [Evidence][evidence]. Link to your query, explain how you checked it and, if you used AI, describe how it helped. The planner will move on to a skill you still need an example for.

## Search and track applications

1. **Find a role.** Open [Australian listings][australia] and search for `software internship in Sydney`. Filter by career stage, city, skill or company. Use **Work rights** to read the employer’s wording and **Closing soon** for confirmed deadlines in the next seven days.
2. **Compare your skills.** Select skills or paste résumé text into **Match my skills**. Review the suggested skills, then use **Quick review** to shortlist roles.
3. **Follow up.** In [My roles][roles], record deadlines, notes and progress from application to interview or offer. Save up to eight searches and return to **Discover** to see new matches.

<details>
<summary><strong>Preview the Australian job search</strong></summary>

[![Overlap search results with career stages, work rights, deadlines and numbered pages](https://raw.githubusercontent.com/Jimmygodlight/Spec-Driven-PR-Agent/762a529115055227533975bbac3f913eca7e9b16/docs/discover.png)][australia]

</details>

## How it works

- **Weekly listings.** A scheduled Codex task checks public job boards and compares each new snapshot with the published feed. The publisher checks dates, source coverage and posting links, then verifies that the reviewed file and deployed revision still match. Employers can close roles early. Check availability and eligibility on the original posting.
- **Project recommendations.** The [ranking rules][ranking] count each confirmed skill once per eligible saved role, skip skills with existing evidence and favour shorter projects when counts tie. The planner covers **SQL, Python, Excel and React**.
- **[Privacy policy](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#privacy).** GitHub Pages logs IP addresses for security. Overlap matches skills in your browser and clears pasted résumé text after scanning. Saved searches, applications and notes stay in this browser profile. Local records and downloaded backups are unencrypted. Open **My roles → My search** to back up or clear your data.

## For developers

Overlap uses **React, TypeScript and Vite**. A Node.js collector produces a public JSON snapshot. GitHub Pages serves the website, and a service worker supports offline use after the first successful load.

| Where to look | What you’ll find |
| --- | --- |
| [Application source][source] | The website, job collector and tests on `feat/overlap-first-project` |
| [Development workflow](AGENTS.md) | The specifications, helper roles and review process on this default branch |
| [Published website][pages] | The deployed files and latest public job snapshot on `gh-pages` |

### Run locally

Use Node.js 24.5 or later in the 24.x series and npm 11. Clone the application branch directly.

```sh
git clone --branch feat/overlap-first-project https://github.com/Jimmygodlight/Spec-Driven-PR-Agent.git
cd Spec-Driven-PR-Agent
npm ci
npm run refresh
npm run dev
```

Open [localhost on port 5173](http://127.0.0.1:5173/). The refresh command fetches public listings and writes a local snapshot. It never publishes changes.

<details>
<summary><strong>Testing, hosting and custom domains</strong></summary>

To run the release checks, install Chromium for Playwright and run the following from a full clone.

```sh
npx --no-install playwright install --with-deps chromium
npm audit --audit-level=high
npm run verify
```

The checks cover types, lint, unit and component tests, the production build, release files, browser journeys, accessibility and performance. Browser tests use local fixtures.

[Download the website][website-zip] · [Download the source][source-zip]

To host a copy, publish the contents of the folder containing `index.html` on an HTTPS static host. Keep the HTML and worker from the same release. The download includes a snapshot. To keep it current, run the collector weekly, review `public/internships.json` and replace the hosted `internships.json`. Discover hides snapshots after 14 days.

Before changing domains, back up saved work at the old address. Set `OVERLAP_SITE_URL` when [building for your domain][domain]. For GitHub Pages, [verify ownership][verify-domain], then [configure DNS and HTTPS][connect-domain]. Restore your backup into an empty workspace at the new address.

</details>

[Architecture][architecture] · [Security and privacy][security] · [Changelog][changelog] · [Development diary][diary] · [Roadmap][roadmap]

[plan]: https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#plan
[evidence]: https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#evidence
[australia]: https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia
[roles]: https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#internships
[source]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/feat/overlap-first-project
[pages]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/gh-pages
[ranking]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/src/ranking.ts
[architecture]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/specs/repo-map.md
[security]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/SECURITY.md
[changelog]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/CHANGELOG.md
[diary]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/PROGRESS.md
[roadmap]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/specs/roadmap.md
[website-zip]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/archive/refs/heads/gh-pages.zip
[source-zip]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/archive/refs/heads/feat/overlap-first-project.zip
[domain]: https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/feat/overlap-first-project#use-your-own-domain
[verify-domain]: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages
[connect-domain]: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
