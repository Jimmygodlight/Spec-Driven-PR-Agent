import assert from "node:assert/strict";

export default async function security({ page, url, check, requests, context }) {
  await context.addInitScript(() => {
    const framed = window.top !== window.self;
    window.attempted = [];
    for (const name of ["getItem", "setItem", "removeItem", "clear"]) {
      const original = Storage.prototype[name];
      Storage.prototype[name] = function (...args) {
        if (framed || args[0] === "overlap:v1") window.attempted.push(name);
        return original.apply(this, args);
      };
    }
    if (framed && "serviceWorker" in navigator) {
      navigator.serviceWorker.register = () => {
        window.attempted.push("register");
        return Promise.resolve();
      };
    }
  });
  for (const [kind, route] of [
    ["website", "#discover"],
    ["planner", "portable.html#plan"],
  ]) {
    await check(
      "Privacy",
      `Embedded ${kind}`,
      "Block embedded access before personal records, worker registration or feed requests",
      async () => {
        await page.setContent(`<iframe title="Embedded" src="${url}${route}"></iframe>`);
        const frame = page.frames().find((item) => item.parentFrame());
        assert(frame);
        assert.equal(
          await frame.locator("#root").textContent(),
          "Open Overlap in its own tab to use your private workspace.",
        );
        assert.equal(await frame.locator("button, input, textarea, a").count(), 0);
        assert.deepEqual(await frame.evaluate(() => window.attempted), []);
        assert(!requests.some((r) => r.endsWith("/internships.json")));
        return "No interactive controls, workspace access, worker setup or feed downloads";
      },
    );
  }

  await check(
    "Security",
    "Unsupported links",
    "Only known routes can open the workspace, and no URL selects a user or record",
    async () => {
      const before = requests.length;
      for (const hash of ["#admin", "#internships/42", "#plan?id=42", "#privacy/other"]) {
        await page.goto(`${url}${hash}`);
        await page.getByRole("heading", { name: "Page not found", exact: true }).waitFor();
        assert.equal(await page.locator("nav, input, textarea").count(), 0);
        assert.deepEqual(await page.evaluate(() => window.attempted), []);
      }
      assert(!requests.slice(before).some((r) => r.endsWith("/internships.json")));
      await page.getByRole("link", { name: "Privacy policy" }).click();
      await page.getByRole("heading", { name: "Privacy policy" }).waitFor();
      assert.deepEqual(await page.evaluate(() => window.attempted), []);
      return "No workspace access or feed download for unknown links or the policy";
    },
  );

  await check(
    "Privacy",
    "Direct opening",
    "Direct navigation still works without a referrer",
    async () => {
      await page.goto(url);
      await page.locator(".opening").first().waitFor();
      assert.equal(
        await page.evaluate(() => document.querySelector('meta[name="referrer"]').content),
        "no-referrer",
      );
      const links = page.locator('a[target="_blank"]');
      assert((await links.count()) > 0);
      assert(
        await links.evaluateAll((items) =>
          items.every(
            (link) =>
              link.protocol === "https:" &&
              link.relList.contains("noopener") &&
              link.relList.contains("noreferrer"),
          ),
        ),
      );
      return "Normal search opens with isolated HTTPS links";
    },
  );

  await check(
    "Security",
    "Untrusted text",
    "Keep manual records inert and local through save, reload and deletion",
    async () => {
      const button = (name) => page.getByRole("button", { name, exact: true }).first();
      const marker = "<strong>Campus QA 831</strong>";
      const data = () => page.evaluate(() => localStorage.getItem("overlap:v1"));
      const notice = async (id) => {
        const link = page.locator(`#${id}-privacy a[href='#privacy']`);
        await link.waitFor();
        assert.equal(await link.getAttribute("rel"), "noopener noreferrer");
      };
      const start = requests.length;
      await button("Add role").click();
      await notice("role");
      await page.fill("#company", marker);
      await page.fill("#title", "Analytics trainee");
      await page.fill("#text", "Write SQL queries. Treat these words as plain text.");
      await button("Save role").click();
      await button("I have an example").click();
      await notice("evidence");
      await page.fill("#did", "Checked the sample");
      await page.fill("#check", "Reviewed the results");
      await button("Save example").click();
      await button("My roles").click();
      await button("Details & notes").click();
      await notice("notes");
      await page.getByLabel("Application notes").fill(marker);
      await button("Save details").click();
      const saved = await data();
      assert.equal(JSON.parse(saved).roles[0].company, marker);
      assert.equal(requests.length, start);
      await page.reload();
      await page.getByText(marker, { exact: true }).first().waitFor();
      assert.equal(await page.locator("strong").filter({ hasText: "Campus QA 831" }).count(), 0);
      assert.equal(await data(), saved);
      await button("Backup").click();
      await notice("backup");
      await page.keyboard.press("Escape");
      await button("Clear my data").click();
      await button("Confirm reset").click();
      assert.equal(await data(), null);
      assert(!requests.some((r) => r.includes("831")));
      return "Literal markup, no request during edits and personal records removed after confirmation";
    },
  );
}
