// Exercise the shipped HTML on a project subpath. Bind to loopback only.
// Job fixtures are served from memory and all outbound navigations are intercepted.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import { makeFeed } from "./fixtures.mjs";

const root = process.env.BUILD_DIR || "dist";
const suites = [
  "discover",
  "student",
  "security",
  "privacy",
  "journeys",
  "directory",
  "planner",
  "backup",
  "outages",
  "platform",
  "accessibility",
  "performance",
];
const selected = process.argv.slice(2);
const engine = process.env.BROWSER || "chromium";
const prefix = "/Spec-Driven-PR-Agent/";
const files = {
  "index.html": "text/html; charset=utf-8",
  "app.webmanifest": "application/manifest+json",
  "sw.js": "text/javascript",
  ...Object.fromEntries(
    ["overlap-192", "overlap-512", "overlap-maskable", "apple-touch-icon"].map((n) => [
      `icons/${n}.png`,
      "image/png",
    ]),
  ),
};
const shell = new Map(Object.keys(files).map((name) => [name, readFileSync(join(root, name))]));
const feed = process.env.BENCH_FEED ? JSON.parse(readFileSync(process.env.BENCH_FEED)) : makeFeed();
const payload = JSON.stringify(feed);
const server = createServer((req, res) => {
  const path = req.url?.startsWith(prefix) ? req.url.slice(prefix.length) || "index.html" : null;
  if (path === "portable.html")
    return res
      .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
      .end(readFileSync("docs/index.html"));
  if (path === "internships.json")
    return res.writeHead(200, { "Content-Type": "application/json" }).end(payload);
  if (!shell.has(path)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": files[path] }).end(shell.get(path));
});
const browser = await { chromium, firefox, webkit }[engine].launch({
  ...(engine === "firefox" ? { firefoxUserPrefs: { "dom.w3c_touch_events.enabled": 1 } } : {}),
  executablePath:
    engine === "chromium" &&
    existsSync("/usr/bin/chromium") &&
    !existsSync(chromium.executablePath())
      ? "/usr/bin/chromium"
      : undefined,
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = `http://127.0.0.1:${server.address().port}${prefix}`;
const records = [];
console.log(engine, browser.version());
try {
  for (const suite of selected.length ? selected : suites) {
    assert(suites.includes(suite));
    const errors = [];
    const requests = [];
    const context = await browser.newContext({
      viewport: { width: 1440, height: 960 },
      hasTouch: engine === "firefox",
      timezoneId: "Australia/Sydney",
      serviceWorkers: suite === "platform" ? "allow" : "block",
    });
    context.setDefaultTimeout(5500);
    context.on("page", (tab) => {
      tab.on("pageerror", (e) => errors.push(e.message));
      tab.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 180));
      });
    });
    context.on("request", (r) => requests.push(r.url()));
    context.on("requestfailed", (r) => {
      if (!/abort|cancel|binding_aborted/i.test(r.failure()?.errorText || ""))
        errors.push(`Failed request: ${r.url()}`);
    });
    context.on("response", (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });
    await context.route("**/*", (route) => {
      const r = route.request();
      if (r.url().startsWith(url) && r.method() === "GET" && !r.url().includes("?"))
        return route.continue();
      if (!r.isNavigationRequest() || !r.url().startsWith("https://") || r.method() !== "GET")
        errors.push("Unexpected external or non-GET request");
      return route.fulfill({
        contentType: "text/html",
        body: "<title>Destination</title>Intercepted test destination",
      });
    });
    const page = await context.newPage();
    async function check(area, control, expected, action) {
      const row = { suite, area, control, expected, result: "FAIL" };
      records.push(row);
      try {
        row.actual = await action();
        assert.deepEqual(errors, [], `Browser errors: ${errors.join(", ")}`);
        row.result = "PASS";
      } catch (e) {
        row.actual = e.message.split("\n")[0];
        console.error(area, control);
        throw e;
      }
    }
    try {
      const run = (await import(`./${suite}.mjs`)).default;
      await run({
        page,
        context,
        url,
        feed,
        check,
        errors,
        requests,
        browser,
        root,
        shell,
        engine,
      });
      assert.deepEqual(errors, []);
      console.log(suite, records.filter((r) => r.suite === suite).length, "checks passed");
    } finally {
      await context.close();
    }
  }
} finally {
  if (process.env.LEDGER) writeFileSync(process.env.LEDGER, JSON.stringify(records, null, 2));
  await browser.close();
  server.close();
}
