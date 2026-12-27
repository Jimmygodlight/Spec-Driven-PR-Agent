import { afterEach, expect, it, vi } from "vitest";
import { loadListings } from "../src/offlineFeed";
import { applyChange } from "../src/workspace";
import { emptyWorkspace } from "../src/model";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const latest = {
  version: 1,
  boards: ["stripe"],
  checkedAt: new Date().toISOString(),
  jobs: [
    {
      board: "stripe",
      company: "Stripe",
      title: "IT Intern",
      id: "123",
      location: "Sydney, Australia",
      url: "https://stripe.com/jobs/search?gh_jid=123",
      publishedAt: null,
      deadline: null,
      excerpt: "Build with Python.",
    },
  ],
};

function boot() {
  vi.stubGlobal("window", { location: { href: "https://example.org/jobs/" } });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(latest)),
  );
}

it("returns usable results when a browser cache or cross-tab lock stalls", async () => {
  vi.useFakeTimers();
  boot();
  const lock = vi.fn(() => new Promise(() => {}));
  vi.stubGlobal("navigator", { locks: { request: lock } });
  const done = vi.fn();
  const result = loadListings(new AbortController().signal, false, false).then(done);
  await vi.advanceTimersByTimeAsync(3000);
  expect(lock).toHaveBeenCalledOnce();
  expect(done).toHaveBeenCalledWith({ feed: latest, fallback: false });
  await result;
});

it("rejects an oversized listing response before parsing and never writes it to the cache", async () => {
  boot();
  const response = Response.json(latest, { headers: { "content-length": "50000000" } });
  const parse = vi.spyOn(response, "json");
  vi.stubGlobal("fetch", async () => response);
  const put = vi.fn();
  vi.stubGlobal("caches", { open: async () => ({ match: async () => undefined, put }) });
  expect(await loadListings(new AbortController().signal, false, false)).toEqual({
    feed: undefined,
    fallback: true,
  });
  expect(parse).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
});

it("enforces evidence size limits at the write boundary as well as on screen", () => {
  const entry = { skill: "SQL" as const, did: "Query", check: "Compared", url: "", ai: "" };
  for (const [key, count] of [
    ["did", 1800],
    ["check", 1600],
    ["ai", 1200],
    ["url", 2000],
  ] as const) {
    const value = (key === "url" ? "https://example.com/" : "").padEnd(count, "a");
    const save = (data: string) =>
      applyChange(emptyWorkspace(), { type: "saveEvidence", entry: { ...entry, [key]: data } }).ok;
    expect(save(value)).toBe(true);
    expect(save(`${value}a`)).toBe(false);
  }
});
