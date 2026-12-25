# Overlap

**Which project would help with the most internships on your list?** Paste job descriptions, confirm the skills each one mentions, and get a project you can explain in an interview.

**[Open Overlap in your browser](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/)** · [Get the offline HTML](https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/blob/feat/overlap-first-project/docs/index.html)

No installation or account is required. For offline use, choose **Download raw file** on the HTML page, then open the saved `index.html` in a browser that allows local files.

![Overlap recommends a 45-minute SQL checkout project and shows excerpts from three of four fictional internships.](docs/preview.png)

## Try it in a minute

1. In **Example**, open **View project**. Three of the four fictional internships mention SQL. The project includes nine checkout events, a question to investigate, and a way to check your answer.
2. Close the brief and choose **I have an example**. Record something you did and how you checked it. Once SQL is covered, Python moves to the top.
3. Switch to **My search** and select **Add internship**. Paste a posting and deselect any irrelevant mentions before saving.

Overlap checks for SQL, Python, Excel and React. It counts each confirmed skill once per role and breaks ties by project length, then skill name. The count tells you how often skills appear. It cannot predict whether you'll be hired.

**Privacy.** The example resets on reload. My search saves to browser storage when available. The app never uploads postings or notes. Other people using your browser profile and other projects hosted on the same `jimmygodlight.github.io` origin can access that storage. Keep sensitive information out of the demo. Clearing site data can erase your entries. Local files, different browsers and the hosted version can have separate storage.

## Develop locally

Use Node 24 and npm 11.

```sh
git clone --branch feat/overlap-first-project https://github.com/Jimmygodlight/Spec-Driven-PR-Agent.git
cd Spec-Driven-PR-Agent
npm ci
npm run dev
```

Open [localhost on port 5173](http://127.0.0.1:5173/). Run the checks and rebuild the downloadable page after code changes.

```sh
npm run lint
npm run typecheck
npm test
npm run build:standalone
```

The build writes the Vite site to `dist/` and a self-contained copy to `docs/index.html`. Commit the regenerated HTML alongside source changes. The packaging script embeds the fonts and dependency licenses. GitHub Pages serves a separate snapshot of `docs/` at the root of the `gh-pages` branch. Source edits alone leave the live site unchanged.

[Architecture and data flow](specs/repo-map.md) · [Test evidence](specs/active-pr.md) · [Roadmap](specs/roadmap.md)
