import assert from "node:assert/strict";

// Follow the same student across screens. The listings and workspace are local
// fixtures, and no private terms or role identifiers belong in history.
export default async function journeys({ page, check, url, requests, feed }) {
  const button = (name, scope = page) =>
    scope.getByRole("button", { name, exact: typeof name === "string" });
  const nav = (name) => button(name, page.locator("header nav")).click();
  const input = (name) => page.getByLabel(name, { exact: true });
  const results = page.locator(".opening");
  const search = input("Search roles");
  const picker = input("Go to page");
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("overlap:v1")));
  const mobile = { width: 390, height: 800 };
  const australia = `${url}#discover/australia`;
  await page.setViewportSize(mobile);
  await page.goto(australia);
  await results.first().waitFor();
  await search.fill("team");
  await picker.selectOption("2");
  const listing = results.nth(2);
  const title = (await listing.locator("h2").innerText()).trim();
  const atSearch = async () => {
    await results.first().waitFor();
    assert.equal(page.url(), australia);
    assert.equal(await input("Country").inputValue(), "Australia");
    assert.equal(await search.inputValue(), "team");
    assert.equal(await picker.inputValue(), "2");
    assert.equal((await listing.locator("h2").innerText()).trim(), title);
  };

  await check(
    "Navigation",
    "Resume Discover",
    "Keep the Australian results across tabs",
    async () => {
      await nav("Plan");
      await nav("Discover");
      await atSearch();
      await nav("Evidence");
      await button("Overlap home").click();
      await atSearch();
      await button("Back to search").click();
      assert(await search.evaluate((el) => el === document.activeElement && window.scrollY === 0));
      await atSearch();
      assert.equal(await read(), null);
      return "Page two, country, terms and posting order survived both return paths";
    },
  );

  const day = (offset) =>
    page.evaluate((offset) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return date.toLocaleDateString("sv-SE");
    }, offset);

  await check(
    "Navigation",
    "Saved posting",
    "Locate the selected role, even below a newer save",
    async () => {
      for (const [row, offset] of [
        [listing, 1],
        [results.nth(4), 12],
      ]) {
        await button("Save", row).click();
        await page.locator("#role-deadline").fill(await day(offset));
        await button("Save role").click();
        await button("Saved", row).waitFor();
      }
      await button("Saved", listing).click();
      const chosen = page.locator(".tracked-role:focus");
      await chosen.waitFor();
      assert.equal(await chosen.locator("h2").innerText(), title);
      assert.equal(await page.locator(".tracked-role").count(), 2);
      assert.ok(
        await chosen.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return box.top < innerHeight && box.bottom > 0;
        }),
      );
      assert.equal(page.url(), `${url}#internships`);
      assert.match(await page.title(), /My roles/);
      await nav("Discover");
      await atSearch();
      return "Focused the requested application by identity and returned to the original search";
    },
  );

  await check(
    "Student workflow",
    "Plan and evidence",
    "Use eligible roles to document a skill",
    async () => {
      await nav("Plan");
      await button("View project").waitFor();
      assert.match(await page.title(), /Plan/);
      await nav("Evidence");
      await button("Add work for SQL").click();
      await page.fill("#did", "Compared sample rows");
      await page.fill("#check", "Recomputed totals by hand");
      await button("Save example").click();
      await button("Review SQL example").waitFor();
      assert.equal((await read()).evidence[0].skill, "SQL");
      await nav("Plan");
      await page.getByRole("heading", { name: "Why Python?" }).waitFor();
      assert(!requests.some((r) => /sample%20rows|sample\+rows/i.test(r)));
      return "Recording SQL moved the recommendation to the next uncovered skill";
    },
  );

  await check(
    "Student workflow",
    "Upcoming applications",
    "Track one imminent application to submission",
    async () => {
      await nav("My roles");
      await button("Due soon 1").click();
      const item = page.locator(".tracked-role");
      assert.equal(await item.count(), 1);
      assert.equal(await item.locator("h2").innerText(), title);
      await item.getByLabel(/Stage for/).selectOption("Applied");
      await page.getByRole("heading", { name: "No applications due soon" }).waitFor();
      await button("Show all roles").click();
      assert.equal(await item.count(), 2);
      assert.equal((await read()).roles[0].tracking.stage, "Applied");
      await nav("Discover");
      await atSearch();
      await button("Applied", listing).waitFor();
      return "The application left Due soon and its new stage appeared in search";
    },
  );

  await check(
    "Discover",
    "Recover a narrow search",
    "Relax only the two blocking filters and announce the correct count",
    async () => {
      const count = feed.jobs.filter((job) => job.location.includes("Australia")).length;
      await input("City or location").fill("No matching city");
      await button("Remote").click();
      await page.getByRole("heading", { name: "No matching roles" }).waitFor();
      const action = button(`Any city + Include on-site · ${count} roles`);
      await action.scrollIntoViewIfNeeded();
      if (process.env.SHOTS)
        await page.screenshot({ path: `${process.env.SHOTS}/Recovery-mobile.png` });
      await action.click();
      await results.first().waitFor();
      assert.equal(await input("City or location").inputValue(), "");
      assert.equal(await input("Country").inputValue(), "Australia");
      assert.equal(await search.inputValue(), "team");
      assert.equal(await picker.inputValue(), "1");
      assert.equal(await page.locator(".results-bar h2:focus").innerText(), `${count} roles`);
      return "Location and remote restrictions removed, original country and terms retained";
    },
  );

  await check(
    "Student workflow",
    "Private reset",
    "Clear roles, evidence and remembered criteria",
    async () => {
      await button("Clear my data").click();
      await button("Confirm reset").click();
      assert.equal(await read(), null);
      await nav("Discover");
      await results.first().waitFor();
      assert.equal(await search.inputValue(), "");
      assert.equal(await input("Country").inputValue(), "");
      assert.equal(await picker.inputValue(), "1");
      assert.equal(await page.title(), "Discover · Overlap");
      return "Personal data cleared, no stale search in memory and a generic page title";
    },
  );
}
