import { siteAddress } from "../../scripts/site.mjs";
import assert from "node:assert/strict";

export default async function platform({ page, context, url, check, engine, requests, errors }) {
  const key = "overlap:v1";
  const stored = () => page.evaluate((k) => localStorage.getItem(k), key);
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: true }).first();
  const click = (name) => button(name).click();
  const heading = (name) => page.getByRole("heading", { name, exact: true }).first().waitFor();
  const roles = () => page.locator(".opening").first().waitFor();
  const go = async (hash) => {
    await page.goto(url + hash);
  };
  await go("");
  await roles();
  await check(
    "Navigation",
    "Skip to content",
    "Reach the current main region from the keyboard.",
    async () => {
      await page.keyboard.press("Tab");
      assert(await button("Skip to content").evaluate((el) => el === document.activeElement));
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(() => document.activeElement.tagName), "MAIN");
      return "First tab stop moved focus past the navigation.";
    },
  );
  for (const [name, hash, title] of [
    ["Plan", "plan", "What to build next"],
    ["My roles", "internships", "Your roles"],
    ["Evidence", "evidence", "Your evidence"],
    ["Discover", "discover", "Discover jobs & internships"],
  ]) {
    await check("Navigation", name, `Reach ${title} and reopen the same view.`, async () => {
      await click(name);
      await heading(title);
      assert.equal(page.url(), `${url}#${hash}`);
      await page.reload();
      await heading(title);
      assert.equal(await page.locator("header nav button[aria-current=page]").innerText(), name);
      return `Opened #${hash} with the matching active tab after reload.`;
    });
  }
  await check(
    "Navigation",
    "Overlap home",
    "Return to Discover and preserve an active Australian search.",
    async () => {
      await click("Plan");
      await click("Overlap home");
      await roles();
      assert.equal(page.url(), `${url}#discover`);
      await page.reload();
      await roles();
      assert.equal(
        await page.locator("header nav button[aria-current=page]").innerText(),
        "Discover",
      );
      await go("#discover/australia");
      await roles();
      const query = page.getByLabel("Search roles", { exact: true });
      await query.fill("team");
      const picker = page.getByLabel("Go to page");
      await picker.selectOption("2");
      await button("Overlap home").focus();
      await page.evaluate(() => window.scrollTo(0, 500));
      assert((await page.evaluate(() => scrollY)) > 0);
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(() => scrollY), 0);
      assert.equal(page.url(), `${url}#discover/australia`);
      assert.equal(await query.inputValue(), "team");
      assert.equal(await page.getByLabel("Country", { exact: true }).inputValue(), "Australia");
      assert.equal(await picker.inputValue(), "2");
      await click("Plan");
      return "The logo reopened Discover and returned to the top without losing search or page.";
    },
  );
  await check(
    "Help",
    "How it works",
    "Explain sources, scoring, application status and storage.",
    async () => {
      await click("How it works");
      const text = await page.locator("dialog").innerText();
      for (const term of ["weekly", "Consider", "example", "browser"]) assert(text.includes(term));
      return "Read the rules and privacy notice from the dialog.";
    },
  );
  await check("Help", "Close", "Dismiss without modifying the workspace.", async () => {
    await button("Close", page.locator("dialog")).click();
    assert.equal(await stored(), null);
    assert(await button("How it works").evaluate((el) => el === document.activeElement));
    return "Focus returned to Help, storage remained empty.";
  });
  await check(
    "Install",
    "Install app",
    "Open optional instructions from the website footer and keep the current page.",
    async () => {
      assert.equal(await button("Install app", page.locator("header")).count(), 0);
      await button("Install app", page.locator("footer")).click();
      await heading("Install Overlap");
      assert.equal(page.url(), `${url}#plan`);
      return "Opened the guide from the Plan footer. No installation action was in the header.";
    },
  );
  for (const [device, word] of [
    ["Android", "three-dot"],
    ["iPhone / iPad", "Share"],
    ["Computer", "Edge"],
  ]) {
    await check("Install", device, "Change the visible installation steps.", async () => {
      await click(device);
      assert.equal(await button(device).getAttribute("aria-pressed"), "true");
      assert((await page.locator("dialog ol").innerText()).includes(word));
      return `Displayed ${device} instructions including ${word}.`;
    });
  }
  await check(
    "Install",
    "Close installation guide",
    "Restore the trigger or resolve the install shortcut to Discover.",
    async () => {
      await click("Close installation guide");
      assert(await button("Install app").evaluate((el) => el === document.activeElement));
      await go("#install");
      await heading("Install Overlap");
      await page.keyboard.press("Escape");
      await roles();
      assert.equal(page.url(), `${url}#discover`);
      assert.equal(await page.evaluate(() => document.activeElement.tagName), "MAIN");
      return "Both trigger and #install paths recovered correctly.";
    },
  );
  await check(
    "Install",
    "Install Overlap prompt handler",
    "Consume one browser install event once and keep help after dismissal.",
    async () => {
      await page.evaluate(() => {
        window.promptCalls = 0;
        const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
          prompt: async () => {
            window.promptCalls++;
          },
          userChoice: Promise.resolve({ outcome: "dismissed" }),
        });
        window.dispatchEvent(event);
      });
      await click("Install app");
      await click("Install Overlap");
      await button("Install Overlap").waitFor({ state: "hidden" });
      assert.equal(await page.evaluate(() => window.promptCalls), 1);
      assert(await page.locator("dialog ol").isVisible());
      await page.keyboard.press("Escape");
      return "One simulated prompt call. Device guide remained available.";
    },
  );
  await check(
    "Recovery",
    "Reset stored data",
    "Preserve an invalid record until confirmed.",
    async () => {
      await page.evaluate((k) => localStorage.setItem(k, "incomplete"), key);
      await page.reload();
      await click("Reset stored data");
      await click("Cancel");
      assert.equal(await stored(), "incomplete");
      await click("Reset stored data");
      await click("Confirm reset");
      await heading("Start with a role");
      assert.equal(await stored(), null);
      return "Cancel preserved the original bytes, confirmation cleared only test data.";
    },
  );
  await go("#discover/australia");
  await roles();
  await button("Save").click();
  await click("Save role");
  const saved = await stored();
  assert.equal(JSON.parse(saved).roles.length, 1);
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 670 });
  await click("My roles");
  const footer = page.locator("footer");
  for (const label of ["Backup", "Clear my data", "Install app", "How it works"]) {
    const action = button(label, footer);
    assert.equal(await action.innerText(), label);
    assert(await action.isVisible());
  }
  assert(await footer.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await page.setViewportSize(viewport);
  await go("#discover/australia");
  await roles();
  const other = await context.newPage();
  await other.goto(`${url}#internships`);
  const stage = other.locator(".track-stage select");
  await stage.selectOption("Applied");
  await click("My roles");
  await page.locator(".track-stage select").selectOption("Closed");
  await page.getByText(/another tab/).waitFor();
  assert.equal(JSON.parse(await stored()).roles[0].tracking.stage, "Applied");
  await page.reload();
  assert.equal(await page.locator(".track-stage select").inputValue(), "Applied");
  await other.close();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Test quota", "QuotaExceededError");
    };
  });
  await page.locator(".track-stage select").selectOption("Interview");
  await page.locator("#warning").waitFor();
  assert.equal(JSON.parse(await stored()).roles[0].tracking.stage, "Applied");
  assert.equal(await page.locator(".track-stage select").inputValue(), "Interview");
  await page.reload();
  assert.equal(await page.locator(".track-stage select").inputValue(), "Applied");
  console.log("Two-tab conflict and quota errors preserved the last valid record");
  if (engine === "chromium") {
    await go("#discover/australia");
    await roles();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    for (let i = 0; i < 45; i++) {
      if (await page.evaluate(() => !!navigator.serviceWorker.controller)) break;
      await page.waitForTimeout(100);
    }
    assert(await page.evaluate(() => !!navigator.serviceWorker.controller));
    assert.deepEqual(errors, []);
    await context.setOffline(true);
    await page.reload();
    await roles();
    await page.getByText(/offline.*downloaded list/i).waitFor();
    await click("My roles");
    assert.equal(await page.locator(".track-stage select").inputValue(), "Applied");
    await click("Discover");
    await roles();
    const refreshed = page.waitForResponse(
      (r) => r.url() === `${url}internships.json` && r.status() === 200,
    );
    // A network-first worker may report its intentional offline miss before serving cache.
    for (const error of errors) assert.equal(error, `Failed request: ${url}index.html`);
    console.log("Expected offline shell misses", errors.length);
    errors.length = 0;
    await context.setOffline(false);
    await refreshed;
    assert(!requests.some((u) => u.startsWith(url) && u.includes("?")));
    console.log("Service worker, offline reload, cached listing navigation and reconnect passed");
  }
  await check(
    "Recovery",
    "Reload Overlap",
    "Recover from a controlled render fault without deleting saved work.",
    async () => {
      const previous = await stored();
      const fault = await context.newPage();
      await fault.addInitScript(() => {
        if (!sessionStorage.getItem("test-fault")) {
          sessionStorage.setItem("test-fault", "once");
          // Some engines stringify an Error console argument as just "Error".
          // Normalize only the exact object this test throws. Keep all other
          // errors and the browser's real exception handling intact.
          const injected = new Error("Intentional render fixture");
          const original = console.error.bind(console);
          console.error = (...args) =>
            original(...args.map((arg) => (arg === injected ? injected.message : arg)));
          window.matchMedia = () => {
            throw injected;
          };
        }
      });
      assert.deepEqual(errors, []);
      await fault.goto(`${url}#internships`);
      const retry = button("Reload Overlap", fault);
      await retry.waitFor();
      assert(!(await fault.locator("main").innerText()).includes("Intentional render fixture"));
      for (const message of errors) assert.match(message, /Intentional render fixture/);
      errors.length = 0;
      await retry.click();
      await fault.locator(".track-stage").first().waitFor();
      assert.equal(await stored(), previous);
      await fault.close();
      return "Rendered recovery without disclosing exception details. Reload recovered the saved application.";
    },
  );
  await check(
    "Offline planner",
    "Browse openings online",
    "Open online Discover in an isolated tab from the downloaded planner.",
    async () => {
      await page.evaluate((k) => localStorage.removeItem(k), key);
      await page.goto(`${url}portable.html#plan`);
      await heading("What to build next");
      await click("Discover");
      const link = page.getByRole("link", { name: "Browse openings online" });
      await link.waitFor();
      assert.equal(await page.locator(".search-tools").count(), 0);
      const newPage = page.waitForEvent("popup");
      await link.click();
      const dest = await newPage;
      await dest.waitForLoadState();
      assert.equal(dest.url(), `${siteAddress()}#discover`);
      assert.equal(await dest.title(), "Destination");
      assert(await dest.evaluate(() => !window.opener));
      await dest.close();
      await click("Overlap home");
      await heading("What to build next");
      assert.equal(page.url(), `${url}portable.html#plan`);
      return "The portable build opened the intercepted Discover URL. Its logo returned to Plan.";
    },
  );
}
