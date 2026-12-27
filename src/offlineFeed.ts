import { type Feed, parseFeed } from "./boards";

async function validated(response: Response | undefined): Promise<Feed | undefined> {
  if (!response?.ok) return;
  try {
    // The schema caps the job count. Bound bytes before decoding as well,
    // including compressed, chunked and cached responses with no length.
    const limit = 32 * 1024 * 1024;
    if (!response.body || Number(response.headers.get("content-length")) > limit) {
      void response.body?.cancel().catch(() => {});
      return;
    }
    let bytes = 0;
    const bounded = response.body.pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          bytes += chunk.byteLength;
          if (bytes > limit) throw new Error("Listing payload too large");
          controller.enqueue(chunk);
        },
      }),
    );
    const feed = parseFeed(await new Response(bounded).json());
    if (Date.parse(feed.checkedAt) <= Date.now() + 3_600_000) return feed;
  } catch {
    // A corrupt cache entry or invalid download must never become a trusted list.
  }
}

export async function loadListings(signal: AbortSignal, reload: boolean, offline: boolean) {
  const scope = new URL("./", window.location.href);
  if (scope.protocol === "file:") return { feed: undefined, fallback: true };
  const path = "./internships.json";
  let live: Feed | undefined;
  if (!offline) {
    try {
      live = await validated(
        await fetch(path, {
          cache: reload ? "reload" : "no-cache",
          credentials: "omit",
          redirect: "error",
          referrerPolicy: "no-referrer",
          signal,
        }),
      );
    } catch {
      // A network error or timeout still permits an offline read.
    }
  }

  const name = `overlap-feed-v1:${scope.pathname}`;
  const key = new URL(path, scope).href;
  const storage = new AbortController();
  async function reconcile() {
    const cache = await caches.open(name);
    const saved = await validated(await cache.match(key));
    if (saved && (!live || saved.checkedAt > live.checkedAt)) {
      return { feed: saved, fallback: true };
    }
    if (live && !storage.signal.aborted && !signal.aborted && saved?.checkedAt !== live.checkedAt) {
      await cache.put(key, Response.json(live));
    }
    return { feed: live, fallback: !live };
  }

  // An unavailable cache, a hung browser storage process or a stale tab
  // holding the lock must never block a valid response or the retry button.
  const fallback = { feed: live, fallback: !live };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<typeof fallback>((resolve) => {
      timer = setTimeout(() => {
        resolve(fallback);
        storage.abort();
      }, 2000);
    });
    const read = navigator.locks
      ? navigator.locks.request(name, { signal: storage.signal }, reconcile)
      : reconcile();
    return await Promise.race([read, deadline]);
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
