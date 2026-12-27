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

// Filled with the SHA-256 hashes of the six packaged assets. The weekly job
// list is validated separately by the page and never enters this cache.
const pins = "__OVERLAP_ASSETS__";

async function inspect(url, response) {
  if (
    response?.status !== 200 ||
    response.redirected ||
    !response.body ||
    response.headers.has("Content-Range")
  )
    throw new Error("Unavailable app asset");
  const type = response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  const limit = url === index ? 1024 * 1024 : 256 * 1024;
  const reader = response.body.getReader();
  const buffer = new Uint8Array(limit);
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.byteLength > limit) {
      void reader.cancel().catch(() => {});
      throw new Error("App asset too large");
    }
    buffer.set(value, size);
    size += value.byteLength;
  }
  const bytes = buffer.subarray(0, size);
  if (url === index) {
    const html = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (
      type !== "text/html" ||
      !html.includes('<meta name="application-name" content="Overlap">') ||
      !html.includes("</script>") ||
      !html.trimEnd().endsWith("</html>")
    )
      throw new Error("Incomplete Overlap page");
  } else if (url === manifest) {
    if (
      !["application/manifest+json", "application/json"].includes(type) ||
      !JSON.parse(new TextDecoder().decode(bytes)).start_url
    )
      throw new Error("Invalid app manifest");
  } else if (type !== "image/png") throw new Error("Invalid app icon");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
  return { bytes, approved: hex === pins[url.slice(scope.length)] };
}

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
  try {
    const { approved } = await inspect(url, response.clone());
    return { response, approved };
  } catch (error) {
    void response.body?.cancel().catch(() => {});
    throw error;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const files = await Promise.all(
        [...assets].map(async (url) => {
          const { response, approved } = await download(url);
          if (!approved) throw new Error("App asset does not match release");
          return [url, response];
        }),
      );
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
  let current;
  try {
    current = await download(url);
  } catch {
    try {
      const cache = await caches.open(cacheName);
      const { bytes, approved } = await inspect(url, await cache.match(url));
      if (!approved) return Response.error();
      // Never replay unverified response headers from origin-wide storage.
      const type =
        url === index
          ? "text/html; charset=utf-8"
          : url === manifest
            ? "application/manifest+json"
            : "image/png";
      return new Response(bytes, { headers: { "Content-Type": type } });
    } catch {
      return Response.error();
    }
  }
  // A new release can go live before its worker activates. Serve that online
  // response, but keep this version's last verified offline files intact.
  if (current.approved) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(url, current.response.clone());
    } catch {
      // A storage quota or privacy setting should not block online access.
    }
  }
  return current.response;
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
