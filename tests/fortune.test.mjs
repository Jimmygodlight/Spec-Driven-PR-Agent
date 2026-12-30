import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyRanking } from "../scripts/fortune.mjs";
import { global500, us500, us500Rank } from "../src/fortune.ts";

for (const [list, slug, middle, last] of [
  [us500, "fortune500", "O'Reilly Automotive", "Resideo Technologies"],
  [global500, "global500", "Banco Bradesco", "PayPal Holdings"],
]) {
  test(`${list.label} contains 500 distinct companies in the 2026 edition`, () => {
    assert.equal(list.asOf, "2026");
    assert.equal(list.source, `https://fortune.com/ranking/${slug}/2026/`);
    assert.equal(list.names.length, 500);
    assert.equal(new Set(list.names.map((name) => name.toLowerCase())).size, 500);
    for (const name of list.names) {
      assert.equal(name.trim(), name);
      assert.match(name, /^[\p{L}\d. &'(),-]{1,70}$/u);
    }
    assert.equal(list.names[0], "Amazon");
    assert.equal(list.names[249], middle);
    assert.equal(list.names[499], last);
  });
}

test("Fortune's two U.S. ties keep both companies and skip the next rank", () => {
  assert.deepEqual(us500.names.slice(159, 161), ["Applied Materials", "Hartford Insurance Group"]);
  assert.deepEqual(us500.names.slice(349, 351), [
    "Community Health Systems",
    "Huntington Bancshares",
  ]);
  assert.deepEqual([160, 161, 162, 350, 351, 352].map(us500Rank), [160, 160, 162, 350, 350, 352]);
  assert.equal(us500.names.filter((name) => global500.names.includes(name)).length, 139);
});

test("source comparison rejects a changed edition, missing name, rank or row", () => {
  const items = global500.names.map((name, i) => ({ name, rank: i + 1, order: i + 1 }));
  const page = (overrides) => {
    const franchiseSearch = { year: "2026", slug: "global500", items, ...overrides };
    const json = JSON.stringify({ props: { pageProps: { franchiseSearch } } });
    return `<script id="__NEXT_DATA__" type="application/json">${json}</script>`;
  };
  verifyRanking(page(), global500);
  assert.throws(() => verifyRanking(page({ year: "2025" }), global500));
  assert.throws(() => verifyRanking(page(), us500));
  assert.throws(() => verifyRanking(page({ items: items.slice(0, 499) }), global500));
  items[499].rank = 499;
  assert.throws(() => verifyRanking(page(), global500), /position 500/);
  items[499].rank = 500;
  items[499].name = "";
  assert.throws(() => verifyRanking(page(), global500), /position 500/);
  assert.throws(() => verifyRanking("<html/>", global500));
});
