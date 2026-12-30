# Australian employer directory

[Overlap](https://jimmygodlight.github.io/Spec-Driven-PR-Agent/#discover/australia) uses a snapshot of the 500 largest eligible Australian Securities Exchange (ASX) issuers by listed market value on **30 December 2026**. It covers the Australian exchange, so it includes overseas-headquartered companies such as Air New Zealand. It misses private companies and companies listed only overseas. This ranking is specific to Overlap. A position in the directory says nothing about the availability of internships or where the company hires.

## How the list was built

1. Read the [Market Index ASX company table](https://www.marketindex.com.au/asx-listed-companies) and the [ASX listed company directory](https://www.asx.com.au/asx/research/ASXListedCompanies.csv) on the same Sydney date. The source snapshots contained 2,357 securities and 2,062 issuer records respectively.
2. Retain Market Index security types `01` and `06` matched to a listed issuer. Exclude ETFs, ASX records with an industry of `Not Applic` and the Qualitas Real Estate Income Fund (`QRI`). Listed property groups, REITs and issuers pending industry classification remain eligible.
3. Map the limited-voting share classes `NWSLV` and `SGLLV` to `NWS` and `SGL`. Sum listed market capitalisations for the same issuer once per security. Use the unrounded Australian dollar values from Market Index. Global company valuations and other providers can give different rankings.
4. Sort by descending market value, breaking ties by company name. Preserve the first 500 company names in order. The website stores only those names and source metadata. No prices, descriptions or third-party scripts are shipped.

## Updating the snapshot

Rankings and vacancies change on different schedules. The weekly internship refresh leaves the dated directory alone. To review a new ranking, save fresh public copies of the two source files in a temporary directory outside the checkout on the same Sydney day, then run these commands from the repository root with Node 24.

```sh
node scripts/australia500.mjs /path/to/marketindex.html /path/to/asx.csv > /path/to/candidate.ts
npx --no-install biome format --write --indent-style=space --line-width=100 /path/to/candidate.ts
git diff --no-index -- src/australia500.ts /path/to/candidate.ts
```

Inspect additions, omissions, security types, share classes, fund exclusions and the first and last positions. A difference is expected as prices change. If the source schema changes or checks fail, retain the previous dated snapshot. After review, replace `src/australia500.ts`, update the date and rank samples in `tests/australia500.test.mjs` and this document, and run `node --test tests/australia500.test.mjs` and `npm run verify`.
