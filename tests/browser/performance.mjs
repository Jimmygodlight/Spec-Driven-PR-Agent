// Chromium lab observations. Event Timing for one scripted journey is not field INP.
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";

function observe() {
  const metrics = { lcp: 0, cls: 0, interaction: 0, blocking: 0 };
  window.lab = metrics;
  let start = 0,
    last = 0,
    score = 0;
  function watch(type, handle) {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) handle(entry);
    }).observe({ type, buffered: true, durationThreshold: 16 });
  }
  watch("largest-contentful-paint", (e) => {
    metrics.lcp = e.startTime;
  });
  watch("layout-shift", (e) => {
    if (e.hadRecentInput) return;
    if (!score || e.startTime - last >= 1000 || e.startTime - start >= 5000) {
      start = e.startTime;
      score = 0;
    }
    score += e.value;
    last = e.startTime;
    metrics.cls = Math.max(metrics.cls, score);
  });
  watch("event", (e) => {
    if (e.interactionId) metrics.interaction = Math.max(metrics.interaction, e.duration);
  });
  watch("longtask", (e) => {
    metrics.blocking += Math.max(0, e.duration - 50);
  });
  const observer = new MutationObserver(() => {
    if (document.querySelector(".opening")) {
      metrics.listed = performance.now();
      observer.disconnect();
    }
  });
  observer.observe(document, { childList: true, subtree: true });
}
export default async function performanceLab({ browser, url, shell, feed, engine }) {
  assert.equal(engine, "chromium");
  const html = shell.get("index.html");
  console.log(
    JSON.stringify({ bytes: html.length, gzip: gzipSync(html).length, jobs: feed.jobs.length }),
  );
  for (const width of [1440, 390]) {
    const runs = [];
    for (let i = 0; i < 5; i++) {
      const c = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      await c.addInitScript(observe);
      const p = await c.newPage();
      const problems = [];
      p.on("pageerror", (e) => problems.push(e.message));
      await p.goto(`${url}#discover`);
      await p.locator(".opening").first().waitFor({ timeout: 7000 });
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(450);
      await p.getByLabel("Search roles", { exact: true }).click();
      await p.keyboard.type("python", { delay: 60 });
      await p.waitForTimeout(250);
      await p.getByRole("button", { name: "Clear filters", exact: true }).first().click();
      await p.waitForTimeout(250);
      await p.getByRole("button", { name: "Page 2", exact: true }).click();
      await p.waitForTimeout(300);
      runs.push(
        await p.evaluate(() => {
          const fetches = performance
            .getEntriesByType("resource")
            .filter((e) => e.name.endsWith("internships.json"));
          return { ...window.lab, feed: fetches[0].duration, requests: fetches.length };
        }),
      );
      assert.deepEqual(problems, []);
      await c.close();
    }
    const median = Object.fromEntries(
      Object.keys(runs[0]).map((k) => [
        k,
        +runs
          .map((r) => r[k])
          .sort((a, b) => a - b)[2]
          .toFixed(4),
      ]),
    );
    console.log(JSON.stringify({ width, median, runs }));
    assert(runs.every((r) => r.lcp > 0 && r.listed > 0 && r.requests === 1));
  }
}
