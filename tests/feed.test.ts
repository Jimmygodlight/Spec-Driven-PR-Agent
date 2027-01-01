import { expect, it, vi } from "vitest";
import { type Feed, type Opening, parseFeed } from "../src/boards";
import {
  alternatives,
  countryOptions,
  defaults,
  matchesCountry,
  draftFor,
  excerptMatch,
  type Filters,
  hideAfter,
  visibleOpenings,
} from "../src/feed";
import { emptyWorkspace, localDate } from "../src/model";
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
it("matches metro names to suburbs only in the right state and office", () => {
  const jobs = [
    job("1", "Kings Park, NSW, Australia"),
    job("2", "Kings Park, WA, Australia"),
    job("3", "Marsden Park, New South Wales"),
    job("4", "Richmond, VIC, Australia"),
    job("5", "Richmond, VA, United States"),
    job("6", "Kings Park, NY, United States; Newcastle, NSW, Australia"),
    job("7", "Sydney, Nova Scotia, Canada"),
  ];
  const results = (filters: Partial<Filters>) =>
    visibleOpenings({ ...feed, jobs }, { ...defaults, country: "Australia", ...filters }, now).map(
      (j) => j.id,
    );
  expect(results({ location: " SYDNEY " })).toEqual(["1", "3"]);
  expect(results({ location: "Greater Sydney" })).toEqual(["1", "3"]);
  expect(results({ location: "Perth" })).toEqual(["2"]);
  expect(
    visibleOpenings(
      { ...feed, jobs: [job("8", "Sydney, NSW")] },
      { ...defaults, location: "Greater Sydney" },
      now,
    ),
  ).toHaveLength(1);
  expect(results({ query: "Sydney Stripe" })).toEqual(["1", "3"]);
  expect(results({ location: "Melbourne", country: "" })).toEqual(["4"]);
  expect(results({ location: "Kings Park", country: "United States" })).toEqual(["6"]);
  expect(matchesCountry("Marsden Park, New South Wales", "United Kingdom")).toBe(false);
  expect(matchesCountry("Melbourne, FL, United States", "Australia")).toBe(false);
});
it("distinguishes IT skills by token and keeps generic office language out of Excel", () => {
  const jobs = [
    job("1", "Sydney", { excerpt: "Learn JavaScript, C++, and Python." }),
    job("2", "Sydney", { excerpt: "Build Java and C# services on Linux. Learn cyber security." }),
    job("3", "Sydney", {
      excerpt: "Those that excel will use Microsoft Office to excel in this role.",
    }),
    job("4", "Sydney", { excerpt: "Use Microsoft Excel and Power BI for reporting." }),
  ];
  const results = (skill: string) =>
    visibleOpenings({ ...feed, jobs }, { ...defaults, skill }, now).map((j) => j.id);
  for (const skill of ["JavaScript", "C++", "Python"]) expect(results(skill)).toEqual(["1"]);
  for (const skill of ["Java", "C#", "Linux", "Cybersecurity"])
    expect(results(skill)).toEqual(["2"]);
  for (const skill of ["Excel", "Power BI"]) expect(results(skill)).toEqual(["4"]);
  expect(draftFor(jobs[0]).skills).toEqual(["Python"]);
  expect(draftFor(jobs[2]).skills).toEqual([]);
});
it("only suggests single-filter changes that recover live results, with exact counts", () => {
  const filters = { ...defaults, location: "Toronto", skill: "SQL" };
  expect(visibleOpenings(feed, filters, now)).toEqual([]);
  const removeSQL = { label: "Remove SQL", patch: { skill: "" }, count: 1 };
  expect(alternatives(feed, filters, now)).toEqual([
    removeSQL,
    { label: "Any city", patch: { location: "" }, count: 1 },
  ]);
  expect(alternatives(feed, filters, now + 3_600_000)).toEqual([removeSQL]);
  expect(alternatives(feed, filters, now + hideAfter)).toEqual([]);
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
it("accepts only public feed fields and rejects deceptive display controls", () => {
  const valid = job("1", "Montréal • Sydney");
  expect(parseFeed({ ...feed, jobs: [valid] }).jobs).toEqual([valid]);
  expect(() => parseFeed({ ...feed, notes: "private" })).toThrow();
  for (const field of ["title", "location", "excerpt"]) {
    for (const mark of ["\u0000", "\u202e", "\u2067", "\u007f"]) {
      expect(() =>
        parseFeed({ ...feed, jobs: [{ ...valid, [field]: `Public${mark} listing` }] }),
      ).toThrow();
    }
  }
});

it("distinguishes city variants and preserves the source and local deadline on save", ({
  onTestFinished,
}) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.setSystemTime(new Date(2026, 11, 20, 12));
  const [a, b] = feed.jobs.map(draftFor);
  const add = (role: typeof a) => ({
    type: "addRole" as const,
    id: role.id,
    source: role.source,
    deadline: role.tracking?.deadline,
    fields: role,
  });
  const existing = { ...emptyWorkspace(), roles: [a] };
  expect(applyChange(existing, add(a)).ok).toBe(false);
  const result = applyChange(existing, add(b));
  if (!result.ok) throw new Error(result.error);
  expect(result.data.roles).toEqual([
    a,
    {
      ...b,
      tracking: {
        stage: "Saved",
        deadline: localDate(new Date("2026-12-22T03:00:00.000Z")),
        eligibility: "Consider",
        notes: "",
        history: [{ stage: "Saved", date: "2026-12-20" }],
      },
    },
  ]);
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

it("accepts explicit graduate and early-career categories while preserving untagged internships", () => {
  const sydney = "Sydney, NSW, Australia";
  const jobs = [
    job("1", sydney),
    job("2", sydney, { title: "Graduate Developer", careerType: "graduate" }),
    job("3", sydney, { title: "Support Trainee", careerType: "entry" }),
    job("4", sydney, {
      title: "Software Engineer",
      careerType: "oneYear",
      excerpt: "1+ years of experience in Python.",
    }),
  ];
  const mixed = parseFeed({ ...feed, jobs });
  const ids = (careerType: Filters["careerType"]) =>
    visibleOpenings(mixed, { ...defaults, careerType }, now).map((j) => j.id);
  expect(ids("")).toEqual(["1", "2", "3", "4"]);
  expect(ids("internship")).toEqual(["1"]);
  expect(ids("graduate")).toEqual(["2"]);
  expect(ids("entry")).toEqual(["3"]);
  expect(ids("oneYear")).toEqual(["4"]);
  for (const careerType of ["", "internship", "other", "senior", null, undefined, 42]) {
    expect(() => parseFeed({ ...feed, jobs: [{ ...jobs[0], careerType }] })).toThrow();
  }
});

it("suggests clearing role type while retaining city, skill, country and posting cutoffs", () => {
  const local = "Sydney, NSW, Australia";
  const jobs = [
    job("1", local, { title: "Graduate Analyst", careerType: "graduate" }),
    job("2", local, {
      title: "Service Desk Agent",
      careerType: "entry",
      excerpt: "Use Microsoft Excel.",
    }),
    job("3", local, { title: "Graduate Developer", careerType: "graduate", deadline: checkedAt }),
    job("4", "Melbourne, VIC, Australia", { title: "Developer", careerType: "oneYear" }),
    job("5", "Sydney, Nova Scotia, Canada"),
  ];
  const filters: Filters = {
    ...defaults,
    careerType: "entry",
    location: "Sydney",
    country: "Australia",
    skill: "Python",
  };
  const mixed = { ...feed, jobs };
  expect(visibleOpenings(mixed, filters, now)).toEqual([]);
  const suggestion = alternatives(mixed, filters, now).find(
    (item) => item.label === "All role types",
  );
  expect(suggestion).toEqual({ label: "All role types", patch: { careerType: "" }, count: 1 });
  expect(visibleOpenings(mixed, { ...filters, ...suggestion?.patch }, now)).toEqual([jobs[0]]);
  expect(alternatives(mixed, filters, now + hideAfter)).toEqual([]);
});

it("uses the actual career type for common student searches, regardless of the excerpt", () => {
  const jobs = [
    job("1", "Alexandria, NSW, Australia", {
      title: "Software Engineer",
      excerpt: "Build tools.",
    }),
    job("2", "Perth, WA, Australia", {
      title: "Software Engineer",
      careerType: "graduate",
      excerpt: "A past internship helps.",
    }),
    job("3", "Sydney, NSW, Australia", {
      title: "Junior Software Engineer",
      careerType: "entry",
    }),
    job("4", "Sydney, NSW, Australia", {
      title: "Internal Auditor",
      careerType: "entry",
    }),
    job("5", "Sydney, NSW, Australia", {
      title: "Researcher",
      deadline: checkedAt,
    }),
  ];
  const search = (query: string) =>
    visibleOpenings({ ...feed, jobs }, { ...defaults, query, country: "Australia" }, now).map(
      (result) => result.id,
    );
  expect(search("software internship")).toEqual(["1"]);
  expect(search("Software engineering INTERNSHIPS in Sydney")).toEqual(["1"]);
  expect(search("intern")).toEqual(["1"]);
  expect(search("internal")).toEqual(["4"]);
  expect(search("software new grad jobs")).toEqual(["2"]);
  expect(search("graduate software roles")).toEqual(["2"]);
  expect(search("entry level")).toEqual(["3", "4"]);
  expect(search("entry-level software")).toEqual(["3"]);
  expect(search("entry-level software in Perth")).toEqual([]);
});

it("separates short technical terms from unrelated words and recognises common spellings", () => {
  const jobs = [
    job("1", "Sydney", {
      title: "Digital assistant",
      excerpt: "Gaining experience with emails. It helps to communicate. Use NoSQL and JavaScript.",
    }),
    job("2", "Sydney", {
      title: "IT support",
      excerpt: "Work with AI/ML, Java, Git and SQL.",
    }),
    job("3", "Sydney", {
      title: "Information Technology",
      excerpt: "Artificial intelligence, machine learning, cybersecurity.",
    }),
  ];
  const ids = (query: string) =>
    visibleOpenings({ ...feed, jobs }, { ...defaults, query }, now).map((j) => j.id);
  for (const term of ["ai", "ML", "it"]) expect(ids(term)).toEqual(["2", "3"]);
  for (const term of ["sql", "Git", "java"]) expect(ids(term)).toEqual(["2"]);
  expect(ids("JavaScript")).toEqual(["1"]);
  expect(ids("cyber security")).toEqual(["3"]);
  expect(ids("digital")).toEqual(["1"]);
  expect(ids(".*")).toEqual([]);
});

it("shows the exact posting language behind a hidden keyword without implying a requirement", () => {
  const opening = job("1", "Sydney", {
    title: "Quantum Researcher",
    excerpt: "Work in pairs. No software experience required. Training in AI is available.",
  });
  expect(excerptMatch(opening, "software")).toEqual({
    before: "Work in pairs. No ",
    match: "software",
    after: " experience required. Training in AI is available.",
  });
  expect(excerptMatch(opening, "AI")?.match).toBe("AI");
  expect(excerptMatch(opening, "quantum")).toBeUndefined();
  expect(excerptMatch(opening, "Sydney")).toBeUndefined();
  expect(excerptMatch(opening, " ")).toBeUndefined();
});

it("puts title hits ahead of excerpt hits while respecting explicit date sorting and ties", () => {
  const jobs = [
    job("1", "Sydney", { title: "Data internship", excerpt: "Software experience is useful." }),
    job("2", "Sydney", { title: "Software developer" }),
    job("3", "Sydney", { title: "Software engineer" }),
  ];
  const orderBy = (order: string) =>
    visibleOpenings(
      { ...feed, jobs },
      { ...defaults, query: "software internship", order },
      now,
    ).map((j) => j.id);
  expect(orderBy("title")).toEqual(["2", "3", "1"]);
  expect(orderBy("latest")).toEqual(["1", "2", "3"]);
  expect(jobs[0].id).toBe("1");
});

it("matches software job titles across aliases and keeps stage, location and skill constraints", () => {
  const city = "Alexandria, NSW, Australia";
  const jobs = [
    job("1", city, { title: "Software Engineer Intern", excerpt: "Use Java." }),
    job("2", city, { title: "Software Development Engineer Intern" }),
    job("3", city, {
      title: "Unreal Engine Programmer Intern",
      excerpt: "Use C++.",
    }),
    job("4", city, { title: "SWE Intern" }),
    job("5", city, { title: "Front-End Engineer Internship" }),
    job("6", city, { title: "Junior Developer", careerType: "entry" }),
    job("7", "Perth, WA, Australia", {
      title: "Graduate Software Developer",
      careerType: "graduate",
    }),
    job("8", "Chicago, IL", { title: "SDE Intern" }),
    job("9", city, {
      title: "Software Engineering Intern",
      deadline: checkedAt,
    }),
  ];
  const ids = (query: string, extra: Partial<Filters> = {}) =>
    visibleOpenings({ ...feed, jobs }, { ...defaults, query, ...extra }, now).map((j) => j.id);
  for (const term of [
    "SWE",
    "sde",
    "developer",
    "PROGRAMMER",
    "software",
    "software engineer",
    "software engineering",
    "software developers",
    "software-development engineer",
  ]) {
    const expected = ["1", "2", "3", "4", "5"];
    expect(ids(`${term} internships in Sydney`)).toEqual(expected);
    expect(ids(term, { careerType: "internship", location: "Sydney" })).toEqual(expected);
    expect(ids(`entry-level ${term}`)).toEqual(["6"]);
    expect(ids(`new grad ${term} in Perth`)).toEqual(["7"]);
    expect(ids(term, { country: "United States" })).toEqual(["8"]);
    expect(ids(`${term} internships`, { skill: "Java" })).toEqual(["1"]);
    expect(ids(`${term} C++ internship`)).toEqual(["3"]);
  }
  expect(excerptMatch(jobs[2], "SWE Sydney")).toBeUndefined();
  expect(excerptMatch(jobs[1], "SWE reports")?.match).toBe("reports");
});

it("keeps engineering, sales and incidental mentions out of software title aliases", () => {
  const sydney = "Sydney, Australia";
  const jobs = [
    job("1", sydney, {
      title: "Control Systems Engineer Intern",
      excerpt: "Degree in Software Engineering.",
    }),
    job("2", sydney, {
      title: "Business Developer Intern",
      excerpt: "Sell to programmers.",
    }),
    job("3", sydney, {
      title: "Product Designer",
      excerpt: "Work with software developers.",
    }),
    job("4", sydney, {
      title: "Software Sales Intern",
      excerpt: "Showcase developer tools.",
    }),
    job("5", sydney, { title: "Developer Relations Intern" }),
    job("6", "Sweden", { title: "Electrical Engineer", company: "SWE" }),
    job("7", sydney, { title: "Unreal Engine Programmer Intern" }),
    job("8", sydney, { title: "Backend Software Engineer Intern" }),
  ];
  const ids = (query: string, order = "title") =>
    visibleOpenings({ ...feed, jobs }, { ...defaults, query, order }, now).map((j) => j.id);
  for (const term of ["SWE", "developer", "SDE", "programmer"])
    expect(ids(term)).toEqual(["7", "8"]);
  expect(ids("software engineer")).toEqual(["8", "7"]);
  expect(ids("engineer", "latest")).toEqual(["1", "6", "8"]);
  expect(ids("business developer")).toEqual(["2"]);
  expect(ids("developer relations")).toEqual(["5"]);
  expect(ids("software", "latest")).toEqual(["1", "3", "4", "7", "8"]);
  expect(ids("software")).toEqual(["4", "8", "7", "1", "3"]);
  expect(excerptMatch(jobs[0], "software")?.match).toBe("Software");
});

it("offers the new international locations without confusing cities across countries", () => {
  for (const [location, country] of [
    ["Athens, Greece", "Greece"],
    ["Budapest, Hungary", "Hungary"],
    ["Milan, Italy", "Italy"],
    ["Metro Manila, National Capital Region, Philippines", "Philippines"],
    ["Riyadh, Saudi Arabia", "Saudi Arabia"],
    ["Bangkok based", "Thailand"],
  ])
    expect(matchesCountry(location, country)).toBe(true);
  expect(matchesCountry("Athens, GA, United States", "Greece")).toBe(false);
  expect(matchesCountry("Milan, Michigan", "Italy")).toBe(false);
});
