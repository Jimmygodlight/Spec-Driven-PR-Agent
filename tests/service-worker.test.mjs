import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const scope = "https://example.org/Student-Jobs/";
const index = new URL("index.html", scope).href;
const manifest = new URL("app.webmanifest", scope).href;
const icon = new URL("icons/overlap-192.png", scope).href;
const html = (version) =>
  `<html><head><meta name="application-name" content="Overlap"></head><body><script>${version}</script></body></html>`;

function worker(version = "v1", stores = new Map()) {
  const listeners = {};
  const calls = [];
  const state = { online: true, release: version, writes: true, waiting: true, claimed: false };
  const caches = {
    async open(key) {
      if (!stores.has(key)) stores.set(key, new Map());
      const store = stores.get(key);
      return {
        async match(url) {
          return store.get(url)?.clone();
        },
        async put(url, response) {
          if (!state.writes) throw new Error("Quota exceeded");
          store.set(url, response.clone());
        },
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (key) => stores.delete(key),
  };
  async function fetch(url, options) {
    calls.push({ url, options });
    if (!state.online) throw new TypeError("Offline");
    if (url === index) {
      return (
        state.override ??
        new Response(html(state.release), {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        })
      );
    }
    if (url === manifest) return Response.json({ start_url: "./" });
    return new Response("PNG", { headers: { "Content-Type": "image/png" } });
  }
  const self = {
    registration: { scope },
    addEventListener(name, handler) {
      listeners[name] = handler;
    },
    skipWaiting() {
      state.waiting = false;
    },
    clients: {
      claim() {
        state.claimed = true;
      },
    },
  };
  runInNewContext(script.replace("__OVERLAP_BUILD__", version), {
    self,
    URL,
    Response,
    AbortSignal,
    fetch,
    caches,
  });
  function dispatch(name, request) {
    let result;
    function capture(promise) {
      result = promise;
    }
    listeners[name]({ request, waitUntil: capture, respondWith: capture });
    return result;
  }
  const request = (url, mode = "navigate", method = "GET") =>
    dispatch("fetch", { url, mode, method });
  return {
    state,
    calls,
    stores,
    request,
    install: () => dispatch("install"),
    activate: () => dispatch("activate"),
  };
}

test("installs only the project shell with anonymous requests and starts all hash routes offline", async () => {
  const w = worker();
  await w.install();
  await w.activate();
  assert.equal(w.state.waiting, false);
  assert.equal(w.state.claimed, true);
  assert.deepEqual(
    w.calls.map((c) => c.url),
    [
      index,
      manifest,
      icon,
      new URL("icons/overlap-512.png", scope).href,
      new URL("icons/overlap-maskable.png", scope).href,
      new URL("icons/apple-touch-icon.png", scope).href,
    ],
  );
  for (const { options } of w.calls) {
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-cache");
  }
  w.state.online = false;
  for (const url of [scope, index, `${scope}#discover/australia`, `${index}#plan`]) {
    assert.equal(await (await w.request(url)).text(), html("v1"));
  }
  assert.equal((await (await w.request(manifest, "cors")).json()).start_url, "./");
  assert.equal(await (await w.request(icon, "no-cors")).text(), "PNG");
});

test("ignores other projects, query data, external applications, job feed and non-navigations", () => {
  const w = worker();
  for (const url of [
    "https://example.org/",
    "https://employer.example/apply",
    `${scope}internships.json`,
    `${scope}private`,
    `${scope}?search=personal`,
    `${manifest}?profile=student`,
    `${scope}icons/unlisted.png`,
  ])
    assert.equal(w.request(url), undefined);
  assert.equal(w.request(index, "cors"), undefined);
  assert.equal(w.request(index, "navigate", "POST"), undefined);
  assert.equal(w.calls.length, 0);
  assert.equal(w.stores.size, 0);
});

test("updates on a healthy response, keeps the last shell through failures and honors online reads without quota", async () => {
  const w = worker();
  await w.install();
  w.state.release = "v2";
  assert.equal(await (await w.request(scope)).text(), html("v2"));
  for (const override of [
    new Response("Maintenance", { status: 503 }),
    new Response(html("invalid"), { headers: { "Content-Type": "text/plain" } }),
    new Response("<html>Sign in</html>", { headers: { "Content-Type": "text/html" } }),
    new Response(html("broken").slice(0, -10), { headers: { "Content-Type": "text/html" } }),
  ]) {
    w.state.override = override;
    assert.equal(await (await w.request(scope)).text(), html("v2"));
  }
  w.state.override = null;
  w.state.writes = false;
  w.state.release = "v3";
  assert.equal(await (await w.request(index)).text(), html("v3"));
  w.state.online = false;
  assert.equal(await (await w.request(scope)).text(), html("v2"));
});

test("a failed build cannot replace the previous shell and activation cleans only its own scope", async () => {
  const old = worker();
  await old.install();
  const [previous] = old.stores.keys();
  old.stores.set("overlap-feed:private", new Map());
  old.stores.set(previous.replace("Student-Jobs", "Another-Project"), new Map());
  const next = worker("v2", old.stores);
  next.state.override = new Response("<html>Not Overlap</html>");
  await assert.rejects(next.install(), /Incomplete/);
  assert.equal(next.state.waiting, true);
  assert.equal(next.stores.size, 3);
  next.state.override = null;
  await next.install();
  assert(next.stores.has(previous));
  await next.activate();
  assert(!next.stores.has(previous));
  assert(next.stores.has("overlap-feed:private"));
  assert(next.stores.has(previous.replace("Student-Jobs", "Another-Project")));
  assert.equal(next.stores.size, 3);
  next.state.online = false;
  assert.equal(await (await next.request(index)).text(), html("v2"));
});
