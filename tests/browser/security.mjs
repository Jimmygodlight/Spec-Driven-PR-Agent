import assert from "node:assert/strict";

export default async function security({ page, url, check, requests, context }) {
  await context.addInitScript(() => {
    if (window.top === window.self) return;
    window.attempted = [];
    for (const name of ["getItem", "setItem", "removeItem", "clear"]) {
      const original = Storage.prototype[name];
      Storage.prototype[name] = function (...args) {
        window.attempted.push(name);
        return original.apply(this, args);
      };
    }
    if ("serviceWorker" in navigator) {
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
}
