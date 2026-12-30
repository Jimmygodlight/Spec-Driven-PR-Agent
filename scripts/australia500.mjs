// Generate a candidate directory from local copies of the two public tables.
// No remote code is executed, and this tool never edits the published list.
import { readFileSync } from "node:fs";

const source = "https://www.marketindex.com.au/asx-listed-companies";
const australianDate = new Intl.DateTimeFormat("en-AU", {
  timeZone: "Australia/Sydney",
  dateStyle: "long",
});

function marketRows(html) {
  const raw = /<asx-listed-companies-table\s+:companies="([^"]+)"/.exec(html)?.[1];
  if (!raw) throw new Error("Expected the Market Index company table");
  const rows = JSON.parse(
    raw.replaceAll("&quot;", '"').replaceAll("&#039;", "'").replaceAll("&amp;", "&"),
  );
  if (!Array.isArray(rows) || !rows.length) throw new Error("Missing market values");
  return rows;
}

function directory(csv) {
  const [stamp, , header, ...lines] = csv.trim().split(/\r?\n/);
  const date = /^ASX listed companies as at \w+ (\w+) +(\d+) [\d:]+ AE[DS]T (\d{4})$/.exec(stamp);
  if (!date || header !== "Company name,ASX code,GICS industry group")
    throw new Error("Expected the ASX company directory");
  const issuers = new Set();
  for (const line of lines) {
    const fields = /^"[^"]+","([A-Z0-9]+)","([^"]+)"$/.exec(line);
    if (!fields) throw new Error("Invalid ASX row");
    if (fields[2] !== "Not Applic") issuers.add(fields[1]);
  }
  const asOf = australianDate.format(Date.parse(`${date[2]} ${date[1]} ${date[3]} 00:00 GMT`));
  return { issuers, asOf };
}

export function rankCompanies(html, csv) {
  const { issuers, asOf } = directory(csv);
  const byIssuer = new Map();
  const seen = new Set();
  for (const { code, type, market_cap: value, title, updated_at: updated } of marketRows(html)) {
    if (type !== "01" && type !== "06") continue;
    // The ASX directory uses issuer codes, including for limited-voting shares.
    const issuer = code === "NWSLV" || code === "SGLLV" ? code.slice(0, -2) : code;
    if (!issuers.has(issuer) || issuer === "QRI") continue; // Real estate income fund.
    if (
      seen.has(code) ||
      !Number.isSafeInteger(value) ||
      value <= 0 ||
      typeof title !== "string" ||
      title !== title.trim() ||
      !/^[\p{L}\p{N} .'&(),#-]{1,120}$/u.test(title)
    )
      throw new Error("Invalid or repeated ASX security");
    seen.add(code);
    const prior = byIssuer.get(issuer);
    if (prior && prior.title !== title) throw new Error("Share class names disagree");
    byIssuer.set(issuer, {
      title,
      value: (prior?.value ?? 0) + value,
      current: (prior?.current ?? true) && australianDate.format(Date.parse(updated)) === asOf,
    });
  }
  const largest = [...byIssuer.values()]
    .sort((a, b) => b.value - a.value || a.title.localeCompare(b.title, "en-AU"))
    .slice(0, 500);
  const names = largest.map((r) => r.title);
  if (new Set(names).size !== 500) throw new Error("Expected 500 distinct issuers");
  if (largest.some((r) => !r.current)) throw new Error("Use same-day ASX and Market Index data");
  return { label: "ASX top 500", asOf, source, names };
}

if (import.meta.main) {
  const [market, asx] = process.argv.slice(2);
  const data = rankCompanies(readFileSync(market, "utf8"), readFileSync(asx, "utf8"));
  console.log("// Generated from the two public directory snapshots. See docs/australia500.md.");
  console.log(`export const au500 = ${JSON.stringify(data, null, 2)};`);
}
