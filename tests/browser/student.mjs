import assert from "node:assert/strict";
import { makeFeed } from "./fixtures.mjs";

// Intercept only the public feed. Use real browser storage, native dialogs and a
// controlled clock so midnight, a slow test runner and a new week are repeatable.
export default async function student({ page, url, check, requests }) {
  const feed = makeFeed();
  const base = Date.now();
  const day = 86400000;
  const date = (offset) => new Date(base + offset).toISOString();
  const statement = "International students are welcome to apply.";
  const job = (i, title, deadline, excerpt = `Use Python. ${statement}`) => ({
    ...feed.jobs[i],
    location: "Alexandria, NSW, Australia",
    publishedAt: date(-day),
    deadline: deadline === null ? null : date(deadline),
    title,
    excerpt,
  });
  const first = job(0, "Software Engineer Intern", 2 * day);
  const returning = job(1, "SDE Intern", 3 * day);
  const added = job(2, "Unreal Engine Programmer Intern", 4 * day);
  const java = job(3, "Software Developer Intern", null, `Use Java. ${statement}`);
  const closing = job(4, "Control Systems Engineer", 3500, "Visa sponsorship is not available.");
  const later = job(5, "Data Analyst", 7 * day + 1500, "Must have work rights.");
  const unclear = job(6, "Business Developer", null, "Will you require visa sponsorship?");
  const closed = job(7, "Software Engineer Intern", 0);
  const initial = [first, returning, java, closing, later, unclear, closed];
  const snapshot = (jobs, offset) => ({
    ...feed,
    jobs,
    boards: [...new Set(jobs.map((j) => j.board))],
    checkedAt: date(offset),
  });
  let data = snapshot(initial, -180000);
  await page.route(new URL("internships.json", url).href, (route) => route.fulfill({ json: data }));
  await page.clock.install({ time: new Date(base - 60000) });
  await page.clock.pauseAt(new Date(base));
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("overlap:v1")));
  const dialog = page.getByRole("dialog", { name: "Saved searches" });
  const btn = (name, root = page) => root.getByRole("button", { name, exact: true });
  const click = (name, root) => btn(name, root).click();
  const query = page.getByLabel("Search roles", { exact: true });
  const rights = page.getByLabel("Work rights", { exact: true });
  const watch = page.locator(".watch-trigger");
  const cards = page.locator(".opening");
  const selected = async (...jobs) => {
    const count = jobs.length;
    await page
      .locator(".results-bar h2")
      .filter({ hasText: new RegExp(`^${count} roles?$`) })
      .waitFor();
    assert.deepEqual(
      await cards.locator("h2 a").evaluateAll((els) => els.map((el) => el.href)),
      jobs.map((j) => j.url),
    );
  };
  await page.goto(`${url}#discover/australia`);
  await check(
    "Deadlines",
    "Closing soon",
    "Order known deadlines and update both seven-day boundaries automatically",
    async () => {
      await selected(first, returning, java, closing, later, unclear);
      await click("Closing soon 3");
      await selected(closing, first, returning);
      assert.equal(await page.getByLabel("Sort results").inputValue(), "closing");
      assert.equal(await cards.locator(".closing.imminent").count(), 3);
      await page.clock.runFor(1500);
      await selected(closing, first, returning, later);
      await page.clock.runFor(2000);
      await selected(first, returning, later);
      await click("Closing soon 3");
      await selected(first, returning, java, later, unclear);
      return "A role entered at precisely seven days and another left at its deadline. Unknown times stayed out.";
    },
  );
  await check(
    "Eligibility",
    "Work rights",
    "Keep unknowns distinct and show the posting’s own evidence",
    async () => {
      await rights.selectOption("unknown");
      await selected(unclear);
      assert.equal(await cards.locator(".rights-quote").count(), 0);
      await rights.selectOption("international");
      await selected(first, returning, java);
      const evidence = cards.first().locator(".rights-quote");
      await evidence.locator("summary").click();
      assert.equal(await evidence.locator("p").innerText(), `“${statement}”`);
      return "A sponsorship question stayed unknown. Confirmed wording remained visible verbatim.";
    },
  );
  await check(
    "Alerts",
    "Save search",
    "Persist typed stage, eligibility, country and skill profile without posting text",
    async () => {
      const before = requests.length;
      await query.fill("SWE internship in Sydney");
      await selected(first, returning, java);
      await page.locator(".profile-button").click();
      const skills = page.locator(".explore-panel");
      await click("Python", skills);
      await click("Show matches first", skills);
      await click("My matches");
      await selected(first, returning);
      await click("Save search");
      await click("Save this search", dialog);
      assert.ok(await btn("Saved", dialog).isDisabled());
      const { searches, profile } = await state();
      assert.deepEqual(profile, ["Python"]);
      assert.equal(searches.length, 1);
      assert.deepEqual(
        searches[0].seen,
        [first, returning].map((j) => `posting:${j.board}:${j.id}`),
      );
      assert.ok(!JSON.stringify(searches).includes(statement));
      assert.equal(requests.length, before);
      await click("Close", dialog);
      return "Saved once, stored two identifiers and no posting body. No network calls.";
    },
  );
  await check(
    "Alerts",
    "New matches",
    "On a partial update restore saved filters and isolate one new matching posting",
    async () => {
      data = snapshot([first, java, added, unclear], -120000);
      await page.setViewportSize({ width: 320, height: 760 });
      await page.reload();
      await watch.filter({ hasText: "1 new" }).click();
      assert.ok(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth + 1));
      await click("1 new", dialog);
      await selected(added);
      assert.equal(await query.inputValue(), "SWE internship in Sydney");
      assert.equal(await rights.inputValue(), "international");
      assert.equal(await btn("My matches").getAttribute("aria-pressed"), "true");
      assert.equal(await cards.locator(".new-flag").count(), 1);
      await page.getByLabel("Sort results").selectOption("closing");
      await selected(added);
      await watch.click();
      assert.ok(await btn("Saved", dialog).isDisabled());
      await click("Close", dialog);
      assert.ok(await watch.evaluate((el) => el === document.activeElement));
      await page.getByLabel("Sort results").selectOption("match");
      await click("View all matches");
      await selected(first, added);
      await click("View new only");
      await selected(added);
      assert.equal((await state()).searches[0].seen.length, 2);
      return "One unread result on a phone, profile mismatch excluded. Reading preserved the alert.";
    },
  );
  await check(
    "Alerts",
    "Return from My roles",
    "Retain the new-only view across navigation without marking a result as read",
    async () => {
      const before = await state();
      await click("My roles");
      await click("Discover");
      await selected(added);
      assert.equal(page.url(), `${url}#discover/australia`);
      assert.equal(await query.inputValue(), "SWE internship in Sydney");
      assert(await btn("View all matches").isVisible());
      assert.deepEqual(await state(), before);
      return "Returned to the one unread result without changing the saved search";
    },
  );
  await check(
    "Alerts",
    "Mark as seen",
    "Keep prior matches during board outages and recovery",
    async () => {
      await watch.click();
      await click("Mark as seen", dialog);
      await click("Close", dialog);
      await selected(first, added);
      assert.equal((await state()).searches[0].seen.length, 3);
      data = snapshot([...initial, added], -60000);
      await page.reload();
      await watch.click();
      assert.equal(await btn("Mark as seen", dialog).count(), 0);
      await click("View 3 roles", dialog);
      await selected(first, returning, added);
      assert.equal(await cards.locator(".new-flag").count(), 0);
      return "Restored board produced zero false alerts. All three matching roles were accessible.";
    },
  );
  await check(
    "Alerts",
    "Remove saved search",
    "Cancel first, then remove only the saved filters",
    async () => {
      await watch.click();
      const remove = dialog.getByRole("button", { name: /^Remove saved search/ });
      await remove.click();
      assert.ok(await btn("Cancel", dialog).evaluate((el) => el === document.activeElement));
      await click("Cancel", dialog);
      assert.ok(await remove.evaluate((el) => el === document.activeElement));
      assert.equal((await state()).searches.length, 1);
      await remove.click();
      await click("Remove search", dialog);
      assert.equal((await state()).searches?.length ?? 0, 0);
      assert.deepEqual((await state()).profile, ["Python"]);
      await click("Close", dialog);
      await selected(first, returning, added);
      return "Cancellation preserved the saved search. Confirmation retained the active results and profile.";
    },
  );
  await check(
    "Alerts",
    "Blocked storage",
    "Show a recoverable write error without a false saved state",
    async () => {
      await click("Save search");
      const saved = await state();
      await page.evaluate(() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = () => {
          Storage.prototype.setItem = original;
          throw new DOMException("Test storage quota", "QuotaExceededError");
        };
      });
      await click("Save this search", dialog);
      await dialog.getByRole("alert").waitFor();
      assert.deepEqual(await state(), saved);
      await click("Save this search", dialog);
      assert.equal((await state()).searches.length, 1);
      await click("Close", dialog);
      return "Simulated quota failure preserved the original records. Retrying saved exactly one search.";
    },
  );
  await check(
    "Alerts",
    "Clear my data",
    "Remove search records and profile through the standard privacy controls",
    async () => {
      await click("Clear my data");
      await click("Confirm reset");
      assert.equal(await state(), null);
      await page.goto(`${url}#discover/australia`);
      await btn("Save search").waitFor();
      assert.equal(await btn("My matches").count(), 0);
      return "No saved searches or skills remained.";
    },
  );
  await check(
    "Deadlines",
    "Quick review during expiry",
    "Keep the current role when earlier cards expire and stop on an expired selection",
    async () => {
      const current = await page.evaluate(() => Date.now());
      const soon = (item, ms) => ({ ...item, deadline: new Date(current + ms).toISOString() });
      data = snapshot([soon(first, 1000), soon(returning, 2000), added], 0);
      await page.reload();
      await click("Quick review");
      const review = page.locator(".explore-panel");
      await click("Skip", review);
      await page.clock.runFor(1000);
      assert.equal(await review.locator(".review-card h3").innerText(), returning.title);
      await page.clock.runFor(1000);
      await review.getByRole("status").waitFor();
      assert.equal(await btn("Save", review).count(), 0);
      await click("Review current roles", review);
      assert.equal(await review.locator(".review-card h3").innerText(), added.title);
      await click("Close", review);
      return "A role retained focus as the list shifted. An expired role could not be mistaken for its replacement.";
    },
  );
}
