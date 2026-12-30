import { expect, it } from "vitest";
import type { Feed, Opening } from "../src/boards";
import { alternatives, hideAfter } from "../src/feed";
import { isSavedSearches, searchSchema, emptyWorkspace, searchKey, watchLimit } from "../src/model";
import {
  capture,
  closesSoon,
  deadlineLabel,
  effective,
  matchesFor,
  scopeRules,
  unread,
} from "../src/savedSearches";
import { decodeBackup, hasRecords } from "../src/storage";
import { applyChange } from "../src/workspace";

const now = Date.UTC(2026, 0, 1);
const day = 86400000;
const at = (ms: number) => new Date(now + ms).toISOString();
const a: Opening = {
  company: "Stripe",
  title: "Software Engineer Intern",
  id: "123",
  board: "stripe",
  location: "Alexandria, NSW, Australia",
  publishedAt: at(-day),
  deadline: at(day * 7),
  excerpt: "Use Python. International students are welcome to apply.",
  url: "https://stripe.com/jobs/search?gh_jid=123",
};
const b: Opening = {
  ...a,
  title: "Programmer Intern",
  id: "456",
  deadline: at(day),
  url: "https://stripe.com/jobs/search?gh_jid=456",
};
const c: Opening = {
  ...a,
  id: "789",
  title: "Business Developer",
  deadline: null,
  excerpt: "Discuss work rights.",
  url: "https://stripe.com/jobs/search?gh_jid=789",
};
const data: Feed = { version: 1, checkedAt: at(0), boards: ["stripe"], jobs: [a, b, c] };
const filters = {
  ...searchSchema,
  query: "SWE internship in Sydney",
  country: "Australia",
  soon: true,
  rights: "international",
};
const sample = capture(filters, data, [a]);
it("preserves missing boards and suppresses duplicate alerts across updates", () => {
  const next = capture(filters, { ...data, checkedAt: at(day) }, [b], sample);
  expect(next.seen).toEqual(["posting:stripe:456", "posting:stripe:123"]);
  expect([...unread(next, { ...data, checkedAt: at(day * 2) }, [a, b, c])]).toEqual([
    "posting:stripe:789",
  ]);
  expect(unread(next, data, [c]).size).toBe(0);
  expect(unread(sample, data, [b, b]).size).toBe(1);
});
it("combines role aliases, city, skill and criteria and respects explicit sorts", () => {
  expect(matchesFor(data, filters, [], now)).toEqual([b, a]);
  expect(matchesFor(data, { ...filters, order: "title" }, [], now)).toEqual([a, b]);
  expect(matchesFor(data, { ...filters, matchesOnly: true }, [], now)).toEqual([]);
  expect(matchesFor(data, { ...filters, matchesOnly: true }, ["Python"], now)).toEqual([b, a]);
  expect(matchesFor(data, { ...filters, skill: "React" }, [], now)).toEqual([]);
  expect(matchesFor(data, { ...filters, rights: "unknown" }, [], now)).toEqual([]);
  expect(matchesFor(data, { ...searchSchema, rights: "unknown" }, [], now)).toEqual([c]);
  expect(matchesFor(data, filters, [], now + day)).toEqual([a]);
  expect(matchesFor(data, searchSchema, [], now + day * 14)).toEqual([]);
  expect(effective({ ...searchSchema, order: "title" }, []).order).toBe("latest");
});
it("uses precise rolling deadlines and skips unknown dates", () => {
  expect(closesSoon(a, now - 1)).toBe(false);
  expect(closesSoon(a, now)).toBe(true);
  expect(closesSoon(a, now + day * 7 - 1)).toBe(true);
  expect(closesSoon(a, now + day * 7)).toBe(false);
  expect(closesSoon(c, now)).toBe(false);
  expect(deadlineLabel(at(0), now)).toBe("Closed");
  expect(deadlineLabel(at(1), now)).toBe("Under 1 min left");
  expect(deadlineLabel(at(61 * 60000), now)).toBe("1 hr left");
  expect(deadlineLabel(at(day + 60000), now)).toBe("24 hr left");
  expect(deadlineLabel(at(day), now)).toBe("24 hr left");
  expect(deadlineLabel(at(day * 7), now)).toBe("7 days left");
});
it("makes searches alone possible to back up, restore and remove on v1 and v2", () => {
  const added = applyChange(emptyWorkspace(), { type: "updateSearches", searches: [sample] });
  if (!added.ok) throw Error(added.error);
  expect(decodeBackup(JSON.stringify(added.data))).toEqual(added.data);
  const update = applyChange(added.data, { type: "saveProfile", skills: ["Python"] });
  if (!update.ok) throw Error(update.error);
  expect(update.data.searches).toEqual([sample]);
  const cleared = applyChange(added.data, { type: "updateSearches", searches: [] });
  expect(cleared.ok && !hasRecords(cleared.data)).toBe(true);
  expect(decodeBackup(JSON.stringify({ ...added.data, version: 1 }))).toBeNull();
  expect(searchKey(filters)).toBe(searchKey({ ...filters, order: "latest",query: "swe  Internship in Sydney " }));
});
it.each(
  [
    [null],
    [{ ...sample, account: "extra" }],
    [{ ...sample, filters: null }],
    [sample, sample],
    [{ ...sample, seen: ["posting:stripe:bad id"] }],
    [{ ...sample, seen: [...sample.seen, ...sample.seen] }],
    [{ ...sample, checkedAt: "not a date" }],
    [{ ...sample, seen: Array(5001).fill("") }],
    [{ ...sample, filters: { ...filters, skill: "anything" } }],
    [{ ...sample, filters: { ...filters, query: "x".repeat(241) } }],
    [{ ...sample, filters: { ...filters, country: "a\nb" } }],
    [{ ...sample, filters: { ...filters, soon: "false" } }],
    [{ ...sample, filters: { ...filters, order: "oops" } }],
    [{ ...sample, filters: { ...filters, rights: "__proto__" } }],
    [{ ...sample, filters: { ...filters, extra: "hidden" } }],
    Array.from({ length: watchLimit + 1 }, (_, i) => ({
      ...sample,
      filters: { ...filters, query: String(i) },
    })),
  ].map((searches) => ({ searches })),
)("rejects malformed or excessive saved searches %#", ({ searches }) => {
  expect(isSavedSearches(searches)).toBe(false);
  expect(
    decodeBackup(JSON.stringify({ version: 2, profile: [], roles: [], evidence: [], searches })),
  ).toBeNull();
});

