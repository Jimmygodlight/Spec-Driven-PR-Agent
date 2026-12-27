import assert from "node:assert/strict";

function button(root, name) {
  return root.getByRole("button", { name, exact: true });
}

// All external responses are intercepted by the runner. Check the browser's actual
// destination and window isolation without contacting an employer.
async function openLink(page, link, job) {
  assert.equal(await link.getAttribute("href"), job.url);
  const opened = page.waitForEvent("popup");
  await link.click();
  const popup = await opened;
  try {
    await popup.waitForLoadState("domcontentloaded");
    assert.equal(popup.url(), job.url);
    assert.equal(await popup.title(), "Destination");
    assert.equal(await popup.evaluate(() => window.opener === null && !document.referrer), true);
  } finally {
    await popup.close();
  }
  return `${job.company} link opened in an isolated tab with no referrer`;
}

export default async function discover({ page, url, feed, check, requests }) {
  const { jobs } = feed;
  const au = jobs.filter((job) => job.location.endsWith("Australia"));
  const us = jobs.filter((job) => job.location.endsWith("United States"));
  const remote = jobs.filter((job) => job.location.startsWith("Remote"));
  const recent = jobs.slice(0, 27);
  const label = (name) => page.getByLabel(name, { exact: true });
  const click = (name) => button(page, name).click();
  const keyword = label("Search roles");
  const city = label("City or location");
  const country = label("Country");
  const skill = label("Skill");
  const sort = label("Sort results");
  const picker = label("Go to page");
  const rows = page.locator(".opening");
  const modal = page.locator(".explore-panel");
  const roleTab = (name) => page.locator(".role-types").getByRole("button", { name });
  const counts = page.locator(".results-bar h2");
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("overlap:v1")));
  const selected = async (list, at = 1) => {
    await counts.waitFor();
    assert.equal(Number.parseInt(await counts.textContent(), 10), list.length);
    const ids = await rows.locator("h2 a").evaluateAll((links) => links.map((link) => link.href));
    assert.deepEqual(
      ids,
      list.slice(12 * (at - 1), 12 * at).map((job) => job.url),
    );
    if (list.length > 12) assert.equal(await picker.inputValue(), String(at));
    else assert.equal(await picker.count(), 0);
    return `${list.length} results, exact page ${at} posting URLs verified`;
  };
  const matches = (name) =>
    jobs.filter((job) => job.excerpt.split(/, | and |with |\./).includes(name));
  await page.goto(`${url}#discover`);
  await selected(jobs);
  const viewport = page.viewportSize();
  const form = page.locator("dialog").filter({ has: page.locator("#role-deadline") });
  await searchAndPaging();
  await emptyResults();
  await directoryTools();
  await skillProfile();
  await listingAndSave();
  await reviewAndTrack();

  async function searchAndPaging() {
    await check(
      "Search",
      "Role or keyword",
      "Combine keywords and ignore case and surrounding spaces",
      async () => {
        await keyword.fill("  DaTa  figMA  ");
        await selected(
          jobs.filter((job) => job.company === "Figma" && job.title.startsWith("Data ")),
        );
        await keyword.fill("x".repeat(12000));
        await selected([]);
        assert.equal(await button(page, "Quick review").isDisabled(), true);
        await keyword.clear();
        await selected(jobs);
        return "Combined terms narrowed to Figma data roles. Long unmatched input cleared safely";
      },
    );
    await check("Search", "City", "Include matching metro suburbs", async () => {
      await city.fill("sYDney");
      const result = await selected(au.filter((job) => job.location.startsWith("Alexandria")));
      assert.match(await rows.first().innerText(), /Greater Sydney/);
      await city.clear();
      return result;
    });
    await check("Search", "Country", "Return the exact country or combined market", async () => {
      for (const [value, list] of [
        ["Australia", au],
        ["United States", us],
        ["Singapore", jobs.slice(113)],
        ["focus", au.concat(us)],
        ["", jobs],
      ]) {
        await country.selectOption(value);
        await selected(list);
      }
      return "Australia, U.S., Singapore, combined markets and Worldwide matched";
    });
    await check(
      "Search",
      "Skill",
      "Match each available skill independently, including Java vs JavaScript",
      async () => {
        const options = await skill
          .locator("option")
          .evaluateAll((els) => els.map((el) => el.value).filter(Boolean));
        assert.equal(options.length, 19);
        for (const name of options) {
          await skill.selectOption(name);
          const expected = matches(name);
          assert.ok(expected.length, name);
          await selected(expected);
        }
        await skill.selectOption("");
        await selected(jobs);
        return "All 19 counts, visible rows and All skills verified";
      },
    );
    for (const [name, list] of [
      ["U.S.", us],
      ["Australia", au],
      ["Past 7 days", recent],
      ["Remote", remote],
    ]) {
      await check("Search", name, "Restrict results and toggle off", async () => {
        const btn = button(page, [us, au].includes(list) ? `${name} ${list.length}` : name);
        await btn.click();
        await selected(list);
        await btn.click();
        await selected(jobs);
        return `${list.length} matching roles, then all ${jobs.length}`;
      });
    }
    await country.selectOption("Australia");
    const initialRequests = requests.length;
    await check(
      "Search",
      "Jump to results",
      "Make the latest filtered results reachable from the mobile header and keyboard",
      async () => {
        await page.setViewportSize({ width: 320, height: 680 });
        await click(`View ${au.length} roles`);
        assert(await counts.evaluate((el) => el === document.activeElement));
        await keyword.fill("software internships");
        await keyword.press("Enter");
        assert(await counts.evaluate((el) => el === document.activeElement));
        await selected(au.filter((job) => job.title.startsWith("Software") && !job.careerType));
        await keyword.clear();
        await page.setViewportSize(viewport);
        return "Mobile jump and keyboard search both focused the correct count";
      },
    );
    await check(
      "Search",
      "Typed role type",
      "Use the internship tab for a typed phrase and keep the keyword when switching tabs",
      async () => {
        const software = au.filter((job) => job.title.startsWith("Software"));
        await keyword.fill("software internships");
        await selected(software.filter((job) => !job.careerType));
        assert.equal(await roleTab("Internships").getAttribute("aria-pressed"), "true");
        assert.equal(await keyword.inputValue(), "software internships");
        assert.equal(await sort.inputValue(), "title");
        await sort.selectOption("latest");
        assert.equal(await sort.inputValue(), "latest");
        await sort.selectOption("title");
        await roleTab("Graduate").click();
        assert.equal(await keyword.inputValue(), "software");
        await selected(software.filter((job) => job.careerType === "graduate"));
        await roleTab("All roles").click();
        await selected(software);
        await keyword.clear();
        return "Switched from Australian software internships to graduates to all software roles";
      },
    );
    await check(
      "Search",
      "Tech roles",
      "Limit counts, pages and Quick review to technology roles",
      async () => {
        const tech = au.filter((job) => !job.title.startsWith("Financial Analyst"));
        await click("Tech roles");
        await selected(tech);
        assert.equal(await roleTab("All roles").locator("span").textContent(), String(tech.length));
        await click("Page 2");
        await selected(tech, 2);
        await click("Quick review");
        assert.equal(await modal.locator(".review-card a").getAttribute("href"), tech[12].url);
        await page.keyboard.press("Escape");
        await modal.waitFor({ state: "detached" });
        return `Reviewed matching posting 13 of ${tech.length} on the second page`;
      },
    );
    await check(
      "No results",
      "Include other fields",
      "Remove only the tech restriction and recover the advertised matches locally",
      async () => {
        const finance = au.filter((job) => job.title.startsWith("Financial Analyst"));
        await keyword.fill("financial");
        await selected([]);
        await click(`Include other fields · ${finance.length} roles`);
        await selected(finance);
        assert.equal(await keyword.inputValue(), "financial");
        assert.equal(await country.inputValue(), "Australia");
        assert.equal(await button(page, "Tech roles").getAttribute("aria-pressed"), "false");
        await keyword.clear();
        await selected(au);
        assert.equal(await state(), null);
        assert.equal(requests.length, initialRequests);
        return `Restored ${finance.length} Australian finance roles without a request or saved data`;
      },
    );
    for (const [tab, kind] of [
      ["Internships", undefined],
      ["Graduate", "graduate"],
      ["Entry level", "entry"],
      ["1+ year", "oneYear"],
      ["All roles", ""],
    ]) {
      await check("Role type", tab, "Update role count and cards within Australia", async () => {
        const list = kind === "" ? au : au.filter((job) => job.careerType === kind);
        const control = roleTab(tab);
        assert.equal(await control.locator("span").textContent(), String(list.length));
        await control.click();
        return selected(list);
      });
    }
    await check(
      "Results",
      "Numbered page",
      "Show the chosen page within the active market",
      async () => {
        await click("Page 5");
        await selected(au, 5);
        assert.equal(await button(page, "Page 5").getAttribute("aria-current"), "page");
        await click("Page 9");
        assert.equal(await button(page, "Next page").isDisabled(), true);
        return selected(au, 9);
      },
    );
    await check("Results", "Previous page", "Return to the prior block of results", async () => {
      await click("Previous page");
      return selected(au, 8);
    });
    await check(
      "Results",
      "Go to page",
      "Jump to any page, including one hidden by an ellipsis",
      async () => {
        await picker.selectOption("1");
        assert.equal(await button(page, "Previous page").isDisabled(), true);
        return selected(au);
      },
    );
    await check(
      "Results",
      "Next page",
      "Visit every Australian posting once across all pages",
      async () => {
        for (let i = 2; i <= Math.ceil(au.length / 12); i++) {
          await click("Next page");
          await selected(au, i);
        }
        return `Checked all ${au.length} posting URLs in order`;
      },
    );
    await check(
      "Results",
      "Sort results",
      "Put nearest deadlines first, then restore publication order",
      async () => {
        const dated = au
          .slice()
          .sort((a, b) => (a.deadline ?? "z").localeCompare(b.deadline ?? "z"));
        await sort.selectOption("closing");
        await selected(dated);
        await picker.selectOption("9");
        await selected(dated, 9);
        await sort.selectOption("latest");
        await selected(au);
        return "Both sorts reset to page one, missing deadlines ordered last";
      },
    );
    await check(
      "Search history",
      "Back and forward",
      "Keep search position within this tab only",
      async () => {
        await keyword.fill("team");
        await click("Page 3");
        await selected(au, 3);
        await click("Plan");
        await page.goBack();
        await selected(au, 3);
        assert.equal(await keyword.inputValue(), "team");
        assert.equal(await country.inputValue(), "Australia");
        assert.equal(page.url(), `${url}#discover`);
        assert.equal(await state(), null);
        await page.goForward();
        await page
          .locator('button.navbtn[aria-current="page"]')
          .filter({ hasText: "Plan" })
          .waitFor();
        await page.goBack();
        await selected(au, 3);
        await page.reload();
        await selected(jobs);
        assert.equal(await keyword.inputValue(), "");
        return "Back restored page 3 and both filters. Forward returned to Plan. Reload cleared the private search";
      },
    );
    await check("Search", "Clear filters", "Clear all criteria at once", async () => {
      await skill.selectOption("SQL");
      await city.fill("Perth");
      await keyword.fill("team");
      await click("Clear filters");
      for (const element of [skill, keyword, country, city])
        assert.equal(await element.inputValue(), "");
      return selected(jobs);
    });
  }

  async function emptyResults() {
    // One incompatible condition per scenario. Removing it must preserve every
    // other condition, including when several alternatives are possible.
    for (const [name, setup, list] of [
      [
        "All role types",
        async () => {
          await keyword.fill("Team 101");
          await roleTab("Graduate").click();
        },
        [jobs[100]],
      ],
      [
        "Remove SQL",
        async () => {
          await keyword.fill("React Developer");
          await skill.selectOption("SQL");
        },
        matches("React"),
      ],
      [
        "Any city",
        async () => {
          await country.selectOption("Australia");
          await city.fill("Seattle");
        },
        au,
      ],
      [
        "All countries",
        async () => {
          await city.fill("Seattle");
          await country.selectOption("Australia");
        },
        us.filter((j) => j.location.startsWith("Seattle")),
      ],
      [
        "All posting dates",
        async () => {
          await keyword.fill("Team 101");
          await click("Past 7 days");
        },
        [jobs[100]],
      ],
      [
        "Include on-site",
        async () => {
          await country.selectOption("Australia");
          await click("Remote");
        },
        au,
      ],
      [
        "Clear keyword",
        async () => {
          await click("Remote");
          await keyword.fill("noresult");
        },
        remote,
      ],
      ["Show all", async () => keyword.fill("noresult"), jobs],
    ]) {
      await check("No results", name, "Restore exactly the suggested roles", async () => {
        await setup();
        await selected([]);
        const choice = page.locator(".alternatives button").filter({ hasText: name });
        assert.match(await choice.innerText(), new RegExp(`\\b${list.length} roles?\\b`));
        await choice.click();
        const result = await selected(list);
        if (name !== "Show all") await click("Clear filters");
        return result;
      });
    }
  }

  async function directoryTools() {
    const directory = modal.locator(".directory-list");
    const search = label("Search directory");
    const member = (name) => directory.locator("button").filter({ hasText: name });
    const software = au.filter((j) => j.title.startsWith("Software"));
    const stripe = au.filter((j) => j.company === "Stripe");
    const python = au.filter((j) => j.excerpt.includes("Python"));
    await country.selectOption("Australia");
    const categories = [
      ["Fields", "Software engineering", software],
      ["Companies", "Stripe", stripe],
      ["In-demand skills", "Python", python],
    ];
    for (const [tab, name, expected] of categories) {
      await check("Explore", tab, `Display accurate ${name} count for Australia`, async () => {
        await click(tab);
        const row = member(name);
        assert.equal(await row.locator("strong").textContent(), String(expected.length));
        assert.deepEqual(await row.locator("meter").evaluate((meter) => [meter.value, meter.max]), [
          expected.length,
          au.length,
        ]);
        await page.keyboard.press("Escape");
        await modal.waitFor({ state: "detached" });
        return `${name}: ${expected.length} of ${au.length} on both bar and label`;
      });
    }
    await check(
      "Explore",
      "Mobile Explore",
      "Show field breakdown at narrow width and permit tab switching",
      async () => {
        await page.setViewportSize({ width: 375, height: 760 });
        await click("Explore");
        assert.equal(
          await member("Software engineering").locator("strong").textContent(),
          String(software.length),
        );
        return "Collapsed toolbar opened the same field counts";
      },
    );
    await check(
      "Explore",
      "Search directory",
      "Restrict the directory without changing role results",
      async () => {
        await search.fill("zzzzzz");
        assert.equal(await directory.locator("button").count(), 0);
        assert.match(await directory.innerText(), /No matches/);
        await search.fill("sOfTwA");
        assert.equal(await directory.locator("button").count(), 1);
        assert.equal(await member("Software engineering").count(), 1);
        return "Unmatched search explained, mixed-case search narrowed to one field";
      },
    );
    for (const [tab, name, expected] of [categories[1], categories[2], categories[0]]) {
      await check("Explore tabs", tab, "Change category and clear directory search", async () => {
        await button(modal, tab).click();
        assert.equal(await search.inputValue(), "");
        assert.equal(await member(name).locator("strong").textContent(), String(expected.length));
        return `${name} visible with correct count`;
      });
    }
    await check("Explore", "Close directory", "Dismiss without applying a filter", async () => {
      await button(modal, "Close").click();
      await modal.waitFor({ state: "detached" });
      await page.setViewportSize(viewport);
      return selected(au);
    });
    for (const [tab, name, expected] of categories) {
      await check(
        "Explore",
        `${tab} row`,
        "Filter jobs by the selected directory entry",
        async () => {
          await click(tab);
          await member(name).click();
          await modal.waitFor({ state: "detached" });
          return selected(expected);
        },
      );
      if (tab === "In-demand skills") {
        assert.equal(await skill.inputValue(), name);
        await skill.selectOption("");
      } else {
        await check(
          "Search",
          `Remove ${tab.toLowerCase()} filter`,
          "Remove one filter and retain Australia",
          async () => {
            await click(`Remove ${name}`);
            assert.equal(await country.inputValue(), "Australia");
            return selected(au);
          },
        );
      }
    }
    await click("Clear filters");
  }

  async function skillProfile() {
    const choices = modal.locator(".skill-choices button");
    const picked = () => modal.locator(".skill-choices [aria-pressed=true]").allTextContents();
    const profile = page.locator(".profile-button");
    const ranking = jobs.filter((j) => j.excerpt.includes("Python") && j.excerpt.includes("SQL"));
    const single = jobs.filter((j) => j.excerpt.includes("Python") !== j.excerpt.includes("SQL"));
    const allMatches = ranking.concat(single);
    const sorted = allMatches.concat(jobs.filter((j) => !allMatches.includes(j)));
    await check(
      "My skills",
      "Match my skills",
      "Show supported skills and prevent a blank profile save",
      async () => {
        await profile.click();
        assert.equal(await choices.count(), 19);
        assert.equal(await button(modal, "Show matches first").isDisabled(), true);
        return "19 skills available, save disabled with no choices";
      },
    );
    const input = page.locator("#resume");
    await check(
      "My skills",
      "Résumé text",
      "Accept pasted text without storing personal information",
      async () => {
        await input.fill("PrivateSampleWords SQL, Python, Git; Python.");
        assert.ok((await input.inputValue()).startsWith("PrivateSampleWords"));
        assert.equal(await state(), null);
        return "Text remained in the field only";
      },
    );
    await check(
      "My skills",
      "Find skills",
      "Detect supported terms once, clear raw text and allow review",
      async () => {
        await button(modal, "Find skills").click();
        assert.deepEqual(await picked(), ["SQL", "Python", "Git"]);
        assert.equal(await input.inputValue(), "");
        return "Repeated Python counted once. Input emptied after detection";
      },
    );
    await check(
      "My skills",
      "Select skills",
      "Toggle individual skills and remove unwanted detections",
      async () => {
        await button(modal, "Git").click();
        await button(modal, "Java").dblclick();
        assert.deepEqual(await picked(), ["SQL", "Python"]);
        return "Deselected Git. A quick double toggle left Java off";
      },
    );
    await check(
      "My skills",
      "Show matches first",
      "Save approved names only and rank by match count",
      async () => {
        await button(modal, "Show matches first").click();
        assert.deepEqual((await state()).profile, ["SQL", "Python"]);
        assert.equal(
          await page.evaluate(() => JSON.stringify(localStorage).includes("PrivateSampleWords")),
          false,
        );
        assert.equal(await sort.inputValue(), "match");
        assert.equal(await rows.first().locator(".skill-hit").count(), 2);
        return selected(sorted);
      },
    );
    await check(
      "Search",
      "My matches",
      "Keep only roles with at least one selected skill",
      async () => {
        await click("My matches");
        await selected(allMatches);
        await click("My matches");
        await selected(sorted);
        return `${allMatches.length} matched, then all rows restored in match order`;
      },
    );
    await check(
      "Results",
      "Best match",
      "Restore profile order after sorting and clearing filters",
      async () => {
        await sort.selectOption("latest");
        await selected(jobs);
        await sort.selectOption("match");
        await selected(sorted);
        await country.selectOption("Australia");
        await click("Clear filters");
        assert.equal(await sort.inputValue(), "match");
        return selected(sorted);
      },
    );
    await check(
      "My skills",
      "My skills count",
      "Reopen the saved selection after refresh",
      async () => {
        await page.reload();
        await selected(sorted);
        await profile.click();
        assert.deepEqual(await picked(), ["SQL", "Python"]);
        return "Both skills restored and used for ranking";
      },
    );
    await check(
      "My skills",
      "Clear selection",
      "Clear only the draft before confirmation",
      async () => {
        await button(modal, "Clear selection").click();
        assert.deepEqual(await picked(), []);
        assert.deepEqual((await state()).profile, ["SQL", "Python"]);
        return "Stored skills untouched";
      },
    );
    await check("My skills", "Cancel", "Revert unsaved selections", async () => {
      await button(modal, "Cancel").click();
      await profile.click();
      assert.deepEqual(await picked(), ["SQL", "Python"]);
      return "Both selections returned on reopen";
    });
    await check("My skills", "Close", "Discard unsaved résumé and return focus", async () => {
      await input.fill("Discarded example");
      await button(modal, "Close").click();
      assert.ok(await profile.evaluate((el) => el === document.activeElement));
      await profile.click();
      assert.equal(await input.inputValue(), "");
      return "Restored focus. Reopened a blank résumé field";
    });
    await check(
      "My skills",
      "Remove my skills",
      "Forget the profile and reset ordering",
      async () => {
        await button(modal, "Clear selection").click();
        await button(modal, "Remove my skills").click();
        assert.deepEqual((await state()).profile, []);
        assert.equal(await sort.inputValue(), "latest");
        assert.equal(await button(page, "My matches").count(), 0);
        return selected(jobs);
      },
    );
  }

  async function listingAndSave() {
    const first = rows.first();
    const nextRole = rows.nth(1);
    await check(
      "Listings",
      "Posting excerpt",
      "Expand the exact excerpt and collapse it again",
      async () => {
        const excerpt = first.locator("details p");
        const disclosure = first.locator("summary");
        await disclosure.click();
        assert.ok(await excerpt.isVisible());
        assert.equal(await excerpt.textContent(), jobs[0].excerpt);
        await disclosure.press("Enter");
        assert.ok(await excerpt.isHidden());
        return "Matched fixture text and collapsed via keyboard";
      },
    );
    await check("Listings", "Title link", "Follow the exact posting in a new tab", () =>
      openLink(page, first.locator("h2 a"), jobs[0]),
    );
    await check("Listings", "View posting", "Follow the exact posting in a new tab", () =>
      openLink(page, nextRole.locator(".listing-actions a"), jobs[1]),
    );
    await check("Listings", "Save", "Prefill draft without a write", async () => {
      await button(first, "Save").click();
      const job = jobs[0];
      assert.equal(await page.locator("#company").inputValue(), job.company);
      assert.equal(await page.locator("#title").inputValue(), job.title);
      assert.equal(await page.locator("#text").inputValue(), job.excerpt);
      const deadline = await page.evaluate(
        (s) => new Date(s).toLocaleDateString("sv-SE"),
        job.deadline,
      );
      assert.equal(await page.locator("#role-deadline").inputValue(), deadline);
      assert.deepEqual((await state()).roles, []);
      return "Correct employer, title, excerpt and local closing date with no saved role";
    });
    await check(
      "Discover save draft",
      "Full posting",
      "Keep access to the exact imported source",
      () => openLink(page, form.getByRole("link", { name: /Full posting/ }), jobs[0]),
    );
    await check(
      "Discover save draft",
      "Cancel",
      "Discard edits without saving a draft",
      async () => {
        await page.locator("#company").fill("Unconfirmed edit");
        await button(form, "Cancel").click();
        assert.deepEqual((await state()).roles, []);
        await button(first, "Save").click();
        assert.equal(await page.locator("#company").inputValue(), jobs[0].company);
        return "Fresh employer name on reopen. No write";
      },
    );
    await check(
      "Discover save draft",
      "Review skill mentions",
      "Allow a suggested planner skill to be removed",
      async () => {
        const react = form.getByRole("checkbox", { name: /React/ });
        assert.ok(await react.isChecked());
        await react.uncheck();
        assert.ok(!(await react.isChecked()));
        return "React deselected and checked against storage in the following save";
      },
    );
    await check(
      "Discover save draft",
      "Save role",
      "Persist one role with reviewed skills and the correct source",
      async () => {
        await button(form, "Save role").click();
        await button(first, "Saved").waitFor();
        const { roles } = await state();
        assert.equal(roles.length, 1);
        assert.deepEqual(roles[0].skills, []);
        assert.equal(roles[0].source.url, jobs[0].url);
        return "One imported role with intact link and no rejected skill";
      },
    );
  }

  async function reviewAndTrack() {
    const card = modal.locator(".review-card");
    async function reviewing(i) {
      assert.equal(await card.locator("h3").textContent(), jobs[i].title);
      assert.equal(await card.locator("a").getAttribute("href"), jobs[i].url);
    }
    await check(
      "Quick review",
      "Quick review",
      "Use the current results page as the starting offset",
      async () => {
        await click("Page 3");
        await click("Quick review");
        await reviewing(24);
        assert.equal(await modal.locator("progress").getAttribute("value"), "25");
        return "Started at result 25 on page three";
      },
    );
    await check("Quick review", "View posting", "Open the current card destination", () =>
      openLink(page, card.locator("a"), jobs[24]),
    );
    await check("Quick review", "Skip", "Move one forward without saving", async () => {
      await button(modal, "Skip").click();
      await reviewing(25);
      assert.equal((await state()).roles.length, 1);
      return "Result 26 displayed with original saved count";
    });
    await check("Quick review", "Back", "Return to the previous card", async () => {
      await button(modal, "Back").click();
      await reviewing(24);
      return "Result 25 restored";
    });
    await check("Quick review", "Close", "Keep pagination and restore the trigger", async () => {
      await button(modal, "Close").click();
      await modal.waitFor({ state: "detached" });
      assert.ok(await button(page, "Quick review").evaluate((el) => el === document.activeElement));
      return selected(jobs, 3);
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await keyword.fill("Team 11");
    await selected([jobs[10], ...jobs.slice(109)]);
    await click("Quick review");
    const swipe = async (x) => {
      const point = { identifier: 1, clientX: 150, clientY: 210 };
      await card.dispatchEvent("touchstart", { touches: [point] });
      await card.dispatchEvent("touchend", {
        touches: [],
        changedTouches: [{ ...point, clientX: x }],
      });
    };
    await check(
      "Quick review",
      "Swipe left",
      "Skip in filtered order and ignore small touches",
      async () => {
        await swipe(132);
        await reviewing(10);
        await swipe(40);
        await reviewing(109);
        return "Short touch ignored, simulated left gesture picked the next filtered role";
      },
    );
    await check(
      "Quick review",
      "Swipe right",
      "Open review without automatic submission",
      async () => {
        await swipe(275);
        assert.equal(await page.locator("#title").inputValue(), jobs[109].title);
        await page.keyboard.press("Escape");
        await form.waitFor({ state: "detached" });
        await reviewing(109);
        assert.equal((await state()).roles.length, 1);
        return "Simulated right gesture opened the correct draft. Escape canceled only that draft";
      },
    );
    await check(
      "Quick review",
      "Save",
      "Persist after confirmation and prevent duplicate saves",
      async () => {
        await button(modal, "Save").click();
        await button(form, "Save role").click();
        assert.ok(await button(modal, "Saved").isDisabled());
        const roles = (await state()).roles;
        assert.deepEqual(
          roles.map((r) => r.source.url),
          [jobs[0].url, jobs[109].url],
        );
        return "Second role persisted exactly once with the original URL";
      },
    );
    await check("Quick review", "Next", "Advance from a saved card", async () => {
      await button(modal, "Next").click();
      await reviewing(110);
      return "Advanced to the next unsaved posting";
    });
    await check(
      "Quick review",
      "Done",
      "Reach the end, revisit the last role, then return to results",
      async () => {
        for (let i = 110; i < jobs.length; i++) {
          await reviewing(i);
          await button(modal, "Skip").click();
        }
        await button(modal, "Back").click();
        await reviewing(117);
        await button(modal, "Skip").click();
        await button(modal, "Done").click();
        await modal.waitFor({ state: "detached" });
        return selected([jobs[10], ...jobs.slice(109)]);
      },
    );
    await page.setViewportSize(viewport);
    await keyword.clear();
    await page.reload();
    await selected(jobs);
    await check(
      "Listings",
      "Saved stage",
      "Open the corresponding persisted application in My roles",
      async () => {
        await button(rows.first(), "Saved").click();
        await page.locator(".tracked-role").first().waitFor();
        const saved = await page
          .locator(".tracked-role .posting-link")
          .evaluateAll((links) => links.map((link) => link.href));
        assert.deepEqual(saved.sort(), [jobs[0].url, jobs[109].url].sort());
        assert.equal(new URL(page.url()).hash, "#internships");
        return "Both roles and original URLs available in the personal tracker after reload";
      },
    );
  }
}
