import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

export default async function planner({ page, context, url, check, feed }) {
  const dialog = page.getByRole("dialog");
  const button = (name, scope = page) =>
    scope.getByRole("button", { name, exact: typeof name === "string" });
  const click = (name, scope) => button(name, scope).click();
  const inside = (name) => click(name, dialog);
  const field = (id) => dialog.locator(`#${id}`);
  const visible = (locator) => locator.waitFor({ state: "visible" });
  const title = (name) => visible(page.getByRole("heading", { name, exact: true }));
  const noDialog = () => dialog.waitFor({ state: "hidden" });
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("overlap:v1")));
  const focused = (locator) => locator.evaluate((el) => el === document.activeElement);
  const matches = async (locator, regex) => assert.match(await locator.innerText(), regex);
  const checkIn = (area) => (name, expected, verify) => check(area, name, expected, verify);
  const plan = checkIn("Plan");
  const brief = checkIn("Project brief");
  const posting = checkIn("Role editor");
  const sources = checkIn("Skill sources");
  const tracker = checkIn("My roles");
  const evidence = checkIn("Evidence");
  const sample = checkIn("Evidence editor");
  const dates = await page.evaluate(() =>
    [-1, 0, 1].map((offset) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return d.toLocaleDateString("sv-SE");
    }),
  );
  const [yesterday, today, tomorrow] = dates;
  async function openLink(link, destination) {
    const opened = context.waitForEvent("page");
    await link.click();
    const tab = await opened;
    try {
      await tab.waitForLoadState();
      assert.equal(tab.url(), destination);
      assert.equal(await tab.title(), "Destination");
      assert.deepEqual(await tab.evaluate(() => [window.opener === null, document.referrer]), [
        true,
        "",
      ]);
    } finally {
      await tab.close();
    }
    return "Opened the expected HTTPS destination in a separate tab with no opener or referrer. The test intercepted navigation.";
  }

  // Exercise a complete practice project without touching the personal workspace.
  await page.goto(`${url}#plan`);
  const project = button("View project");
  const editMica = button("Edit Mica Labs Data Analyst Intern");
  await plan(
    "View project",
    "Open the top suggestion by keyboard with the correct sample and duration.",
    async () => {
      await title("Why SQL?");
      await matches(page.locator(".reason"), /3 of 4 roles/);
      assert.equal(await page.locator("tbody tr").count(), 4);
      await project.focus();
      await page.keyboard.press("Enter");
      await title("Find the checkout drop-off");
      await matches(dialog, /45 min/);
      await matches(dialog, /SQL query/);
      return "Three of four roles supported the 45-minute SQL exercise. Enter opened its assignment.";
    },
  );
  let csv;
  await brief(
    "Preview the dataset",
    "Reveal all nine synthetic checkout events and toggle closed.",
    async () => {
      const preview = dialog.getByText("Preview the dataset", { exact: true });
      await preview.click();
      const pre = dialog.locator("pre");
      await visible(pre);
      csv = await pre.textContent();
      assert.equal(csv.trim().split("\n").length, 10);
      await preview.click();
      assert.ok(await pre.isHidden());
      return "Preview contained a header and nine rows. A second click hid the table.";
    },
  );
  await brief("Download checkouts.csv", "Save the same dataset shown in the preview.", async () => {
    const download = page.waitForEvent("download");
    await dialog.getByRole("link", { name: "Download checkouts.csv" }).click();
    const file = await download;
    assert.equal(file.suggestedFilename(), "checkouts.csv");
    assert.equal(await readFile(await file.path(), "utf8"), csv);
    return "Downloaded checkouts.csv matched the preview byte for byte.";
  });
  await brief(
    "Check your answer",
    "Explain completion rates computed from distinct sessions.",
    async () => {
      await dialog.getByText("Check your answer", { exact: true }).click();
      const rows = csv
        .trim()
        .split("\n")
        .slice(1)
        .map((line) => line.split(","));
      const counts = (segment) =>
        ["started", "completed"].map(
          (event) =>
            new Set(rows.filter(([, s, e]) => s === segment && e === event).map(([id]) => id)).size,
        );
      assert.deepEqual(counts("guest"), [2, 1]);
      assert.deepEqual(counts("member"), [2, 2]);
      await visible(
        dialog.getByText(/Guests completed 1 of 2 sessions \(50%\) and members 2 of 2 \(100%\)/),
      );
      return "Recalculation from the download confirmed 50% guest and 100% member completion.";
    },
  );
  await brief("Add my work", "Open evidence for the project skill in practice mode.", async () => {
    await inside("Add my work");
    await title("SQL evidence");
    await matches(dialog, /Practice only/);
    assert.ok(await focused(field("did")));
    return "SQL contribution received focus and the form explained the temporary scope.";
  });
  await sample("Cancel", "Discard a draft and return focus to the opening control.", async () => {
    await field("did").fill("Unsaved text");
    await inside("Cancel");
    await noDialog();
    assert.ok(await focused(project));
    assert.equal(await stored(), null);
    return "Unsaved text did not enter storage. Focus returned to View project.";
  });
  await plan(
    "I have an example",
    "Save practice work for the current recommendation without writing student data.",
    async () => {
      await click("I have an example");
      assert.equal(await field("did").inputValue(), "");
      await field("did").fill("Grouped orders by session");
      await field("check").fill("Compared distinct participants");
      await inside("Save example");
      await title("Why Python?");
      await matches(page.locator(".reason"), /2 of 4 roles/);
      assert.equal(await stored(), null);
      return "SQL evidence promoted Python with two matching roles. Storage stayed empty.";
    },
  );
  await plan(
    "Edit a matrix role",
    "Open the right posting and apply an edit to the matrix.",
    async () => {
      await editMica.click();
      assert.equal(await field("company").inputValue(), "Mica Labs");
      await field("text").fill("Write SQL. Python. React.");
      await inside("Save changes");
      await matches(page.locator(".reason"), /3 of 4 roles/);
      assert.equal(await stored(), null);
      return "Editing Mica Labs increased Python coverage to three of four in the example only.";
    },
  );
  const fromMatrix = (skill) => button(new RegExp(`^Mica Labs .*${skill}.*Show source`)).click();
  await plan(
    "Show source in matrix",
    "Show the selected role’s exact excerpt for confirmed and covered skills.",
    async () => {
      for (const skill of ["SQL", "Python", "React"]) {
        await fromMatrix(skill);
        await title(`${skill} in your roles`);
        await matches(dialog, /Mica Labs/);
        assert.equal(await dialog.locator("mark").innerText(), skill);
        await page.keyboard.press("Escape");
      }
      return "SQL, Python and React cells all highlighted the clicked term in the edited role.";
    },
  );
  await sources(
    "View project",
    "Use the selected skill even when it differs from the top suggestion.",
    async () => {
      const projects = [
        ["React", "Build a session explorer", /only G2/],
        ["Python", "Clean a messy event log", /one repeated start/],
        ["Excel", "Compare two checkout segments", /50% \(1\/2\)/],
      ];
      await page.reload();
      await title("Why SQL?");
      for (const [skill, name, answer] of projects) {
        await button(new RegExp(`· ${skill} .*Show source`))
          .first()
          .click();
        await inside("View project");
        await title(name);
        await dialog.getByText("Check your answer", { exact: true }).click();
        await visible(dialog.getByText(answer));
        await inside("Close");
      }
      return "Reload restored the sample. React, Python and Excel excerpts each opened their own task and answer.";
    },
  );
  await sources("Edit posting", "Target the exact role from a highlighted term.", async () => {
    await fromMatrix("Excel");
    await inside("Edit posting");
    assert.equal(await field("title").inputValue(), "Data Analyst Intern");
    await matches(dialog, /fictional example/);
    await inside("Cancel");
    return "The Excel source opened the fictional Mica Labs analyst role.";
  });
  await plan("My search", "Switch to an empty personal workspace.", async () => {
    await click("My search");
    await title("Start with a role");
    assert.equal(await page.locator("tbody tr").count(), 0);
    return "Fictional rows disappeared. No personal roles existed.";
  });

  // Manual role creation, limits, confirmation and history.
  const company = "Cedar Studio";
  const job = "Analyst";
  const card = page.getByRole("article", { name: `${company} · ${job}`, exact: true });
  const stage = card.getByLabel(/Stage for/);
  const main = page.locator("main");
  const role = async () => (await stored()).roles.find((r) => r.company === company);
  const details = () => click("Details & notes", card);
  const headerAdd = () => page.locator("#add").click();
  await plan(
    "Empty workspace Add role",
    "Start a manual role and reject missing required fields.",
    async () => {
      await click("Add role", main);
      await title("Add role");
      await inside("Save role");
      assert.ok(await field("company").evaluate((el) => el.validity.valueMissing));
      assert.equal(await stored(), null);
      return "The empty form stayed open and flagged the required company without writing.";
    },
  );
  await posting("Cancel", "Abandon a posting without creating a role.", async () => {
    await field("company").fill("Discard this company");
    await inside("Cancel");
    await noDialog();
    assert.equal(await stored(), null);
    return "The workspace remained empty.";
  });
  await posting(
    "Header Add role",
    "Start a fresh manual posting from the global action.",
    async () => {
      await headerAdd();
      assert.equal(await field("company").inputValue(), "");
      await field("title").fill(job);
      await field("text").fill("Preparation");
      return "The previous cancelled draft was absent. Title and requirements were editable.";
    },
  );
  async function validate(id, length, invalid, valid) {
    await field(id).fill("a".repeat(length + 1));
    if (id === "text") {
      await visible(dialog.getByText(/Shorten the posting to 12,000/));
    }
    await inside("Save role");
    await matches(dialog.getByRole("alert"), invalid);
    assert.equal(await stored(), null);
    await field(id).fill(valid);
  }
  await posting("Company", "Reject overlong input and accept a corrected company.", async () => {
    await validate("company", 100, /company.*100/i, `  ${company} `);
    return "101 characters were rejected before storage. Surrounding spaces were accepted.";
  });
  await posting(
    "Role title",
    "Reject overlong input and accept a corrected role title.",
    async () => {
      await validate("title", 100, /title.*100/i, job);
      return "101 characters were rejected. A valid role title replaced them.";
    },
  );
  const text = "SQL is optional. No Python required. Keep <em>markup</em> literal.";
  await posting(
    "Posting or requirements",
    "Check the length and detect distinct planner skills in corrected text.",
    async () => {
      await validate("text", 12000, /12,?000/, text);
      assert.equal(await dialog.getByRole("checkbox").count(), 2);
      assert.equal(await dialog.locator("em").count(), 0);
      return "12,001 characters were rejected. SQL and Python appeared after correction, with markup inert.";
    },
  );
  await posting("Closing date", "Select a valid local calendar day.", async () => {
    await field("role-deadline").fill(tomorrow);
    assert.equal(await field("role-deadline").inputValue(), tomorrow);
    return "Tomorrow’s local date remained selected until submission.";
  });
  await posting(
    "Review skill mentions",
    "Keep actual requirements separate from optional or negated mentions.",
    async () => {
      for (const skill of ["SQL", "Python"]) {
        const item = dialog.getByRole("checkbox", { name: new RegExp(`^${skill}`) });
        assert.ok(await item.isChecked());
        await item.uncheck();
        assert.ok(!(await item.isChecked()));
      }
      return "Both optional and negated terms could be excluded.";
    },
  );
  await posting(
    "Save role",
    "Persist a single trimmed posting and its selections across refresh.",
    async () => {
      await button("Save role", dialog).dblclick();
      await noDialog();
      await page.reload();
      await title("No confirmed skills yet");
      const row = await role();
      assert.equal((await stored()).roles.length, 1);
      assert.deepEqual(
        [row.company, row.title, row.text, row.skills, row.tracking.deadline],
        [company, job, text, [], tomorrow],
      );
      assert.equal(row.tracking.history.length, 1);
      return "A double click created one trimmed role. Reload retained the date and zero confirmed skills.";
    },
  );
  await plan(
    "Review roles without confirmed skills",
    "Reach the saved posting even without a recommendation.",
    async () => {
      await click("Review roles");
      await visible(card);
      await matches(card, /Due tomorrow/);
      return "The tracker showed the correct company, title and due-tomorrow label.";
    },
  );
  await tracker(
    "Edit",
    "Reopen the selected posting with existing choices and guard duplicate saves.",
    async () => {
      await headerAdd();
      await field("company").fill("CEDAR   STUDIO");
      await field("title").fill(" analyst ");
      await field("text").fill("duplicate");
      await inside("Save role");
      await matches(dialog.getByRole("alert"), /already exists/);
      await inside("Cancel");
      await click("Edit", card);
      assert.equal(await field("text").inputValue(), text);
      assert.equal(await dialog.getByRole("checkbox", { checked: true }).count(), 0);
      return "A duplicate differing by case and spacing was blocked. The original posting and choices reopened.";
    },
  );
  const confirmedText = "Write SQL queries. Review <em>markup</em> as text.";
  await posting(
    "Save changes",
    "Update an existing posting without replacing the tracking record.",
    async () => {
      const before = await role();
      await field("text").fill(confirmedText);
      await inside("Save changes");
      const after = await role();
      assert.equal(before.id, after.id);
      assert.deepEqual(after.tracking, before.tracking);
      assert.deepEqual(after.skills, ["SQL"]);
      assert.equal((await stored()).roles.length, 1);
      return "The original role ID and tracking data remained. Only SQL was confirmed.";
    },
  );
  await tracker("Confirmed skill", "Verify which sentence supplied the skill.", async () => {
    await click("SQL", card);
    await matches(dialog.locator(".quote"), /Write SQL queries\./);
    assert.doesNotMatch(await dialog.innerText(), /markup/);
    return "The SQL chip opened the right first sentence and omitted unrelated text.";
  });
  await sources(
    "Add example",
    "Target the highlighted skill without an existing record.",
    async () => {
      await inside("Add example");
      await title("SQL evidence");
      await inside("Save example");
      assert.ok(await field("did").evaluate((el) => el.validity.valueMissing));
      assert.deepEqual((await stored()).evidence, []);
      return "An empty SQL form required a contribution and saved nothing.";
    },
  );
  const work = {
    skill: "SQL",
    did: "I grouped distinct sessions.",
    check: "I counted duplicate starts by hand.",
    ai: "I rejected an event-based denominator.",
    url: "https://example.org/portfolio",
  };
  await sample(
    "Personal contribution",
    "Reject whitespace and accept a real description.",
    async () => {
      await field("did").fill("   ");
      await field("check").fill(work.check);
      await inside("Save example");
      await matches(dialog.getByRole("alert"), /contribution/);
      await field("did").fill(work.did);
      return "A blank contribution left the form open for correction.";
    },
  );
  await sample("How I checked it", "Require a meaningful verification note.", async () => {
    await field("check").fill(" ");
    await inside("Save example");
    await matches(dialog.getByRole("alert"), /checked/);
    await field("check").fill(work.check);
    return "Whitespace alone did not pass as verification. A regular note was accepted.";
  });
  await sample(
    "AI assistance",
    "Record optional notes without affecting the chosen skill.",
    async () => {
      await field("ai").fill(work.ai);
      assert.equal(await field("ai").inputValue(), work.ai);
      assert.equal(await field("did").inputValue(), work.did);
      return "A separate AI note left the contribution intact.";
    },
  );
  await sample(
    "Work sample link",
    "Block non-HTTPS and credential-bearing links, then accept HTTPS.",
    async () => {
      for (const invalid of ["http://example.org/portfolio", "https://user@example.org/"]) {
        await field("url").fill(invalid);
        await inside("Save example");
        await matches(dialog.getByRole("alert"), /HTTPS/);
        assert.deepEqual((await stored()).evidence, []);
      }
      await field("url").fill(work.url);
      return "Neither invalid URL was saved. A valid HTTPS link remained for submission.";
    },
  );
  await sample(
    "Save example",
    "Persist the four fields for one skill and refresh the plan.",
    async () => {
      await inside("Save example");
      await page.reload();
      assert.deepEqual((await stored()).evidence, [work]);
      await click("Plan");
      await title("Every tracked skill has an example");
      assert.equal(await button(/SQL.*Example added/).count(), 1);
      return "All evidence fields survived reload. The covered SQL skill no longer needed a project.";
    },
  );
  await plan("Review my evidence", "Navigate to the work supporting the plan.", async () => {
    await click("Review my evidence");
    await title("Your evidence");
    for (const value of [work.did, work.ai, work.check])
      await visible(page.getByText(value, { exact: true }));
    return "The evidence view showed the contribution, verification and AI notes.";
  });
  await evidence(
    "Open work sample",
    "Open the saved portfolio without leaking referrer data.",
    () => openLink(page.getByRole("link", { name: "Open work sample" }), work.url),
  );
  await evidence("Related role", "Match saved evidence to the correct role.", async () => {
    await click(`${company} · ${job}`);
    await title("SQL in your roles");
    await matches(dialog.locator(".quote"), /Cedar Studio/);
    return "The role chip opened the associated SQL excerpt.";
  });
  await sources("Edit example", "Recover the saved item from its source.", async () => {
    await inside("Edit example");
    assert.equal(await field("did").inputValue(), work.did);
    await inside("Cancel");
    return "The quoted source reopened the original SQL evidence.";
  });
  await evidence(
    "Add example",
    "Show all four options with the existing record marked.",
    async () => {
      await click("Add example");
      await title("Choose a skill");
      for (const name of ["SQL · Edit example", "Excel", "React", "Python"])
        await visible(button(name, dialog));
      return "SQL was marked for editing and all three unrecorded skills were selectable.";
    },
  );
  await evidence(
    "Choose a skill",
    "Open the selected skill, including an already saved item, without duplicating evidence.",
    async () => {
      for (const skill of ["Python", "Excel", "React", "SQL"]) {
        if (skill !== "Python") await click("Add example");
        await inside(skill === "SQL" ? "SQL · Edit example" : skill);
        await title(`${skill} evidence`);
        assert.equal(await field("did").inputValue(), skill === "SQL" ? work.did : "");
        await inside("Cancel");
      }
      assert.deepEqual((await stored()).evidence, [work]);
      return "All four forms targeted the correct skill. Cancelling left a single SQL example.";
    },
  );
  await evidence("Edit", "Save a revision without duplicating the record.", async () => {
    await click("Edit", main);
    work.did = "I checked the deduplicated session totals.";
    await field("did").fill(work.did);
    await inside("Save example");
    await page.reload();
    await visible(page.getByText(work.did, { exact: true }));
    assert.deepEqual((await stored()).evidence, [work]);
    return "A single revised SQL example remained after reload.";
  });
  await plan("Example", "Keep fictional and personal changes separate.", async () => {
    const before = await stored();
    await click("Example");
    await title("What have you already done?");
    await click("Plan");
    await title("Why SQL?");
    await click("My search");
    await title("Every tracked skill has an example");
    assert.deepEqual(await stored(), before);
    return "The original sample plan remained separate. Switching back restored the covered role.";
  });
  await plan("Manage roles", "Open the current workspace in the tracker.", async () => {
    await click("Manage roles");
    await visible(card);
    assert.ok(page.url().endsWith("#internships"));
    return "The tracker opened with the personal role.";
  });
  await tracker("Details & notes", "Start with the correct calendar day and history.", async () => {
    await details();
    await title("Application details");
    assert.equal(await dialog.getByLabel("Application deadline").inputValue(), tomorrow);
    assert.equal(await dialog.locator(".track-history time").getAttribute("datetime"), today);
    return "The stored date and original save day were shown in local time.";
  });
  await tracker(
    "Posting and requirements",
    "Show the original requirements as plain text.",
    async () => {
      const summary = dialog.getByText("Posting and requirements", { exact: true });
      await summary.click();
      await visible(dialog.getByText(confirmedText, { exact: true }));
      assert.equal(await dialog.locator("em").count(), 0);
      await summary.click();
      assert.ok(await dialog.getByText(confirmedText, { exact: true }).isHidden());
      return "The disclosure toggled and displayed markup literally.";
    },
  );
  await tracker("Cancel details", "Discard changed fields and restore focus.", async () => {
    await dialog.getByLabel("Application notes").fill("Draft");
    await inside("Cancel");
    assert.equal((await role()).tracking.notes, "");
    assert.ok(await focused(button("Details & notes", card)));
    return "The note remained empty and focus returned to the same role.";
  });
  await tracker(
    "Application deadline",
    "Exclude past deadlines, count today through the local day and preserve the date.",
    async () => {
      await details();
      await dialog.getByLabel("Application deadline").fill(yesterday);
      await inside("Save details");
      await matches(card, /Deadline passed/);
      await click("Plan");
      await title("No roles to plan for yet");
      assert.equal((await role()).tracking.deadline, yesterday);
      return "The previous local day displayed as passed and removed the role from Plan.";
    },
  );
  await plan(
    "Review roles outside planning",
    "Reach excluded roles and return one to consideration.",
    async () => {
      await click("Review roles");
      await details();
      await dialog.getByLabel("Application deadline").fill(today);
      await inside("Save details");
      await matches(card, /Due today/);
      await click("Plan");
      await title("Every tracked skill has an example");
      await click("Manage roles");
      return "Changing yesterday to today immediately restored the role to the plan.";
    },
  );
  await tracker("Eligibility", "Exclude a role manually and flag it for review.", async () => {
    await details();
    await dialog.getByLabel("Eligibility").selectOption("Exclude");
    await inside("Save details");
    await matches(card, /Excluded/);
    await click("Plan");
    await title("No roles to plan for yet");
    await click("Review roles");
    await details();
    await dialog.getByLabel("Eligibility").selectOption("Unsure");
    assert.equal((await role()).tracking.eligibility, "Exclude");
    return "An excluded role left the plan and changing the draft to Unsure required a save.";
  });
  const note = "Check 2 locations before Tuesday.";
  await tracker(
    "Application notes",
    "Allow a long local draft and review it before saving.",
    async () => {
      const notes = dialog.getByLabel("Application notes");
      await notes.fill("A".repeat(4000));
      assert.equal((await notes.inputValue()).length, 4000);
      await notes.fill(note);
      assert.equal((await role()).tracking.notes, "");
      return "4,000 characters fit. The replacement note stayed a draft.";
    },
  );
  await tracker(
    "Save details",
    "Persist eligibility and notes without inventing stage transitions.",
    async () => {
      await inside("Save details");
      await page.reload();
      await visible(card.getByText(note, { exact: true }));
      const tracking = (await role()).tracking;
      assert.deepEqual(
        [tracking.deadline, tracking.notes, tracking.eligibility, tracking.history.length],
        [today, note, "Unsure", 1],
      );
      return "Reload preserved today’s date, the note, Unsure eligibility and the single original stage.";
    },
  );
  await tracker(
    "Close details",
    "Close by icon or Escape without committing a pending edit.",
    async () => {
      for (const method of ["Close", "Escape"]) {
        await details();
        await dialog.getByLabel("Application notes").fill("Discard me");
        if (method === "Escape") await page.keyboard.press("Escape");
        else await inside(method);
        await noDialog();
        assert.equal((await role()).tracking.notes, note);
      }
      return "Both dismissals left the saved note untouched.";
    },
  );

  // Verify imported links using the real save flow and the runner’s disposable feed.
  const imported = feed.jobs[0];
  await click("Discover");
  const opening = page.locator("article.opening").filter({ hasText: imported.title });
  await click("Save", opening);
  await inside("Save role");
  await click("My roles");
  const importedCard = page.getByRole("article", {
    name: `${imported.company} · ${imported.title}`,
    exact: true,
  });
  await tracker("Original posting", "Follow the saved listing URL.", () =>
    openLink(importedCard.getByRole("link", { name: "Original posting" }), imported.url),
  );
  await posting("Full posting", "Reach the same source in the saved role editor.", async () => {
    await click("Edit", importedCard);
    const result = await openLink(dialog.getByRole("link", { name: /Full posting/ }), imported.url);
    await inside("Cancel");
    return result;
  });
  await tracker(
    "Sort my roles",
    "Order by closing date, then restore most recent save.",
    async () => {
      const sort = page.getByLabel("Sort my roles");
      const names = () => page.locator(".track-identity b").allInnerTexts();
      assert.deepEqual(await names(), [imported.company, company]);
      await sort.selectOption("deadline");
      assert.deepEqual(await names(), [company, imported.company]);
      await sort.selectOption("recent");
      assert.deepEqual(await names(), [imported.company, company]);
      return "Today’s role came first by deadline. Last saved put the imported role back first.";
    },
  );
  await tracker(
    "Search my roles",
    "Find records using mixed-case tokens in company, skills, notes and location.",
    async () => {
      const search = page.getByLabel("Search my roles");
      await search.fill("TUesday SQL cedar");
      assert.equal(await page.locator(".tracked-role").count(), 1);
      await visible(card);
      await search.fill(imported.location);
      await visible(importedCard);
      assert.ok(await card.isHidden());
      await search.fill("missing-word-123");
      await title("No matching roles");
      return "Mixed terms matched a personal role, location found the import, and an absent word showed zero results.";
    },
  );
  await tracker(
    "Show all roles",
    "Recover from an empty search without deleting records.",
    async () => {
      await click("Show all roles");
      assert.equal(await page.getByLabel("Search my roles").inputValue(), "");
      assert.equal(await page.locator(".tracked-role").count(), 2);
      assert.equal((await stored()).roles.length, 2);
      return "The query cleared and both saved records returned.";
    },
  );
  await plan(
    "Review all roles",
    "Reach all applications when only a subset qualifies.",
    async () => {
      await click("Plan");
      await matches(page.locator(".reason"), /1 of 1 role/);
      await click("Review all 2 roles");
      await matches(card, /Needs review/);
      assert.equal(await page.locator(".tracked-role").count(), 2);
      return "A single planning role led to both records, including the Unsure role.";
    },
  );

  await tracker(
    "Needs review",
    "Isolate Unsure roles and keep focus when the last flagged case is resolved.",
    async () => {
      await click(/^Needs review 1$/);
      assert.equal(await page.locator(".tracked-role").count(), 1);
      await visible(card);
      await details();
      await dialog.getByLabel("Eligibility").selectOption("Consider");
      await inside("Save details");
      await title("No roles to review");
      assert.equal((await role()).tracking.eligibility, "Consider");
      assert.ok(await focused(button(/^Needs review 0$/)));
      await click(/^Needs review 0$/);
      assert.equal(await page.locator(".tracked-role").count(), 2);
      return "Resolving the only flagged role focused the empty queue control. A second click restored both roles.";
    },
  );

  const stages = ["Saved", "Applied", "Interview", "Offer", "Closed"];
  const tab = (name) => page.locator(`.track-filters [data-stage="${name}"]`);
  await tracker(
    "Stage",
    "Move a role between stages and retain keyboard focus when a filter removes it.",
    async () => {
      await tab("Saved").click();
      await stage.focus();
      await stage.selectOption("Applied");
      await card.waitFor({ state: "hidden" });
      assert.equal((await role()).tracking.stage, "Applied");
      assert.ok(await focused(tab("Saved")));
      await tab("All roles").click();
      for (const next of stages.slice(2)) {
        await stage.selectOption(next);
        assert.equal((await role()).tracking.stage, next);
      }
      await page.reload();
      assert.equal(await stage.inputValue(), "Closed");
      await details();
      assert.deepEqual(await dialog.locator(".track-history strong").allInnerTexts(), stages);
      assert.deepEqual(
        (await role()).tracking.history.map((item) => item.stage),
        stages,
      );
      await inside("Close");
      return "Focus stayed in the interface. Reload retained Closed and all five stages in chronological order.";
    },
  );
  await tracker(
    "Filter by stage",
    "Show only the active stage, handle an empty stage and restore every record.",
    async () => {
      for (const name of stages) {
        await tab(name).click();
        const shown = await page
          .locator(".track-stage select")
          .evaluateAll((elements) => elements.map((el) => el.value));
        const expected = ["Closed", "Saved"].filter((stage) => stage === name);
        assert.deepEqual(shown, expected);
        assert.equal(await tab(name).locator("strong").innerText(), String(expected.length));
        if (!shown.length) await title(`No roles in ${name}`);
      }
      await tab("All roles").click();
      assert.equal(await page.locator(".tracked-role").count(), 2);
      await stage.selectOption("Saved");
      return "Counts and visible cards matched Saved, Applied, Interview, Offer and Closed. All roles restored both rows.";
    },
  );

  // Keep cancels removal only. It must never submit pending changes.
  async function deletion(edit, id, draft) {
    const before = await stored();
    await edit("Remove", "Require confirmation and move focus to the safe choice.", async () => {
      await field(id).fill(draft);
      await inside("Remove");
      await visible(button("Confirm removal", dialog));
      assert.ok(await focused(button("Keep", dialog)));
      assert.deepEqual(await stored(), before);
      return "Focus moved to Keep and the pending edit remained uncommitted.";
    });
    await edit(
      "Keep",
      "Cancel deletion without submitting, closing, or losing pending text.",
      async () => {
        await inside("Keep");
        assert.deepEqual(await stored(), before);
        assert.equal(await field(id).inputValue(), draft);
        assert.ok(await focused(button("Remove", dialog)));
        return "The draft stayed open, the saved value remained unchanged and focus returned to Remove.";
      },
    );
  }
  await click("Evidence");
  await click("Edit", main);
  await deletion(sample, "did", "Uncommitted evidence");
  await sample(
    "Confirm removal",
    "Remove only the selected evidence and reconsider that skill.",
    async () => {
      await inside("Remove");
      await inside("Confirm removal");
      await page.reload();
      await title("What have you already done?");
      assert.deepEqual((await stored()).evidence, []);
      assert.equal((await stored()).roles.length, 2);
      await click("Plan");
      await title("Why SQL?");
      return "Reload showed no evidence. Both roles remained and SQL returned to the project plan.";
    },
  );
  await plan(
    "Show all sources",
    "Show the complete source list once support exceeds three roles.",
    async () => {
      for (const org of ["Orchard", "Campus", "Testbed"]) {
        await headerAdd();
        await field("company").fill(org);
        await field("title").fill("Engineering student");
        await field("text").fill(`Run SQL reports for ${org}.`);
        await inside("Save role");
      }
      assert.equal(await page.locator(".reason .quote").count(), 3);
      await click("Show all 4 sources");
      assert.equal(await dialog.locator("mark").count(), 4);
      assert.deepEqual(await dialog.locator(".quote b").allInnerTexts(), [
        company,
        "Orchard",
        "Campus",
        "Testbed",
      ]);
      await inside("Add example");
      await field("did").fill(work.did);
      await field("check").fill(work.check);
      await inside("Save example");
      await title("Why React?");
      return "The compact panel showed three of four SQL sources. All four were available, and new evidence promoted React.";
    },
  );
  await posting(
    "Back during confirmation",
    "Dismiss a pending deletion when browser history changes the workspace.",
    async () => {
      await click("Manage roles");
      const before = await stored();
      await click("Edit", card);
      await inside("Remove");
      await page.goBack();
      await noDialog();
      assert.deepEqual(await stored(), before);
      await click("My roles");
      return "Back dismissed the confirmation without changing any saved data.";
    },
  );
  await click("Edit", card);
  await deletion(posting, "company", "Uncommitted name");
  await posting(
    "Confirm removal",
    "Permanently remove only one selected role and preserve work examples.",
    async () => {
      await inside("Remove");
      await inside("Confirm removal");
      await page.reload();
      await visible(importedCard);
      assert.ok(await card.isHidden());
      assert.equal((await stored()).roles.length, 4);
      assert.equal((await stored()).evidence[0].did, work.did);
      return "Four other roles and the work sample survived reload. The removed role was absent.";
    },
  );
  await posting(
    "Close",
    "Drop a pending edit and do not change the posting on refresh.",
    async () => {
      const before = await stored();
      await click("Edit", importedCard);
      await field("title").fill("Do not save");
      await inside("Close");
      await click("Edit", importedCard);
      assert.equal(await field("title").inputValue(), imported.title);
      await field("title").fill("Another draft");
      await page.reload();
      await visible(importedCard);
      assert.deepEqual(await stored(), before);
      return "Both closing and reloading the unfinished form preserved its last saved version.";
    },
  );

  const clear = checkIn("Clear personal data");
  await clear(
    "Clear my data",
    "Show the scope and consequences of a reset without deleting anything yet.",
    async () => {
      const before = await stored();
      await click("Clear my data");
      await matches(dialog, /cannot be undone/);
      assert.deepEqual(await stored(), before);
      return "The confirmation warned that deletion is irreversible. Records stayed intact.";
    },
  );
  await clear("Cancel", "Keep all personal data and recover focus.", async () => {
    const before = await stored();
    await inside("Cancel");
    await noDialog();
    assert.ok(await focused(button("Clear my data")));
    assert.deepEqual(await stored(), before);
    return "The original records remained and focus returned to Clear my data.";
  });
  await clear(
    "Confirm reset",
    "Remove only this app’s saved work from the isolated browser profile.",
    async () => {
      await page.evaluate(() => localStorage.setItem("unrelated-key", "untouched"));
      await click("Clear my data");
      await inside("Confirm reset");
      await title("Start with a role");
      await page.reload();
      assert.equal(await stored(), null);
      assert.equal(await page.evaluate(() => localStorage.getItem("unrelated-key")), "untouched");
      await click("My search");
      await title("Start with a role");
      return "No personal roles or evidence returned. A separate storage key was untouched.";
    },
  );
}
