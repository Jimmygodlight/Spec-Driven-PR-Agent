import { afterEach, assert, beforeEach, describe, expect, it, vi } from "vitest";
import type { Evidence, Role, Workspace } from "../src/model";
import {
  backupLimit,
  clearPersonal,
  decodeBackup,
  loadPersonal,
  restorePersonal,
  savePersonal,
} from "../src/storage";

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

describe("local backup and recovery", () => {
  const raw = JSON.stringify(personal);
  it("previews supported versions without writes, and restores to a previously empty list", () => {
    const v2 = { ...personal, version: 2, profile: ["SQL"] };
    expect(decodeBackup(raw)).toEqual(personal);
    expect(decodeBackup(JSON.stringify(v2))).toEqual(v2);
    expect(records.has(key)).toBe(false);
    records.set(key, JSON.stringify(empty));
    const result = restorePersonal(loadPersonal(), raw);
    assert(result.status === "ok");
    expect(loadPersonal()).toEqual(result.snapshot);
    expect(loadPersonal().data).toEqual(personal);
  });

  it("rejects duplicate JSON fields even when escaped or nested, without writing", () => {
    for (const ambiguous of [
      raw.replace('"version":1', '"version":99, "version" : 1'),
      raw.replace('"id":', '"id":"other", "\\u0069d" :'),
      raw.replace('"url":', '"url":"https://example.org/other", "url":'),
    ]) {
      expect(decodeBackup(ambiguous)).toBeNull();
      expect(restorePersonal(loadPersonal(), ambiguous)).toEqual({ status: "invalid" });
      expect(records.has(key)).toBe(false);
    }
  });

  it("bounds depth and array width before building an oversized object graph", () => {
    const deep = "[".repeat(10000) + "]".repeat(10000);
    const wide = JSON.stringify(Array(5001).fill(0));
    const parse = vi.spyOn(JSON, "parse");
    const rejected = [decodeBackup(deep), decodeBackup(wide)];
    expect(parse).not.toHaveBeenCalled();
    expect(rejected).toEqual([null, null]);
  });

  it("allows the deepest exported history and treats punctuation in notes as text", () => {
    const tracking = {
      stage: "Applied",
      deadline: "",
      eligibility: "Consider",
      notes: `[{ "stage": "a", "stage": "b" }] \\${",".repeat(200)}`,
      history: [{ stage: "Applied", date: "2028-02-28" }],
    };
    const data = {
      ...personal,
      version: 2,
      profile: [],
      roles: [role, { ...role, company: "Other", id: "two", tracking }],
    };
    expect(decodeBackup(JSON.stringify(data, null, 2))).toEqual(data);
  });

  it("leaves both unsupported stored data and any nonempty list alone", () => {
    for (const current of [
      { ...personal, version: 99 },
      { ...personal, roles: [] },
      { ...personal, evidence: [] },
      { ...empty, version: 2, profile: ["Git"] },
    ]) {
      const previous = JSON.stringify(current);
      records.set(key, previous);
      expect(restorePersonal(loadPersonal(), raw).status).not.toBe("ok");
      expect(records.get(key)).toBe(previous);
    }
  });

  it("refuses a conflicting second tab and a failed write without overwriting data", () => {
    const emptySnapshot = loadPersonal();
    vi.spyOn(localStorage, "setItem").mockImplementationOnce(() => {
      throw new Error("Quota");
    });
    expect(restorePersonal(emptySnapshot, raw)).toEqual({ status: "unavailable" });
    expect(records.has(key)).toBe(false);
    records.set(key, "newer");
    expect(restorePersonal(emptySnapshot, raw)).toEqual({ status: "conflict" });
    expect(records.get(key)).toBe("newer");
  });

  it("rejects unsupported, invalid, empty, and oversized files and fields on preview and restore", () => {
    const bigList = Array.from({ length: 5001 }, (_, i) => ({
      ...role,
      id: String(i),
      company: `Co ${i}`,
    }));
    const longHistory = {
      stage: "Saved",
      eligibility: "Consider",
      notes: "",
      deadline: "",
      history: Array.from({ length: 1001 }, () => ({ stage: "Saved", date: "2028-02-28" })),
    };
    const unusual = [
      JSON.stringify({ ...personal, roles: bigList }),
      JSON.stringify({
        ...personal,
        roles: [{ ...role, tracking: longHistory }],
        version: 2,
        profile: [],
      }),
      "{",
      JSON.stringify(empty),
      JSON.stringify({ ...personal, version: 99 }),
      JSON.stringify({ ...personal, roles: [role, role] }),
      JSON.stringify({ ...personal, roles: [{ ...role, id: "a".repeat(129) }] }),
      JSON.stringify({ ...personal, roles: [{ ...role, text: `SQL${" ".repeat(12000)}` }] }),
      JSON.stringify({ ...personal, evidence: [{ ...example, url: "http://example.org/" }] }),
      JSON.stringify({ ...personal, evidence: [{ ...example, ai: "a".repeat(1201) }] }),
      JSON.stringify({ ...personal, evidence: [{ ...example, did: "a".repeat(1801) }] }),
      JSON.stringify({ ...personal, evidence: [{ ...example, check: "a".repeat(1601) }] }),
      JSON.stringify({
        ...personal,
        evidence: [{ ...example, url: `https://example.org/${"a".repeat(2000)}` }],
      }),
      JSON.stringify({
        ...personal,
        roles: [{ ...role, source: { url: "https://example.org/", location: "a".repeat(241) } }],
      }),
      JSON.stringify({
        ...personal,
        roles: [{ ...role, source: { url: "javascript:alert(1)", location: "WA" } }],
      }),
      JSON.stringify({ ...personal, extra: "unexpected" }),
      raw + " ".repeat(backupLimit),
    ];
    for (const file of unusual) {
      expect(decodeBackup(file)).toBeNull();
      expect(restorePersonal(loadPersonal(), file)).toEqual({ status: "invalid" });
      expect(records.has(key)).toBe(false);
    }
  });
});
