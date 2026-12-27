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
  request.mockResolvedValueOnce(Response.json(feed));
  expect(await loadListings(signal, false, false)).toEqual({ feed, fallback: false });
  expect(open).toHaveBeenCalledWith("overlap-feed-v1:/Overlap/");
  expect(match).toHaveBeenCalledWith(key);
  expect(request).toHaveBeenCalledWith(
    "./internships.json",
    expect.objectContaining({ mode: "same-origin", redirect: "error" }),
  );
  expect(put).toHaveBeenCalledWith(key, expect.any(Response));
  expect(await put.mock.calls[0][1].clone().json()).toEqual(feed);
  expect(await loadListings(signal, false, true)).toEqual({ feed, fallback: true });
  expect(request).toHaveBeenCalledTimes(1);
});

it("accepts UTF-8 JSON with a charset even when a character spans chunks", async () => {
  const sample = { ...feed, jobs: [{ ...feed.jobs[0], title: "Développeur" }] };
  const bytes = new TextEncoder().encode(JSON.stringify(sample));
  const split = bytes.indexOf(0xc3) + 1;
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.slice(0, split));
      controller.enqueue(bytes.slice(split));
      controller.close();
    },
  });
  const headers = { "Content-Type": 'Application/JSON; charset="UTF-8"' };
  storage();
  request.mockResolvedValueOnce(new Response(body, { headers }));
  expect(await loadListings(signal, false, false)).toEqual({
    feed: sample,
    fallback: false,
  });
  expect(await loadListings(signal, false, true)).toEqual({
    feed: sample,
    fallback: true,
  });
});

it("cancels a stream over 32 MiB even without a declared length", async () => {
  const { put } = storage(Response.json(feed));
  const chunk = new Uint8Array(1024 * 1024).fill(32);
  const cancel = vi.fn();
  let emitted = 0;
  const body = new ReadableStream({
    pull(controller) {
      if (++emitted <= 36) controller.enqueue(chunk);
      else controller.close();
    },
    cancel,
  });
  const headers = { "Content-Type": "application/json" };
  request.mockResolvedValueOnce(new Response(body, { headers }));
  expect(await loadListings(signal, true, false)).toEqual({ feed, fallback: true });
  expect(cancel).toHaveBeenCalledOnce();
  expect(put).not.toHaveBeenCalled();
});

it.each([
  ["unexpected metadata", () => Response.json({ ...feed, ignored: "discard this" })],
  ["a partial response", () => Response.json(feed, { status: 206 })],
  [
    "unexpected range metadata",
    () => Response.json(feed, { headers: { "Content-Range": "bytes 0-2/5" } }),
  ],
  ["a redirect", () => Object.defineProperty(Response.json(feed), "redirected", { value: true })],
  [
    "a different endpoint",
    () => Object.defineProperty(Response.json(feed), "url", { value: `${key}.old` }),
  ],
  ["a missing media type", () => new Response(new TextEncoder().encode(JSON.stringify(feed)))],
  ["an unrelated media type", () => new Response(JSON.stringify(feed))],
  [
    "a conflicting charset",
    () =>
      Response.json(feed, {
        headers: { "Content-Type": "application/json; charset=windows-1252" },
      }),
  ],
  [
    "invalid UTF-8 inside a job title",
    () => {
      const json = JSON.stringify(feed);
      const bytes = new TextEncoder().encode(json);
      bytes[json.indexOf("IT Intern")] = 0xff;
      return new Response(bytes, {
        headers: { "Content-Type": "application/json" },
      });
    },
  ],
] as const)(
  "rejects %s from the network and cache without overwriting a valid list",
  async (_case, invalid) => {
    const { put } = storage(Response.json(feed));
    request.mockResolvedValueOnce(invalid());
    expect(await loadListings(signal, true, false)).toEqual({
      feed,
      fallback: true,
    });
    expect(put).not.toHaveBeenCalled();
    vi.stubGlobal("caches", {
      open: async () => ({ match: async () => invalid() }),
    });
    expect(await loadListings(signal, false, true)).toEqual({
      feed: undefined,
      fallback: true,
    });
  },
);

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
