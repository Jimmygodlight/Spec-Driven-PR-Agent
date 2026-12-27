import assert from "node:assert/strict";

// Exercise the real network timeout and browser cache on loopback only.
export default async function outages({ page, url, feed, check }) {
  const endpoint = new URL("internships.json", url).href;
  const reload = page.getByRole("button", { name: "Reload listings" });
  const ready = page.locator('button[aria-label="Reload listings"]:enabled');
  const count = page.locator(".results-bar h2");
  const openings = page.locator(".opening");
  const picker = page.getByLabel("Go to page");
  const day = 86400000;
  const snapshot = (days, number) => ({
    ...feed,
    checkedAt: new Date(Date.now() - days * day).toISOString(),
    jobs: feed.jobs.slice(0, number).map((job) => ({ ...job, publishedAt: null })),
  });
  let response = "{";
  let gate = Promise.withResolvers();
  await page.route(endpoint, async (route) => {
    const body = response;
    if (gate) await gate.promise;
    await route.fulfill({ body, contentType: "application/json" });
  });
  const retry = async (data, timeout = 10000) => {
    response = JSON.stringify(data);
    // A request can start before React commits the busy state. Keep the
    // response pending until we see that transition, including on fast hosts.
    const pending = gate === null ? Promise.withResolvers() : null;
    if (pending) gate = pending;
    try {
      await Promise.all([page.waitForRequest(endpoint), reload.click()]);
      await page.locator('button[aria-label="Reload listings"]:disabled').waitFor();
    } finally {
      if (pending) {
        pending.resolve();
        gate = null;
      }
    }
    await ready.waitFor({ timeout });
  };
  const roles = async (n) => {
    assert.equal(await count.textContent(), `${n} ${n === 1 ? "role" : "roles"}`);
    assert.equal(await openings.count(), Math.min(12, n));
  };
  const alert = (text) => page.getByRole("alert").filter({ hasText: text }).waitFor();

  await check(
    "Discover",
    "Reload listings",
    "Replace changed listings, retain validated data on failure and recover on retry",
    async () => {
      await page.goto(`${url}#discover`);
      await page.getByText(/Checking the latest weekly listings/).waitFor();
      assert.ok(await reload.isDisabled());
      gate.resolve();
      gate = null;
      await alert(/couldn’t load roles/);
      assert.equal(await openings.count(), 0);
      await retry(snapshot(15, 2));
      await alert(/Listings are hidden/);
      assert.equal(await openings.count(), 0);
      await retry(snapshot(9, 3));
      await alert(/overdue/);
      await roles(3);
      await retry(snapshot(2, 4));
      await roles(4);
      assert.equal(await page.getByRole("alert").count(), 0);
      console.log(
        "Delayed first load, malformed cold start, 15-day expiry, nine-day warning and fresh retry passed",
      );

      const changed = snapshot(1, 6);
      changed.jobs[0].deadline = new Date(Date.now() - 3600000).toISOString();
      await retry(changed);
      await roles(5);
      const first = () => openings.first().locator("h2 a").getAttribute("href");
      assert.equal(await first(), changed.jobs[1].url);
      // Drop in-memory state. A malformed refresh must use the validated disk cache.
      response = JSON.stringify({ ...changed, jobs: [] });
      await page.reload();
      await alert(/Reload failed/);
      await roles(5);
      await retry(snapshot(2, 1));
      await roles(5);
      assert.equal(await first(), changed.jobs[1].url);
      console.log(
        "Changed snapshot, exact expiry, invalid refresh and older response fallback passed",
      );

      gate = Promise.withResolvers();
      const before = Date.now();
      try {
        await retry(snapshot(0, 1), 25000);
        assert.ok(
          Date.now() - before >= 14500,
          "The pending request should wait for the real timeout",
        );
        await alert(/Reload failed/);
        await roles(5);
        console.log(
          "Unresponsive feed recovered with cached listings after",
          Date.now() - before,
          "ms",
        );
      } finally {
        gate.resolve();
        gate = null;
      }

      const many = snapshot(0, 1);
      const stripe = many.jobs[0];
      many.jobs = Array.from({ length: 5000 }, (_, i) => {
        const id = String(i + 1);
        return {
          ...stripe,
          id,
          title: `Software Intern – Team ${id}`,
          url: `https://stripe.com/jobs/search?gh_jid=${id}`,
        };
      });
      await retry(many);
      await roles(5000);
      assert.equal(await page.getByRole("alert").count(), 0);
      const query = page.getByLabel("Search roles");
      await query.fill("Team 5000");
      await roles(1);
      assert.equal(await first(), many.jobs.at(-1).url);
      await query.fill("missing-keyword");
      await roles(0);
      assert.ok(await page.getByRole("button", { name: "Quick review" }).isDisabled());
      await query.clear();
      await picker.selectOption("417");
      assert.equal(await openings.count(), 8);
      await retry(snapshot(0, 1));
      await roles(1);
      assert.equal(await picker.count(), 0);
      assert.equal(await first(), stripe.url);
      console.log("5,000 jobs, last-page and empty searches, and refresh to one job passed");
      return "Recovered after malformed, stale and timed-out feeds. Validated 5,000 results and a final retry to one.";
    },
  );
}
