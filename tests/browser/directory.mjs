import assert from "node:assert/strict";
import { makeFeed } from "./fixtures.mjs";

export default async function directory({ page, url, check, requests }) {
  const feed = makeFeed();
  const year = new Date().getUTCFullYear() + 1;
  feed.boards = ["nvidia", "amazon", "stripe", "figma"];
  const row = feed.jobs[0];
  const nvidia = {
    ...row,
    board: "nvidia",
    id: "JR1",
    company: "NVIDIA",
    title: `Summer ${year} Software Engineering Internship`,
    url: "https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/job/Sydney/Software_JR1",
  };
  feed.jobs = [
    nvidia,
    { ...feed.jobs[1], title: `Intern (Grad Year: Spring ${year})` },
    {
      ...feed.jobs[2],
      title: `Intern ${year}`,
      deadline: new Date(Date.now() - 100).toISOString(),
    },
  ];
  feed.changes = {
    since: new Date(Date.now() - 7 * 86400000).toISOString(),
    added: [`nvidia:${nvidia.id}`, `${feed.jobs[2].board}:${feed.jobs[2].id}`],
  };
  await page.route(new URL("internships.json", url).href, (r) => r.fulfill({ json: feed }));
  const by = (label) => page.getByLabel(label, { exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const open = async (name) => page.locator(`.explore-links a[href="#${name}"]`).click();
  const headline = (text) =>
    page.getByRole("heading", { level: 1, name: text, exact: true }).waitFor();
  const rows = page.locator(".company-directory li");
  await page.setViewportSize({ width: 390, height: 860 });
  await page.goto(`${url}#discover/australia`);
  await page.locator(".opening").first().waitFor();
  await check(
    "Discover",
    "Weekly additions",
    "Count only visible additions and remember this view across sections",
    async () => {
      await page.getByText(/1 role added since/).waitFor();
      await button("Show additions only").click();
      assert.equal(await page.locator(".opening").count(), 1);
      assert.equal(await page.locator(".opening h2 a").getAttribute("href"), nvidia.url);
      await open("upcoming");
      await open("discover/australia");
      await button("Show all matches").click();
      assert.equal(await page.locator(".opening").count(), 2);
      return "One expired addition excluded and two current roles restored";
    },
  );
  await by("Search roles").fill("software");
  await check(
    "Companies",
    "Rankings",
    "Include all three rankings and the last position",
    async () => {
      await open("companies");
      await headline("Top 500 companies");
      assert.equal(await by("Company ranking").inputValue(), "0");
      for (const choice of ["0", "1", "2"]) {
        await by("Company ranking").selectOption(choice);
        assert.equal(await rows.count(), 15);
        await by("Go to page").selectOption("34");
        assert.equal(await rows.count(), 5);
        assert.equal(await rows.last().locator(".company-rank").textContent(), "#500");
      }
      return "Each 500th company can be reached on mobile";
    },
  );
  await check(
    "Companies",
    "Local search",
    "Keep typed fragments and personal data out of links",
    async () => {
      await by("Company ranking").selectOption("1");
      await by("Find a company").fill("BerkShire");
      const href = await rows.first().getByRole("link").getAttribute("href");
      assert.equal(new URL(href).hostname, "www.google.com");
      assert(!href.includes("BerkShire"));
      assert(!href.includes("software"));
      assert.equal(page.url(), `${url}#companies`);
      assert.equal(await page.evaluate(() => localStorage.getItem("overlap:v1")), null);
      return "No navigation or persistent storage from typing";
    },
  );
  await check(
    "Companies",
    "Matched employers",
    "Show roles without inventing availability",
    async () => {
      await by("Find a company").fill("nvidia");
      await button("With roles only").click();
      await rows.getByRole("button").click();
      await page.locator(".opening").waitFor();
      assert.equal(await page.locator(".opening h2 a").getAttribute("href"), nvidia.url);
      await button("Back to companies").click();
      await open("discover/australia");
      await page.locator(".opening").waitFor();
      assert.equal(await by("Search roles").inputValue(), "software");
      return "One NVIDIA posting, Australian search restored";
    },
  );
  await check(
    "Programs",
    "Intakes",
    "Hide expired applications and graduation-year mentions",
    async () => {
      await open("upcoming");
      await headline("Upcoming programs");
      await by("Program year").selectOption(String(year));
      await by("Search programs").fill("Intern");
      await page.locator(".opening").first().waitFor();
      assert.equal(await page.locator(".opening").count(), 1);
      assert.equal(await by("Program location").inputValue(), "Australia");
      await button("Save").click();
      await button("Save role").click();
      await button("Saved").waitFor();
      await button("Saved").click();
      await page.locator(".tracked-role:focus").waitFor();
      assert(!requests.some((r) => r.includes("google.com")));
      return "Only the future intake could be saved and opened in My roles";
    },
  );
}
