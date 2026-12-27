# Overlap

**[Try Overlap in your browser →](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover)** · [Australian roles](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) · [Open the planner](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#plan)

Find IT internships and graduate jobs, track applications and pick a portfolio project based on the skills your favourite roles have in common. Built for uni students and graduates looking in Australia, the U.S. and worldwide.

**No sign-up or installation required.** Select the preview to browse Australian openings.

[![Open Overlap’s Australian job search with skill filters, application links and numbered results](https://raw.githubusercontent.com/Jimmygodlight/Spec-Driven-PR-Agent/b0dc8eb8b0f4a6b7b58875e4b27895d679d885f7/docs/discover.png)](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia)

## Try it in a minute

1. In [Australia](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia), search for **software internship in Sydney**. Press Enter or tap the result count on your phone. Open **Quick review** and save a few roles that interest you.
2. Use **Work rights** to read the employer’s wording or **Closing soon** to see the next seven days. Choose **Save search** and return to **Discover** for new matches in this browser.
3. In **Plan**, see which skills those roles share and choose a project to practise one. You can also explore the fictional example before saving anything.
4. In **My roles**, track deadlines, applications and interviews. Add a project to **Evidence** when you have something to show.

Listings update weekly. Check the employer’s site for current availability and eligibility. Saved work stays in this browser. Use **Backup** to keep a copy before clearing site data.

[Privacy and backups](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/SECURITY.md)

## Inside the project

[Application source and setup](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/feat/overlap-first-project) · [Development diary](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/PROGRESS.md) · [0.2.0 release audit](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/docs/release-audit.md)

This branch contains the [spec-driven development workflow](AGENTS.md) used to build Overlap. The application source includes the React and TypeScript interface, weekly job collector and browser tests. GitHub Pages serves the [published build](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/gh-pages).

## Hosting and moving the site

[Download the website](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/archive/refs/heads/gh-pages.zip) · [Download the source](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/archive/refs/heads/feat/overlap-first-project.zip)

GitHub Pages serves the root of `gh-pages` over HTTPS. To host a copy elsewhere, unzip the website and upload the contents of the folder containing `index.html` to an HTTPS static host. Preserve the original folder structure. Visitors need no account or API key.

**Job updates.** A separate scheduled Codex task refreshes the GitHub Pages feed. A downloaded copy has a fixed snapshot. To refresh it independently, run `npm run refresh` from the [source](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/feat/overlap-first-project) with Node 24 and npm 11, review `public/internships.json` and replace only the hosted `internships.json`. Check weekly. Discover hides snapshots after 14 days.

**Changing domains.** Saved roles belong to each browser and website address. Before switching, ask users to open **Plan → My search → Backup → Download backup** and keep the JSON file private. They can restore it to an empty workspace at the new address. For GitHub Pages, [verify the domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages), then [connect it and enable HTTPS](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Set `OVERLAP_SITE_URL` to the new HTTPS address when [building and checking the site](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/tree/feat/overlap-first-project#use-your-own-domain). Update public links and check the weekly refresh at the new address.
