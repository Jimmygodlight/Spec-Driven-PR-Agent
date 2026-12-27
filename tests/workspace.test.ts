import { assert, expect, it } from "vitest";
import { emptyWorkspace, type Evidence, type Workspace } from "../src/model";
import { sampleWorkspace } from "../src/sample";
import { applyChange, type Change, type Posting } from "../src/workspace";

const posting: Posting = {
  company: "West Lab",
  title: "Data intern",
  text: " SQL and Excel. ",
  skills: ["SQL"],
};
const example: Evidence = {
  skill: "SQL",
  did: "Compared orders",
  check: "Checked totals",
  url: "",
  ai: "",
};

function apply(data: Workspace, change: Change) {
  const result = applyChange(data, change);
  assert(result.ok);
  return result.data;
}

it("preserves ID, unrelated metadata and evidence through a posting edit", () => {
  const original = { ...posting, id: "existing", notes: ["Member of a second project"] };
  const input = { version: 1, roles: [original], evidence: [example] } satisfies Workspace;
  const next = apply(input, {
    type: "editRole",
    id: original.id,
    fields: { ...posting, title: "Research intern" },
  });
  expect(next.roles[0]).toEqual({ ...original, title: "Research intern", text: "SQL and Excel." });
  expect(input.roles[0].title).toBe("Data intern");
  expect(next.evidence).toEqual([example]);
  expect(apply(next, { type: "removeRole", id: original.id })).toEqual({
    ...emptyWorkspace(),
    evidence: [example],
  });
});

it("accepts only confirmed, distinct skill mentions on new or edited roles", () => {
  const data = apply(emptyWorkspace(), {
    type: "addRole",
    id: "1",
    fields: { ...posting, skills: ["SQL", "SQL"] },
  });
  expect(data.roles[0].skills).toEqual(["SQL"]);
  for (const type of ["addRole", "editRole"] as const) {
    const result = applyChange(type === "addRole" ? emptyWorkspace() : data, {
      type,
      id: "1",
      fields: { ...posting, skills: ["React"] },
    });
    expect(result.ok).toBe(false);
  }
});

it("rejects a conflicting ID, missing target and duplicate normalized company/title", () => {
  const data = apply(emptyWorkspace(), { type: "addRole", id: "one", fields: posting });
  expect(
    applyChange(data, { type: "addRole", id: "one", fields: { ...posting, title: "Other" } }).ok,
  ).toBe(false);
  expect(applyChange(data, { type: "editRole", id: "two", fields: posting }).ok).toBe(false);
  expect(
    applyChange(data, {
      type: "addRole",
      id: "two",
      fields: { ...posting, company: " west  lAb " },
    }).ok,
  ).toBe(false);
});

it("replaces just one example per skill and removes it independently of postings", () => {
  const data = sampleWorkspace();
  const withSQL = apply(data, { type: "saveEvidence", entry: example });
  const excel: Evidence = { ...example, skill: "Excel" };
  const both = apply(withSQL, { type: "saveEvidence", entry: excel });
  const replaced = apply(both, {
    type: "saveEvidence",
    entry: { ...example, check: " Recounted " },
  });
  expect(replaced.evidence).toEqual([excel, { ...example, check: "Recounted" }]);
  expect(apply(replaced, { type: "removeEvidence", skill: "SQL" })).toEqual({
    ...data,
    evidence: [excel],
  });
  expect(both.evidence).toEqual([example, excel]);
});

it("checks evidence before either workspace can accept it", () => {
  for (const fields of [{ did: " " }, { check: " " }, { url: "http://example.org" }]) {
    expect(
      applyChange(sampleWorkspace(), { type: "saveEvidence", entry: { ...example, ...fields } }).ok,
    ).toBe(false);
  }
});

it("builds independent example workspaces", () => {
  const first = sampleWorkspace(),
    second = sampleWorkspace();
  first.roles[0].skills.length = 0;
  first.roles.splice(0, 1);
  expect(second.roles).toHaveLength(4);
  expect(second.roles[0].skills).toEqual(["SQL", "Excel"]);
});

it("adds a profile to v1 without replacing its records and rejects arbitrary text", () => {
  const old = { ...sampleWorkspace(), evidence: [example] };
  const skills = ["SQL", "JavaScript", "Power BI"];
  const data = apply(old, { type: "saveProfile", skills });
  expect(data).toEqual({ ...old, version: 2, profile: skills });
  expect(old.version).toBe(1);
  for (const rejected of [["SQL", "SQL"], ["Email me at my address"], ["private"]]) {
    expect(applyChange(data, { type: "saveProfile", skills: rejected }).ok).toBe(false);
  }
  expect(apply(data, { type: "saveProfile", skills: [] }).profile).toEqual([]);
});

it("keeps closing dates, private notes and dated transitions through posting edits", () => {
  const deadline = "2028-02-29";
  const source = { url: "https://example.org/jobs/1", location: "Sydney" };
  const start = apply(emptyWorkspace(), { type: "saveProfile", skills: ["Python"] });
  const added = apply(start, { type: "addRole", id: "1", fields: posting, source, deadline });
  expect(added.roles[0].tracking).toMatchObject({
    stage: "Saved",
    deadline,
    eligibility: "Consider",
  });
  const fields = {
    stage: "Applied" as const,
    eligibility: "Unsure" as const,
    deadline,
    notes: "Ask recruiter",
  };
  const applied = apply(added, { type: "trackRole", id: "1", fields });
  const note = apply(applied, {
    type: "trackRole",
    id: "1",
    fields: { ...fields, notes: "Follow up" },
  });
  const edited = apply(note, {
    type: "editRole",
    id: "1",
    fields: { ...posting, title: "New title" },
  });
  expect(edited.profile).toEqual(["Python"]);
  expect(edited.roles[0]).toMatchObject({
    source,
    title: "New title",
    tracking: {
      ...fields,
      notes: "Follow up",
      history: ["Saved", "Applied"].map((stage) => ({
        stage,
        date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      })),
    },
  });
  expect(added.roles[0].tracking?.history).toHaveLength(1);
  for (const invalid of [{ deadline: "2028-04-31" }, { notes: "x".repeat(4001) }]) {
    expect(
      applyChange(edited, { type: "trackRole", id: "1", fields: { ...fields, ...invalid } }).ok,
    ).toBe(false);
  }
  expect(applyChange(edited, { type: "trackRole", id: "missing", fields }).ok).toBe(false);
});

it("does not invent a save date for a role that predates the tracker", () => {
  const old = sampleWorkspace();
  const id = old.roles[0].id;
  const fields = {
    stage: "Saved" as const,
    eligibility: "Consider" as const,
    deadline: "",
    notes: "Shortlist",
  };
  const result = apply(old, { type: "trackRole", id, fields });
  expect(result.roles[0].tracking).toEqual({ ...fields, history: [] });
  expect(old.roles[0].tracking).toBeUndefined();
});
