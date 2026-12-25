import assert from "node:assert/strict";
import { test } from "node:test";
import { employers } from "../src/boards.ts";
import { checkUpdate } from "../scripts/publish-feed.mjs";

const now = Date.parse("2027-01-04T10:00:00Z");
const feed = (count, hours) => ({
  version: 1,
  checkedAt: new Date(now - hours * 3600_000).toISOString(),
  boards: Object.keys(employers),
  jobs: Array.from({ length: count }, (_, i) => ({
    board: "stripe",
    id: String(i + 1),
    company: "Stripe",
    title: "Finance Intern",
    location: "Toronto",
    url: `https://stripe.com/jobs/search?gh_jid=${i + 1}`,
    publishedAt: null,
    deadline: null,
    excerpt: "Review SQL.",
  })),
});
test("compares stable IDs and distinguishes missing boards from closed postings", () => {
  const old = feed(12, 168);
  const next = feed(13, 0);
  next.jobs.splice(0, 2);
  next.boards.pop();
  const report = checkUpdate(old, next, now);
  assert.equal(report.added, 1);
  assert.equal(report.removed, 2);
  assert.equal(report.missing.length, 1);
});
test("refuses broad coverage loss, stale or regressed data and expired jobs", () => {
  const old = feed(12, 168);
  for (const bad of [feed(5, 0), feed(12, 3), feed(12, -1), feed(12, 0)]) {
    if (bad.jobs.length === 12 && Date.parse(bad.checkedAt) === now) bad.boards = ["stripe"];
    assert.throws(() => checkUpdate(old, bad, now));
  }
  const next = feed(12, 0);
  assert.throws(() => checkUpdate(next, next, now));
  next.jobs[0].deadline = next.checkedAt;
  assert.throws(() => checkUpdate(old, next, now));
});

test("a healthy worldwide total cannot hide an Australian board outage", () => {
  const old = feed(35, 168),
    next = feed(45, 0);
  const locations = [
    "Sydney",
    "Melbourne",
    "Marsden Park, NSW",
    "Brisbane",
    "Canberra",
    "Perth",
    "Victoria, Australia",
    "Darwin, Australia",
    "Adelaide",
    "Melbourne, VIC",
  ];
  locations.forEach((location, i) => {
    old.jobs[i].location = location;
    next.jobs[i].location = location;
  });
  for (const row of next.jobs.slice(0, 3)) row.location = "Seattle, WA";
  const report = checkUpdate(old, next, now);
  assert.equal(report.australia, 7);
  assert.equal(report.previousAustralia, 10);
  next.jobs[3].location = "Sydney, Nova Scotia, Canada";
  assert.throws(() => checkUpdate(old, next, now), /Australian jobs/);
});
