import assert from "node:assert/strict";
import test from "node:test";
import { rankCompanies } from "../scripts/australia500.mjs";
import { au500 } from "../src/australia500.ts";

test("Australian directory contains 500 distinct issuers in the reviewed market value order", () => {
  assert.equal(au500.asOf, "30 December 2026");
  assert.equal(au500.source, "https://www.marketindex.com.au/asx-listed-companies");
  assert.equal(au500.names.length, 500);
  assert.equal(new Set(au500.names.map((n) => n.trim().toLowerCase())).size, 500);
  for (const name of au500.names) assert.match(name, /^[\p{L}\p{N} .'&(),#-]{1,120}$/u);
  assert.deepEqual(
    [1, 2, 100, 250, 500].map((rank) => au500.names[rank - 1]),
    [
      "BHP Group Ltd",
      "Commonwealth Bank of Australia",
      "Seek Ltd",
      "Air New Zealand Ltd",
      "Cash Converters International",
    ],
  );
  assert.equal(au500.names.filter((name) => name === "News Corporation").length, 1);
  assert(au500.names.includes("Ricegrowers Ltd"));
  assert(!au500.names.some((name) => /\bETF\b|Real Estate Income Fund/.test(name)));
});

function security(code, market_cap, title = `Issuer ${code}`, type = "01") {
  return { code, title, market_cap, type, updated_at: "2026-12-29T23:30:00.000Z" };
}
const examples = Array.from({ length: 500 }, (_, i) => security(`A${i}`, i + 1));
const csv = [
  "ASX listed companies as at Wed Dec 30 13:42:10 AEDT 2026",
  "",
  "Company name,ASX code,GICS industry group",
  '"A fund","XYZ","Not Applic"',
  ...[...examples.map((s) => s.code), "NWS", "ETF", "QRI"].map(
    (code) => `"Example, public company","${code}","Banks"`,
  ),
].join("\r\n");

function rank(rows) {
  const html = `<asx-listed-companies-table :companies="${JSON.stringify(rows).replaceAll('"', "&quot;")}">`;
  return rankCompanies(html, csv);
}

test("exclude unlisted and fund rows and sum share classes before selecting 500", () => {
  const { names } = rank([
    ...examples,
    security("NWSLV", 10, "Issuer NWS"),
    security("NWS", 491),
    security("UNKNOWN", 800),
    security("XYZ", 700),
    security("ETF", 640, "ETF", "07"),
    security("QRI", 610, "Income fund", "06"),
  ]);
  assert.equal(names.length, 500);
  assert.deepEqual(names.slice(0, 2), ["Issuer NWS", "Issuer A499"]);
  assert.equal(names.at(-1), "Issuer A1");
});

test("reject incomplete, repeated, misdated or unsafe Australian snapshots", () => {
  assert.throws(() => rank(examples.slice(1)), /500 distinct/);
  assert.throws(() => rank([...examples, examples[0]]), /repeated/);
  assert.throws(
    () => rank([{ ...examples[0], updated_at: "2025-01-01T00:00:00Z" }, ...examples.slice(1)]),
    /same-day/,
  );
  assert.throws(() => rank([security("NWS", 700, "<a>")]), /Invalid/);
  assert.throws(() => rank([security("NWS", -1)]), /Invalid/);
});
