import assert from "node:assert/strict";

export default async function privacy({ page, url, requests, check, context }) {
  const button = (name) => page.getByRole("button", { name, exact: true }).first();
  const link = (scope) => scope.getByRole("link", { name: "Privacy policy", exact: true });
  const policy = page.getByRole("heading", { name: "Privacy policy", exact: true });
  await context.addInitScript(() => {
    window.workspaceAccess = [];
    for (const op of ["getItem", "setItem", "removeItem"]) {
      const original = Storage.prototype[op];
      Storage.prototype[op] = function (key, ...args) {
        if (key === "overlap:v1") window.workspaceAccess.push(op);
        return original.call(this, key, ...args);
      };
    }
  });
  for (const version of ["", "portable.html"]) {
    await check(
      "Policy",
      version || "Website",
      "Read the policy directly before opening a workspace",
      async () => {
        const before = requests.length;
        await page.goto(`${url}${version}#privacy`);
        await policy.waitFor();
        const text = await page.locator("main").innerText();
        for (const detail of [
          "IP address",
          "GitHub Pages",
          "résumé",
          "unencrypted",
          "Clear my data",
          "Confirm reset",
          "Backup",
          "GitHub Privacy Statement",
          "weekly",
          "public",
        ])
          assert(text.includes(detail), detail);
        assert.match(await page.title(), /Privacy policy/);
        assert.deepEqual(await page.evaluate(() => window.workspaceAccess), []);
        assert(!requests.slice(before).some((u) => u.includes("internships.json")));
        assert.equal(
          await page
            .locator("main a[href^='https://']")
            .evaluateAll((links) =>
              links.every(
                (l) => l.relList.contains("noreferrer") && l.relList.contains("noopener"),
              ),
            ),
          true,
        );
        await page.getByRole("link", { name: "Open Overlap", exact: true }).click();
        await page.getByRole("navigation", { name: "Workspace" }).waitFor();
        // Let the website finish its initial cache operation before navigating
        // away to the separate portable document, which has no feed.
        if (!version) await page.locator(".opening").first().waitFor();
        return "Policy opens without personal storage or a listings request and links back to Overlap";
      },
    );
  }
  await check("Policy", "All views", "Use the footer and preserve search on return", async () => {
    await page.goto(`${url}#discover/australia`);
    await page.locator(".opening").first().waitFor();
    const marker = "private-search-491";
    const field = page.getByLabel("Search roles", { exact: true });
    await field.fill(marker);
    await link(page.locator("footer")).click();
    await policy.waitFor();
    assert(page.url().endsWith("#privacy"));
    await page.goBack();
    assert.equal(await field.inputValue(), marker);
    await field.clear();
    for (const name of ["Plan", "My roles", "Evidence", "Discover"]) {
      await button(name).click();
      assert.equal(await link(page.locator("footer")).getAttribute("href"), "#privacy");
    }
    assert(!requests.some((u) => u.includes(marker)));
    return "All main views offer a policy link and the private query stays in memory";
  });
  await check(
    "Policy",
    "Résumé and saved-search notices",
    "Read disclosures before submitting, keep drafts and avoid transmitting text",
    async () => {
      await page.locator(".opening").first().waitFor();
      await button("Match my skills").click();
      const input = page.locator("#resume");
      const marker = "private-resume-379";
      await input.fill(`SQL ${marker}`);
      const modal = page.locator("dialog[open]");
      assert.equal(await input.getAttribute("aria-describedby"), "resume-privacy");
      const [privacyTab] = await Promise.all([context.waitForEvent("page"), link(modal).click()]);
      await privacyTab.getByRole("heading", { name: "Privacy policy", exact: true }).waitFor();
      assert(await privacyTab.evaluate(() => window.opener === null));
      await privacyTab.close();
      assert.equal(await input.inputValue(), `SQL ${marker}`);
      await button("Find skills").click();
      assert.equal(await input.inputValue(), "");
      await page.keyboard.press("Escape");
      await button("Save search").click();
      assert(await page.locator("#search-privacy").isVisible());
      await page.keyboard.press("Escape");
      assert.equal(await page.evaluate(() => localStorage.getItem("overlap:v1")), null);
      assert(!requests.some((u) => u.includes(marker)));
      return "Draft kept on viewing policy, cleared on scan, no personal records saved";
    },
  );
}
