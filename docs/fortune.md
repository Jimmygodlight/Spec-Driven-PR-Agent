# Fortune employer lists

Overlap uses company names and their published order from the [2026 Fortune 500](https://fortune.com/ranking/fortune500/2026/) and the [2026 Fortune Global 500](https://fortune.com/ranking/global500/2026/). Both editions rank by revenue. We checked the public rankings on 30 December 2026.

Each list contains 500 companies. They share 139 names, so the combined lists have 861 distinct names. The U.S. ranking includes two ties. Applied Materials and Hartford Insurance Group share rank 160. Community Health Systems and Huntington Bancshares share rank 350. The next companies rank 162 and 352 respectively. The Global 500 has no ties in this edition.

A position on a list does not establish that an employer has an internship, hires in a particular country or has a job board that Overlap monitors. The directory is bundled with the site. Weekly job updates do not change the annual rankings.

## Check the snapshot

From a directory outside the repository, save both public ranking pages as HTML. Run the comparison from the repository root with Node 24. Supply the U.S. file first.

```sh
node scripts/fortune.mjs /path/to/US.html /path/to/Global.html
node --test tests/fortune.test.mjs
```

The first command reads the two local files without executing their scripts. It compares the edition, order, rank and name of every entry against [the directory](../src/fortune.ts). Only the first 500 entries of the longer U.S. search list belong in the directory. The second command checks the snapshot and comparison logic offline.

When a new annual edition appears, review both lists and all tied ranks before updating the names, year, sources and corresponding tests. Check employer aliases against the new names. Keep the previous verified edition if the public source is incomplete or changes format.
