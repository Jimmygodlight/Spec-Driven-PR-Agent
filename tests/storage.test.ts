import { afterEach, assert, beforeEach, describe, expect, it, vi } from "vitest";
import type { Evidence, Role, Workspace } from "../src/model";
import { clearPersonal, loadPersonal, savePersonal } from "../src/storage";

const key = "overlap:v1";
const empty: Workspace = { version: 1, roles: [], evidence: [] };
const role: Role = {
  id: "one",
  company: "Example Inc",
  title: "Analyst",
  text: "Use SQL. No Python required.",
  skills: ["SQL"],
};
const example: Evidence = {
  skill: "SQL",
  did: "Grouped sessions",
  check: "Reconciled row totals",
  ai: "",
  url: "https://example.org/report",
};
const personal: Workspace = { version: 1, roles: [role], evidence: [example] };
const records = new Map<string, string>();

beforeEach(() => {
  records.clear();
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => records.get(name) ?? null,
    setItem: (name: string, value: string) => records.set(name, value),
    removeItem: (name: string) => records.delete(name),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("personal workspace", () => {
  it("loads an existing v1 record without rewriting it", () => {
    const original = JSON.stringify(personal, null, 2);
    records.set(key, original);
    const setItem = vi.spyOn(localStorage, "setItem");
    expect(loadPersonal()).toEqual({ status: "ok", data: personal, raw: original });
    expect(setItem).not.toHaveBeenCalled();
    expect(records.get(key)).toBe(original);
  });

  it("starts empty, round trips confirmed skills and evidence, and clears only its own key", () => {
    records.set("unrelated", "untouched");
    const initial = loadPersonal();
    expect(initial).toEqual({ status: "ok", data: empty, raw: null });
    const saved = savePersonal(initial, personal);
    assert(saved.status === "ok");
    expect(records.get(key)).toBe(JSON.stringify(personal));
    expect(saved.snapshot).toEqual(loadPersonal());
    expect(saved.snapshot.data).toEqual(personal);
    const cleared = clearPersonal(saved.snapshot);
    expect(cleared).toEqual({ status: "ok", snapshot: initial });
    expect([...records]).toEqual([["unrelated", "untouched"]]);
  });

  it("keeps evidence without a link or a currently matching role", () => {
    const data = { ...personal, roles: [], evidence: [{ ...example, url: "" }] };
    expect(savePersonal(loadPersonal(), data).status).toBe("ok");
    expect(loadPersonal().data).toEqual(data);
  });

  it("does not replace valid data with an invalid update", () => {
    records.set(key, JSON.stringify(personal));
    const invalid: Workspace = { ...personal, roles: [{ ...role, skills: ["React"] }] };
    expect(savePersonal(loadPersonal(), invalid)).toEqual({ status: "invalid" });
    expect(loadPersonal().data).toEqual(personal);
  });
});

describe("invalid saved records", () => {
  it.each([
    ["corrupt JSON", "{"],
    ["missing fields", "{}"],
    ["newer version", JSON.stringify({ ...personal, version: 2 })],
    ["wrong shape", JSON.stringify({ ...personal, roles: null })],
    ["unexpected property", JSON.stringify({ ...personal, extra: true })],
  ])("preserves %s until explicitly cleared", (_, raw) => {
    records.set(key, raw);
    const snapshot = loadPersonal();
    expect(snapshot).toEqual({ status: "invalid", data: empty, raw });
    expect(savePersonal(snapshot, personal)).toEqual({ status: "invalid" });
    expect(records.get(key)).toBe(raw);
    const cleared = clearPersonal(snapshot);
    assert(cleared.status === "ok");
    expect(records.has(key)).toBe(false);
    expect(savePersonal(cleared.snapshot, personal).status).toBe("ok");
  });

  it.each([
    { reason: "duplicate id", roles: [role, { ...role, company: "Other" }] },
    { reason: "duplicate role", roles: [role, { ...role, id: "two", company: "EXAMPLE  inc " }] },
    { reason: "blank title", roles: [{ ...role, title: " " }] },
    { reason: "unsupported skill", roles: [{ ...role, skills: ["Ruby"] }] },
    { reason: "missing mention", roles: [{ ...role, skills: ["Excel"] }] },
    { reason: "repeated skill", roles: [{ ...role, skills: ["SQL", "SQL"] }] },
    { reason: "duplicate example", evidence: [example, example] },
    { reason: "missing contribution", evidence: [{ ...example, did: "\n" }] },
    { reason: "missing verification", evidence: [{ ...example, check: " " }] },
    { reason: "unsafe link", evidence: [{ ...example, url: "javascript:alert(1)" }] },
  ])("rejects a $reason", ({ reason: _reason, ...fields }) => {
    records.set(key, JSON.stringify({ ...personal, ...fields }));
    expect(loadPersonal()).toMatchObject({ status: "invalid", data: empty });
  });
});

describe("stale tabs", () => {
  it.each([
    ["a new schema", JSON.stringify({ ...personal, version: 2 })],
    ["invalid JSON", "{"],
    ["an equivalent record with different formatting", JSON.stringify(personal, null, 2)],
    ["an edited list", JSON.stringify(empty)],
  ])("refuses save and reset after another tab writes %s", (_, replacement) => {
    records.set(key, JSON.stringify(personal));
    const snapshot = loadPersonal();
    records.set(key, replacement);
    expect(savePersonal(snapshot, empty)).toEqual({ status: "conflict" });
    expect(clearPersonal(snapshot)).toEqual({ status: "conflict" });
    expect(records.get(key)).toBe(replacement);
  });

  it("cannot reset a different invalid record", () => {
    records.set(key, "{");
    const snapshot = loadPersonal();
    records.set(key, "{}");
    expect(clearPersonal(snapshot)).toEqual({ status: "conflict" });
    expect(records.get(key)).toBe("{}");
  });

  it("distinguishes an absent key from a saved empty list in both directions", () => {
    const absent = loadPersonal();
    records.set(key, JSON.stringify(empty));
    expect(clearPersonal(absent)).toEqual({ status: "conflict" });
    const present = loadPersonal();
    records.delete(key);
    expect(savePersonal(present, personal)).toEqual({ status: "conflict" });
    expect(records.has(key)).toBe(false);
  });
});

describe("storage failures", () => {
  function unavailable(): never {
    throw new Error("Storage unavailable");
  }

  it("does not treat an initially blocked read as a missing key after recovery", () => {
    vi.spyOn(localStorage, "getItem").mockImplementationOnce(unavailable);
    const snapshot = loadPersonal();
    expect(snapshot).toStrictEqual({ status: "unavailable", data: empty, raw: undefined });
    expect(savePersonal(snapshot, personal)).toEqual({ status: "unavailable" });
    expect(clearPersonal(snapshot)).toEqual({ status: "unavailable" });
    expect(records.has(key)).toBe(false);
  });

  it("refuses mutations when the pre-write read is blocked", () => {
    records.set(key, JSON.stringify(personal));
    const snapshot = loadPersonal();
    vi.spyOn(localStorage, "getItem").mockImplementation(unavailable);
    expect(savePersonal(snapshot, empty)).toEqual({ status: "unavailable" });
    expect(clearPersonal(snapshot)).toEqual({ status: "unavailable" });
    expect(records.get(key)).toBe(snapshot.raw);
  });

  it("keeps the last successful baseline after write and reset failures", () => {
    records.set(key, JSON.stringify(personal));
    const snapshot = loadPersonal();
    vi.spyOn(localStorage, "setItem").mockImplementationOnce(unavailable);
    vi.spyOn(localStorage, "removeItem").mockImplementationOnce(unavailable);
    expect(savePersonal(snapshot, empty)).toEqual({ status: "unavailable" });
    expect(clearPersonal(snapshot)).toEqual({ status: "unavailable" });
    expect(loadPersonal()).toEqual(snapshot);
    records.set(key, JSON.stringify({ ...personal, evidence: [] }));
    expect(savePersonal(snapshot, empty)).toEqual({ status: "conflict" });
  });
});

it("round-trips optional posting sources alongside manual v1 records and rejects unsafe links", () => {
  const old = { id: "manual", title: "Intern", company: "Studio", text: "Design", skills: [] };
  const role = {
    ...old,
    id: "posting:stripe:1",
    title: "Data Intern",
    company: "Stripe",
    source: { location: "Toronto", url: "https://stripe.com/jobs/search?gh_jid=1" },
  };
  const data = { version: 1 as const, roles: [old, role], evidence: [] };
  const saved = savePersonal(loadPersonal(), data);
  expect(saved.status).toBe("ok");
  expect(loadPersonal().data).toEqual(data);
  const unsafe = { ...role, source: { ...role.source, url: "javascript:alert(1)" } };
  expect(savePersonal(loadPersonal(), { ...data, roles: [unsafe] }).status).toBe("invalid");
  expect(loadPersonal().data).toEqual(data);
});

describe("profile and application records", () => {
  const tracking = {
    stage: "Applied" as const,
    deadline: "2028-02-29",
    eligibility: "Consider" as const,
    notes: "Ask about the placement dates.",
    history: [{ stage: "Applied" as const, date: "2028-02-28" }],
  };
  const updated: Workspace = {
    ...personal,
    version: 2,
    profile: ["Python", "Git"],
    roles: [{ ...role, tracking }],
  };

  it("keeps the original bytes through a failed upgrade and allows a later retry", () => {
    const original = JSON.stringify(personal, null, 2);
    records.set(key, original);
    const snapshot = loadPersonal();
    vi.spyOn(localStorage, "setItem").mockImplementationOnce(() => {
      throw new Error("full");
    });
    expect(savePersonal(snapshot, updated).status).toBe("unavailable");
    expect(records.get(key)).toBe(original);
    expect(savePersonal(snapshot, updated).status).toBe("ok");
    expect(loadPersonal().data).toEqual(updated);
    expect(clearPersonal(snapshot).status).toBe("conflict");
    expect(clearPersonal(loadPersonal()).status).toBe("ok");
    expect(records.has(key)).toBe(false);
  });

  it("rejects malformed tracking, unapproved profile contents and tracking on v1", () => {
    for (const data of [
      { ...personal, roles: updated.roles },
      { ...updated, profile: ["Python", "Python"] },
      { ...updated, profile: ["Full résumé text"] },
      { ...updated, profile: "SQL" },
      ...[
        { eligibility: "Guess" },
        { deadline: "2027-02-29" },
        { notes: 1 },
        { stage: "Saved" },
        { history: [{ stage: "Applied", date: "yesterday" }] },
        { history: [{ stage: "Applied", date: "2028-01-01", extra: true }] },
      ].map((invalid) => ({
        ...updated,
        roles: [{ ...role, tracking: { ...tracking, ...invalid } }],
      })),
    ]) {
      const raw = JSON.stringify(data);
      records.set(key, raw);
      expect(loadPersonal()).toMatchObject({ status: "invalid", raw });
      expect(records.get(key)).toBe(raw);
    }
  });
});
