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
