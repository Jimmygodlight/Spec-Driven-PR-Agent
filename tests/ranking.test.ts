import { describe, expect, it } from "vitest";
import { type Evidence, mentions, type Role, roleError, validUrl } from "../src/model";
import { planFor } from "../src/ranking";
import { sampleRoles } from "../src/sample";

describe("posting review", () => {
  it("preserves the first matching sentence, including its punctuation and spacing", () => {
    const text =
      "Join our team! Write  sQl queries. More SQL?\r\nNo Python needed\nUse Excel! React.js is helpful.";
    expect(mentions(text)).toEqual({
      SQL: "Write  sQl queries.",
      Python: "No Python needed",
      Excel: "Use Excel!",
      React: "React.js is helpful.",
    });
  });

  it("rejects partial words and identifiers but recognizes adjacent tokens", () => {
    expect(mentions("NoSQL PostgreSQL ReactNative Excellent Python3 SQL_server éSQL")).toEqual({});
    expect(mentions("SQL/PYTHON")).toEqual({ SQL: "SQL/PYTHON", Python: "SQL/PYTHON" });
  });
});

describe("internship validation", () => {
  const role = sampleRoles[0];

  it.each([
    ["company", 100],
    ["title", 100],
    ["text", 12000],
  ] as const)("checks the trimmed length of %s", (field, limit) => {
    const validate = (value: string) => roleError({ ...role, [field]: value }, []);
    expect(validate("  \t ")).toBeTruthy();
    expect(validate("a")).toBe("");
    expect(validate(`  ${"a".repeat(limit)}  `)).toBe("");
    expect(validate("a".repeat(limit + 1))).toBeTruthy();
  });

  it("compares normalized company/title pairs within a list while allowing edits", () => {
    const edit = { ...role, company: " MICA   labs ", title: "data\tanalyst INTERN" };
    expect(roleError(edit, [role])).toBe("");
    const other = { ...edit, id: "other" };
    expect(roleError(other, [])).toBe("");
    expect(roleError(other, [role])).toMatch(/already exists/i);
    expect(roleError({ ...other, title: "Engineering Intern" }, [role])).toBe("");
  });
});

describe("project priority", () => {
  const sql: Evidence = {
    skill: "SQL",
    did: "Joined tables",
    check: "Counted rows",
    ai: "",
    url: "",
  };
  const plan = (roles: Role[], evidence: Evidence[] = []) =>
    planFor({ version: 1, roles, evidence });
  const priority = (roles: Role[], evidence: Evidence[] = []) =>
    plan(roles, evidence).recommendations.map(({ skill }) => skill);

  it("uses the same unique roles for the denominator and the supporting postings", () => {
    const [mica, tandem, atlas] = sampleRoles;
    const unmatched: Role = { ...mica, id: "other", text: "Design layouts.", skills: [] };
    const duplicate = { ...mica, text: "No tools specified.", skills: [] };
    const input = [mica, tandem, duplicate, unmatched, atlas];
    const result = plan(input);
    expect(result.roles).toEqual([mica, tandem, unmatched, atlas]);
    expect(result.roles).toHaveLength(4);
    expect(
      result.recommendations.map(({ skill, roles }) => [skill, roles.map((r) => r.id)]),
    ).toEqual([
      ["SQL", [mica.id, tandem.id, atlas.id]],
      ["Python", [tandem.id, atlas.id]],
      ["Excel", [mica.id]],
    ]);
    expect(input).toHaveLength(5);
  });

  it("removes a covered skill from the whole sample and restores it when evidence is removed", () => {
    expect(priority(sampleRoles)).toEqual(["SQL", "Python", "Excel", "React"]);
    expect(priority(sampleRoles, [sql])).toEqual(["Python", "Excel", "React"]);
    expect(priority(sampleRoles)[0]).toBe("SQL");
  });

  it("counts distinct role IDs before breaking ties by shorter duration and then label", () => {
    const react = sampleRoles[3];
    const all: Role = {
      ...react,
      id: "full",
      text: "SQL Excel Python React",
      skills: ["SQL", "Excel", "Python", "React"],
    };
    expect(priority([all])).toEqual(["Excel", "SQL", "Python", "React"]);
    expect(priority([all, react])).toEqual(["React", "Excel", "SQL", "Python"]);
    expect(priority([all, react, react, sampleRoles[0]])).toEqual([
      "Excel",
      "SQL",
      "React",
      "Python",
    ]);
  });

  it("distinguishes fully covered roles from unconfirmed mentions and an empty list", () => {
    const role: Role = {
      ...sampleRoles[0],
      text: "SQL SQL SQL. No Python needed.",
      skills: ["SQL"],
    };
    expect(priority([role])).toEqual(["SQL"]);
    expect(plan([role], [sql])).toEqual({ roles: [role], recommendations: [], hasMentions: true });
    const unconfirmed = { ...role, skills: [] };
    expect(plan([unconfirmed])).toEqual({
      roles: [unconfirmed],
      recommendations: [],
      hasMentions: false,
    });
    expect(plan([])).toEqual({ roles: [], recommendations: [], hasMentions: false });
  });
});

describe("artifact links", () => {
  it("allows HTTPS links with query strings and fragments", () => {
    expect(validUrl("https://example.org/my%20project?view=1#analysis")).toBe(true);
  });

  it.each([
    "http://example.org",
    "javascript:alert(1)",
    "data:text/plain,test",
    "//example.org",
    "https://",
    "https:///example.org",
    "https://example.org/a b",
    "https://example.org\\test",
    "https://name@example.org",
    "https://example.org:99999",
  ])("rejects an unsafe or malformed URL %s", (url) => {
    expect(validUrl(url)).toBe(false);
  });
});

it("plans only for open Saved roles marked Consider through the local closing day", () => {
  const legacy = sampleRoles[0];
  const due = {
    ...legacy,
    id: "due",
    tracking: {
      stage: "Saved" as const,
      eligibility: "Consider" as const,
      deadline: "2028-02-29",
      notes: "",
      history: [],
    },
  };
  const roles: Role[] = [
    legacy,
    due,
    ...(["Applied", "Interview", "Offer", "Closed"] as const).map((stage) => ({
      ...due,
      id: stage,
      tracking: { ...due.tracking, stage },
    })),
    ...(["Unsure", "Exclude"] as const).map((eligibility) => ({
      ...due,
      id: eligibility,
      tracking: { ...due.tracking, eligibility },
    })),
  ];
  const data = { version: 2 as const, profile: [], roles, evidence: [] };
  const lastDay = planFor(data, "2028-02-29");
  expect(lastDay.roles).toEqual([legacy, due]);
  expect(lastDay.recommendations[0].roles).toEqual([legacy, due]);
  expect(planFor(data, "2028-03-01").roles).toEqual([legacy]);
  expect(data.roles).toHaveLength(8);
});