it("offers only real recoveries for profile, employer and location restrictions", () => {
  const profile = ["React"];
  const search = { ...filters, company: "Missing employer", matchesOnly: true };
  const suggestions = (time: number) => {
    const current = effective(search, profile);
    return alternatives(data, current, time, scopeRules(current, profile, time));
  };
  const patch = { company: "", matchesOnly: false };
  const label = "Any company + Turn off My matches";
  expect(suggestions(now)).toEqual([{ label, patch, count: 2 }]);
  expect(matchesFor(data, { ...search, ...patch }, profile, now)).toEqual([b, a]);
  expect(suggestions(now + day)).toEqual([{ label, patch, count: 1 }]);
  expect(suggestions(now + hideAfter)).toEqual([]);
  const current = { ...filters, matchesOnly: true };
  expect(alternatives(data, current, now, scopeRules(current, [], now))).toEqual([
    { label: "Turn off My matches", patch: { matchesOnly: false }, count: 2 },
  ]);
});

it("prefers a single change even if a pair would return more roles", () => {
  const search = { ...searchSchema, rights: "unknown", field: "Design & UX" };
  const options = alternatives(data, search, now, scopeRules(search, [], now));
  expect(options).toEqual([{ label: "Any field", patch: { field: "" }, count: 1 }]);
});
