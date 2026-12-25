import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Feed } from "../src/boards";
import { loadListings } from "../src/offlineFeed";

const feed: Feed = {
  version: 1,
  checkedAt: new Date(Date.now() - 60_000).toISOString(),
  boards: ["stripe"],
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
      excerpt: "Build tools with Python.",
    },
  ],
};
const signal = new AbortController().signal;
const request = vi.fn<typeof fetch>();
const key = "https://example.com/Overlap/internships.json";

function storage(initial?: Response) {
  let saved = initial;
  const match = vi.fn(async () => saved?.clone());
  const put = vi.fn(async (_key: string, response: Response) => {
    saved = response;
  });
  const open = vi.fn(async () => ({ match, put }));
  vi.stubGlobal("caches", { open });
  return { open, match, put };
}

beforeEach(() => {
  vi.stubGlobal("window", {
    location: { href: "https://example.com/Overlap/?q=private#discover" },
  });
  vi.stubGlobal("fetch", request.mockReset());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps only validated public data under the project path and makes no offline request", async () => {
  const { open, match, put } = storage();
  request.mockResolvedValueOnce(Response.json({ ...feed, ignored: "discard this" }));
  expect(await loadListings(signal, false, false)).toEqual({ feed, fallback: false });
  expect(open).toHaveBeenCalledWith("overlap-feed-v1:/Overlap/");
  expect(match).toHaveBeenCalledWith(key);
  expect(put).toHaveBeenCalledWith(key, expect.any(Response));
  expect(await put.mock.calls[0][1].clone().json()).toEqual(feed);
  expect(await loadListings(signal, false, true)).toEqual({ feed, fallback: true });
  expect(request).toHaveBeenCalledTimes(1);
});

it.each([
  [
    "a network error",
    async () => {
      throw new Error("Unavailable");
    },
  ],
  ["a server error", async () => new Response("", { status: 503 })],
  ["malformed data", async () => new Response("invalid")],
  [
    "an unsafe link",
    async () =>
      Response.json({ ...feed, jobs: [{ ...feed.jobs[0], url: "https://invalid.example/" }] }),
  ],
  [
    "a future timestamp",
    async () =>
      Response.json({ ...feed, checkedAt: new Date(Date.now() + 7_200_000).toISOString() }),
  ],
  ["an older list", async () => Response.json({ ...feed, checkedAt: new Date(0).toISOString() })],
] as const)("retains a newer valid snapshot after %s", async (_case, update) => {
  const { put } = storage(Response.json(feed));
  request.mockImplementationOnce(update);
  expect(await loadListings(signal, true, false)).toEqual({ feed, fallback: true });
  expect(put).not.toHaveBeenCalled();
});

it("rechecks stored data before use and repairs an invalid snapshot after reconnecting", async () => {
  const { put } = storage(Response.json({ ...feed, jobs: [] }));
  expect((await loadListings(signal, false, true)).feed).toBeUndefined();
  request.mockResolvedValueOnce(Response.json(feed));
  expect((await loadListings(signal, true, false)).feed).toEqual(feed);
  expect(put).toHaveBeenCalledTimes(1);
});

it("keeps online results usable when cache access is blocked or full", async () => {
  request.mockImplementation(async () => Response.json(feed));
  vi.stubGlobal("caches", undefined);
  expect(await loadListings(signal, false, false)).toEqual({ feed, fallback: false });
  const { put } = storage();
  put.mockRejectedValueOnce(new Error("Quota exceeded"));
  expect(await loadListings(signal, true, false)).toEqual({ feed, fallback: false });
});

it("does not access the cache or network in the single-file planner", async () => {
  const { open } = storage();
  vi.stubGlobal("window", { location: { href: "file:///Overlap.html" } });
  expect((await loadListings(signal, false, false)).feed).toBeUndefined();
  expect(request).not.toHaveBeenCalled();
  expect(open).not.toHaveBeenCalled();
});
