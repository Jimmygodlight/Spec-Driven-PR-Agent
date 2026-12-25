// All routes use fragments of the same self-contained page. Cache Storage is
// shared across an origin, so isolate builds by their full Pages project URL.
const scope = self.registration.scope;
const prefix = `overlap-shell:${scope}:`;
const cacheName = `${prefix}__OVERLAP_BUILD__`;
const index = new URL("index.html", scope).href;
const manifest = new URL("app.webmanifest", scope).href;
const assets = new Set([
  index,
  manifest,
  ...["overlap-192", "overlap-512", "overlap-maskable", "apple-touch-icon"].map(
    (name) => new URL(`icons/${name}.png`, scope).href,
  ),
]);

async function download(url) {
  // Construct a clean public request. Never forward a client's query, referrer,
  // Authorization headers or cookies to fetch or store a private variant.
  const response = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-cache",
    signal: AbortSignal.timeout?.(12000),
  });
  if (response.status !== 200 || response.redirected) throw new Error("Unavailable app asset");
  const type = response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (url === index) {
    const html = await response.clone().text();
    if (
      type !== "text/html" ||
      !html.includes('<meta name="application-name" content="Overlap">') ||
      !html.includes("</script>") ||
      !html.trimEnd().endsWith("</html>")
    )
      throw new Error("Incomplete Overlap page");
  } else if (url === manifest) {
    if (!(await response.clone().json()).start_url) throw new Error("Invalid app manifest");
  } else if (type !== "image/png") throw new Error("Invalid app icon");
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const files = await Promise.all([...assets].map(async (url) => [url, await download(url)]));
      const cache = await caches.open(cacheName);
      await Promise.all(files.map(([url, response]) => cache.put(url, response)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter(
        (key) => key.startsWith(prefix) && key !== cacheName,
      );
      await Promise.all(old.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

async function networkFirst(url) {
  let response;
  try {
    response = await download(url);
  } catch {
    const cache = await caches.open(cacheName);
    return (await cache.match(url)) ?? Response.error();
  }
  try {
    const cache = await caches.open(cacheName);
    await cache.put(url, response.clone());
  } catch {
    // A storage quota or privacy setting should not block online access.
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.hash = "";
  const key = url.href === scope ? index : url.href;
  if (!assets.has(key) || (key === index && request.mode !== "navigate")) return;
  // The page handles its validated public job snapshot independently.
  event.respondWith(networkFirst(key));
});
