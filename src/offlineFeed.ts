import { type Feed, parseFeed } from "./boards";

async function validated(response: Response | undefined): Promise<Feed | undefined> {
  if (!response?.ok) return;
  try {
    const feed = parseFeed(await response.json());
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
  async function reconcile() {
    const cache = await caches.open(name);
    const saved = await validated(await cache.match(key));
    if (saved && (!live || saved.checkedAt > live.checkedAt)) {
      return { feed: saved, fallback: true };
    }
    if (live && !signal.aborted && saved?.checkedAt !== live.checkedAt) {
      await cache.put(key, Response.json(live));
    }
    return { feed: live, fallback: !live };
  }

  try {
    // Serialize the compare and write across tabs when Web Locks are supported.
    return await (navigator.locks ? navigator.locks.request(name, reconcile) : reconcile());
  } catch {
    // Storage may be blocked or full. The validated online feed is still usable.
    return { feed: live, fallback: !live };
  }
}
