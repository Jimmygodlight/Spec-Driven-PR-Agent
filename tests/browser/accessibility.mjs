import assert from "node:assert/strict";
import { makeFeed } from "./fixtures.mjs";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
export default async function accessibility({ page, url }) {
  const failures = [];
  let scans = 0;
  const button = (name) => page.getByRole("button", { name, exact: true }).first();
  const shot = async (name) => {
    scans++;
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(180);
    const issues = await page.evaluate(async () => {
      const report = await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      });
      return report.violations.map((v) => ({
        id: v.id,
        count: v.nodes.length,
        example: v.nodes[0].target,
        why: v.nodes[0].failureSummary,
      }));
    });
    if (issues.length) failures.push({ name, issues });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) failures.push({ name, overflow });
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  };
  const feed = makeFeed();
  feed.changes = {
    since: new Date(Date.now() - 7 * 86400000).toISOString(),
    added: feed.jobs.slice(0, 15).map((job) => `${job.board}:${job.id}`),
  };
  await page.route(new URL("internships.json", url).href, (r) => r.fulfill({ json: feed }));
  await page.addInitScript({ content: axe });
  await page.goto(`${url}#discover`);
  await page.locator(".opening").first().waitFor();
  await shot("Discover");
  await button("Show additions only").click();
  await shot("Weekly additions");
  await button("Show all matches").click();
  for (const name of [
    "Save search",
    "Match my skills",
    "Companies",
    "Quick review",
    "Add role",
    "Install app",
    "How it works",
  ]) {
    await button(name).click();
    await shot(name);
    await page.keyboard.press("Escape");
  }
  await button("Plan").click();
  await shot("Plan");
  await button("View project").click();
  await shot("Project");
  await page.keyboard.press("Escape");
  await button("My roles").click();
  await shot("Tracker");
  await button("Details & notes").click();
  await shot("Details");
  await page.keyboard.press("Escape");
  await button("Evidence").click();
  await shot("Evidence");
  for (const w of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 850 });
    for (const name of ["Discover", "Plan", "My roles", "Evidence"]) {
      await button(name).click();
      if (name === "Discover") await page.locator(".opening").first().waitFor();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 0) failures.push({ name, w, overflow });
      if (w === 390) await shot(`${name}-mobile`);
    }
  }
  await page.setViewportSize({ width: 320, height: 740 });
  await button("Add work for SQL").click();
  await shot("Record work");
  await page.keyboard.press("Escape");
  await button("My roles").click();
  await button("Due soon 0").click();
  await shot("Deadline queue");
  await button("My search").click();
  await button("Backup").click();
  await shot("Restore workspace");
  await page.keyboard.press("Escape");
  await button("Discover").click();
  await page.locator(".opening").first().waitFor();
  await page.getByLabel("Country", { exact: true }).selectOption("Australia");
  await page.getByLabel("City or location").fill("No matching city");
  await button("Remote").click();
  await page.locator(".alternatives button").first().scrollIntoViewIfNeeded();
  await shot("Broaden search");
  await page.locator('footer a[href="#privacy"]').click();
  await page.getByRole("heading", { name: "Privacy policy" }).waitFor();
  for (const w of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 850 });
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      failures.push({ name: "Privacy policy", w });
    if (w === 390 || w === 1440) await shot(`Privacy-${w}`);
  }
  for (const [hash, name] of [
    ["companies", "Top 500 companies"],
    ["upcoming", "Upcoming programs"],
  ]) {
    await page.goto(`${url}#${hash}`);
    await page.getByRole("heading", { level: 1, name, exact: true }).waitFor();
    for (const w of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 850 });
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
        failures.push({ name, w });
      if (w === 320 || w === 390 || w === 1440) await shot(`${name}-${w}`);
    }
  }
  for (const failure of failures) console.log(JSON.stringify(failure));
  assert.equal(failures.length, 0, "Accessibility or overflow failures");
  console.log(`${scans} WCAG scans and seven screens at five widths passed`);
}
