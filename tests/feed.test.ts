import { expect, it } from "vitest";
import { type Feed, type Opening, parseFeed } from "../src/boards";
import {
  countryOptions,
  defaults,
  matchesCountry,
  draftFor,
  type Filters,
  hideAfter,
  visibleOpenings,
} from "../src/feed";
import { emptyWorkspace } from "../src/model";
import { applyChange } from "../src/workspace";

const checkedAt = "2026-12-21T09:00:00.000Z";
const now = Date.parse(checkedAt);
function job(id: string, location: string, other: Partial<Opening> = {}): Opening {
  return {
    board: "stripe",
    company: "Stripe",
    title: "Finance Intern",
    id,
    location,
    publishedAt: checkedAt,
    url: `https://stripe.com/jobs/search?gh_jid=${id}`,
    excerpt: "Build Excel and Python reports. NoSQL.",
    deadline: null,
    ...other,
  };
}

const feed: Feed = {
  version: 1,
  checkedAt,
  boards: ["stripe"],
  jobs: [
    job("1", "Toronto, ON, CA"),
    job("2", "San Francisco, CA", {
      deadline: "2026-12-22T03:00:00.000Z",
      publishedAt: "2026-12-10T00:00:00.000Z",
    }),
    job("3", "Remote, US", {
      publishedAt: null,
      deadline: "2026-12-21T10:00:00.000Z",
      excerpt: "Practice SQL.",
    }),
    job("4", "London, England", { publishedAt: null, excerpt: "React.js" }),
  ],
};

function filtered(filters: Partial<Filters>, time = now) {
  return visibleOpenings(feed, { ...defaults, ...filters }, time).map((j) => j.id);
}

it("keeps country codes distinct from state codes, and unknown regions visible worldwide", () => {
  expect(filtered({ country: "Canada" })).toEqual(["1"]);
  expect(filtered({ country: "United States" })).toEqual(["2", "3"]);
  expect(filtered({ country: "focus" })).toEqual(["2", "3"]);
  expect(filtered({ remote: true })).toEqual(["3"]);
  expect(filtered({ location: "london" })).toEqual(["4"]);
});
it("filters literal skill mentions separately from multi-word free text", () => {
  expect(filtered({ skill: "SQL" })).toEqual(["3"]);
  expect(filtered({ query: "STRIPE    reports", skill: "Excel", location: "Tor" })).toEqual(["1"]);
  expect(filtered({ skill: "React" })).toEqual(["4"]);
  expect(filtered({ query: "Finance", skill: "React", recent: true })).toEqual([]);
});
it("shows recent postings by actual publication, sorts deadlines and hides closed or very stale roles", () => {
  expect(filtered({ recent: true })).toEqual(["1"]);
  expect(filtered({ order: "closing" })).toEqual(["3", "2", "1", "4"]);
  expect(filtered({}, now + 3600_000)).toEqual(["1", "2", "4"]);
  expect(filtered({}, now + hideAfter - 1)).toEqual(["1", "4"]);
  expect(filtered({}, now + hideAfter)).toEqual([]);
});
it("rejects a malformed or future posting instead of exposing unverified URLs", () => {
  const valid = job("1", "Toronto");
  expect(parseFeed(feed)).toEqual(feed);
  for (const override of [
    { url: "https://evil.example/" },
    { other: "not public" },
    { publishedAt: "2027-12-25T13:00:00.000Z" },
  ]) {
    expect(() => parseFeed({ ...feed, jobs: [{ ...valid, ...override }] })).toThrow();
  }
});
it("distinguishes city variants, prevents a second import and preserves the source when editing", () => {
  const [a, b] = feed.jobs.map(draftFor);
  const add = (role: typeof a) => ({
    type: "addRole" as const,
    id: role.id,
    source: role.source,
    fields: role,
  });
  const existing = { ...emptyWorkspace(), roles: [a] };
  expect(applyChange(existing, add(a)).ok).toBe(false);
  const result = applyChange(existing, add(b));
  if (!result.ok) throw new Error(result.error);
  expect(result.data.roles).toEqual([a, b]);
  const edit = applyChange(result.data, {
    type: "editRole",
    id: a.id,
    fields: { ...b, title: "Renamed" },
  });
  if (!edit.ok) throw new Error(edit.error);
  expect(edit.data.roles[0].source).toEqual(a.source);
});

it("pins the two focus countries, includes multi-country roles and leaves ambiguous locations worldwide", () => {
  const mixed = "Brisbane, Queensland, Australia; Daresbury, England";
  for (const label of ["Sydney", "Melbourne, VIC", mixed, "Perth, WA, Australia", "Remote - AU"]) {
    expect(matchesCountry(label, "Australia")).toBe(true);
    expect(matchesCountry(label, "United States")).toBe(false);
    expect(matchesCountry(label, "focus")).toBe(true);
  }
  expect(matchesCountry(mixed, "United Kingdom")).toBe(true);
  expect(matchesCountry("Seattle, WA", "United States")).toBe(true);
  expect(matchesCountry("Remote", "focus")).toBe(false);
  expect(countryOptions(feed.jobs, "")).toEqual([
    "United States",
    "Australia",
    "Canada",
    "United Kingdom",
  ]);
});
