// Offline, read-only comparison. Never execute scripts or follow links from the source pages.
import { readFileSync, statSync } from "node:fs";
import { global500, us500, us500Rank } from "../src/fortune.ts";

export function verifyRanking(html, list) {
  const data = /<script id="__NEXT_DATA__" type="application\/json"[^>]*>([\s\S]*?)<\/script>/.exec(
    html,
  )?.[1];
  if (!data) throw new Error("Missing public ranking data");
  let ranking;
  try {
    ranking = JSON.parse(data)?.props?.pageProps?.franchiseSearch;
  } catch {
    throw new Error("Invalid ranking JSON");
  }
  if (
    ranking?.slug !== (list === us500 ? "fortune500" : "global500") ||
    ranking.year !== list.asOf ||
    !Array.isArray(ranking.items) ||
    ranking.items.length < 500 ||
    list.names.length !== 500
  )
    throw new Error("Wrong or incomplete Fortune edition");

  // Fortune's U.S. search page also contains companies outside the 500.
  for (const [i, name] of list.names.entries()) {
    const item = ranking.items[i];
    const position = i + 1;
    const rank = list === us500 ? us500Rank(position) : position;
    if (item?.order !== position || item.rank !== rank || item.name !== name)
      throw new Error(`${list.label} differs at position ${position}`);
  }
}

if (import.meta.main) {
  const files = process.argv.slice(2);
  if (files.length !== 2) throw new Error("Usage: node scripts/fortune.mjs US.html Global.html");
  for (const [i, list] of [us500, global500].entries()) {
    const stat = statSync(files[i]);
    if (!stat.isFile() || stat.size > 8 * 1024 * 1024) throw new Error("Invalid ranking file");
    verifyRanking(readFileSync(files[i], "utf8"), list);
    console.log(`${list.label} ${list.asOf} matches all 500 names and ranks.`);
  }
}
