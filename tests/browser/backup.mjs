import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

export default async function backup({ page, context, url, check, requests }) {
  const test = (control, expected, action) => check("Backup", control, expected, action);
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: true });
  const click = (name, scope) => button(name, scope).click();
  const dialog = page.getByRole("dialog", { name: "Backup and restore" });
  const input = dialog.getByLabel("Backup file");
  const saveFile = (buffer, name = "my-backup.json") =>
    input.setInputFiles({ name, mimeType: "application/json", buffer });
  const raw = () => page.evaluate(() => localStorage.getItem("overlap:v1"));
  const close = () => dialog.waitFor({ state: "hidden" });
  const trigger = button("Backup");
  function open() {
    return trigger.press("Enter");
  }
  let contents, backupFile;
  await page.goto(`${url}#plan`);
  await test(
    "Backup",
    "Offer local recovery only in My search and identify unencrypted private data.",
    async () => {
      await button("My search").waitFor();
      assert.ok(await trigger.isHidden());
      await click("My search");
      await open();
      await input.waitFor();
      assert.match(await dialog.innerText(), /unencrypted/);
      assert.ok(await button("Download backup").isHidden());
      assert.equal(await raw(), null);
      return "The fictional workspace had no backup. My search explained privacy and offered restore only.";
    },
  );
  await test(
    "Close",
    "Dismiss the file chooser dialog without data changes and restore keyboard focus.",
    async () => {
      await click("Close", dialog);
      await close();
      assert.ok(await trigger.evaluate((el) => el === document.activeElement));
      assert.equal(await raw(), null);
      return "Focus returned to Backup and storage was unchanged.";
    },
  );

  // Produce a real backup via normal account-free flows, including stage history and evidence.
  await page.locator("#add").click();
  await page.fill("#company", "Campus");
  await page.fill("#title", "Analytics trainee");
  await page.fill("#text", "Write SQL queries.");
  await click("Save role");
  await click("I have an example");
  await page.fill("#did", "Checked row counts.");
  await page.fill("#check", "Recomputed the totals.");
  await click("Save example");
  await click("My roles");
  await page.getByLabel(/Stage for/).selectOption("Applied");
  await click("Details & notes");
  await page.getByLabel("Application notes").fill("Check dates 📆");
  await click("Save details");
  const saved = await raw();
  const calls = requests.length;
  await test(
    "Download backup",
    "Download a private copy matching stored personal records, with no server request.",
    async () => {
      await open();
      await dialog.waitFor();
      assert.ok(await input.isHidden());
      const download = page.waitForEvent("download");
      await click("Download backup", dialog);
      const file = await download;
      assert.match(file.suggestedFilename(), /^overlap-\d{4}-\d\d-\d\d\.json$/);
      backupFile = await readFile(await file.path());
      contents = JSON.parse(backupFile.toString("utf8"));
      assert.deepEqual(contents, JSON.parse(saved));
      assert.equal(contents.roles.length, 1);
      assert.equal(contents.roles[0].tracking.stage, "Applied");
      assert.equal(contents.evidence[0].skill, "SQL");
      assert.equal(requests.length, calls);
      return "The downloaded JSON exactly matched the personal role, stage history, note and SQL example. No requests were sent.";
    },
  );
  await test("Done", "Close after export without losing or clearing the original.", async () => {
    await click("Done", dialog);
    await close();
    assert.equal(await raw(), saved);
    return "Original records remained byte-identical after download and dismissal.";
  });
  const reset = async () => {
    await click("Clear my data");
    await click("Confirm reset");
    await trigger.waitFor();
    assert.equal(await raw(), null);
  };
  await reset();
  await test(
    "Backup file",
    "Validate a selected file locally before showing counts, with no automatic save.",
    async () => {
      await open();
      for (const [name, buffer] of [
        ["bad.txt", backupFile],
        ["bad.json", Buffer.from("{")],
        ["unknown.json", Buffer.from(JSON.stringify({ ...contents, version: 77 }))],
        [
          "unsafe.json",
          Buffer.from(
            JSON.stringify({
              ...contents,
              evidence: [{ ...contents.evidence[0], url: "javascript:alert(1)" }],
            }),
          ),
        ],
        ["corrupt.json", Buffer.from([0xff, 0xff])],
      ]) {
        await saveFile(buffer, name);
        await dialog.getByRole("alert").waitFor();
        assert.ok(await button("Confirm restore").isHidden());
        assert.equal(await raw(), null);
      }
      await saveFile(backupFile);
      await button("Confirm restore").waitFor();
      assert.match(await dialog.getByRole("status").innerText(), /1 role · 1 example/);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 760 });
        assert.ok(
          await dialog.evaluate(
            (el) =>
              el.scrollWidth <= el.clientWidth &&
              document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
      assert.equal(await raw(), null);
      assert.equal(requests.length, calls);
      return "Rejected five invalid files. A valid file showed counts from 320 to 1440 px, without network or storage changes.";
    },
  );
  await test("Cancel", "Discard the preview and require a fresh file choice.", async () => {
    await click("Cancel", dialog);
    await close();
    await open();
    assert.equal(await input.inputValue(), "");
    assert.ok(await button("Confirm restore").isHidden());
    assert.equal(await raw(), null);
    return "Reopening showed an empty file input with no restore action.";
  });
  await test(
    "Confirm restore",
    "Restore only into an empty list and refuse a concurrent update.",
    async () => {
      await saveFile(backupFile);
      await click("Confirm restore");
      await dialog.getByText(/Backup restored/).waitFor();
      assert.ok(await input.isHidden());
      assert.ok(await button("Done", dialog).evaluate((el) => el === document.activeElement));
      assert.equal(requests.length, calls);
      assert.deepEqual(JSON.parse(await raw()), contents);
      await page.reload();
      await click("My roles");
      await page.getByText("Check dates 📆", { exact: true }).waitFor();
      assert.equal(await page.getByLabel(/Stage for/).inputValue(), "Applied");
      await click("Evidence");
      await page.getByText("Checked row counts.", { exact: true }).waitFor();
      // URLs may outlive a source. Unknown HTTPS metadata stays inert, even if
      // a restored record claims to come from a familiar employer.
      await reset();
      await open();
      const priorSource = {
        ...contents.roles[0],
        id: "posting:stripe:1",
        source: { url: "https://example.org/retired", location: "Sydney" },
      };
      const offlineStart = requests.length;
      await saveFile(Buffer.from(JSON.stringify({ ...contents, roles: [priorSource] })));
      await click("Confirm restore");
      await dialog.getByText(/Backup restored/).waitFor();
      await click("Done", dialog);
      await click("My roles");
      await page.getByText("Sydney", { exact: true }).waitFor();
      assert.equal(await page.getByRole("link", { name: "Original posting" }).count(), 0);
      await click("Edit", page.locator("main"));
      assert.equal(await page.getByRole("link", { name: /Full posting/ }).count(), 0);
      assert.equal(requests.length, offlineStart);
      await page.keyboard.press("Escape");
      await reset();
      await open();
      await saveFile(backupFile);
      await button("Confirm restore").waitFor();
      const other = await context.newPage();
      const replacement = JSON.stringify({ version: 2, roles: [], evidence: [], profile: ["Git"] });
      try {
        await other.goto(`${url}#plan`);
        await other.evaluate((json) => localStorage.setItem("overlap:v1", json), replacement);
        await click("Confirm restore");
        await dialog
          .getByRole("alert")
          .filter({ hasText: /Another tab/ })
          .waitFor();
        assert.equal(await raw(), replacement);
      } finally {
        await other.close();
      }
      await page.keyboard.press("Escape");
      await close();
      return "Reload retained the restored stage, note and evidence. An unlisted source stayed inert and a newer profile from another tab was preserved.";
    },
  );
}
