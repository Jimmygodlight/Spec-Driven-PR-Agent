import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import App from "../src/App";

// jsdom lacks these methods. Focus trapping and Escape are checked in a browser.
beforeAll(() => {
  const dialog = HTMLDialogElement.prototype;
  if (typeof dialog.showModal === "function") return;
  dialog.showModal = function () {
    this.open = true;
  };
  dialog.close = function () {
    this.open = false;
  };
  return () => {
    Reflect.deleteProperty(dialog, "showModal");
    Reflect.deleteProperty(dialog, "close");
  };
});

beforeEach(() => {
  window.history.replaceState(null, "", "#plan");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

const key = "overlap:v1";
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const heading = (name: string) => screen.getByRole("heading", { name });

function start() {
  const user = userEvent.setup();
  const { unmount } = render(<App />);
  const click = (name: string | RegExp) => user.click(button(name));
  async function fill(label: string | RegExp, value: string) {
    const field = screen.getByLabelText(label);
    await user.clear(field);
    await user.paste(value);
  }
  async function draft(text: string, company = "West Lab", title = "Design intern") {
    await user.click(within(screen.getByRole("banner")).getByRole("button", { name: "Add role" }));
    await fill("Company", company);
    await fill("Role title", title);
    await fill("Posting or requirements", text);
  }
  return { user, click, fill, draft, unmount };
}

it("keeps existing saved-role links working under My roles", async () => {
  const { click, unmount } = start();
  await click("My roles");
  expect(window.location.hash).toBe("#internships");
  expect(heading("Your roles")).toBeTruthy();
  unmount();
  start();
  expect(button("My roles").getAttribute("aria-current")).toBe("page");
  expect(heading("Your roles")).toBeTruthy();
});

it("shows the actual sample sources and a complete, keyboard-accessible SQL brief", async () => {
  const { user, click } = start();
  expect(screen.getByText(/4 fictional roles/)).toBeTruthy();
  expect(heading("Why SQL?")).toBeTruthy();
  expect(screen.getByText("45 min")).toBeTruthy();
  expect(screen.getByText("3 of 4 roles")).toBeTruthy();
  const main = screen.getByRole("main");
  for (const source of [
    "Write SQL queries to investigate purchase patterns.",
    "Use SQL to measure conversion across the signup funnel.",
    "Validate SQL joins against raw event totals.",
  ])
    expect(main.textContent).toContain(source);
  const trigger = button("View project");
  trigger.focus();
  await user.keyboard("{Enter}");
  const brief = within(screen.getByRole("dialog", { name: "Find the checkout drop-off" }));
  expect(brief.getByRole("link", { name: /Download checkouts/ }).getAttribute("download")).toBe(
    "checkouts.csv",
  );
  expect(brief.getByText(/Import the CSV/)).toBeTruthy();
  expect(brief.getByText(/A SQL query/)).toBeTruthy();
  await user.click(brief.getByText("Check your answer"));
  expect(brief.getByText(/50%.*100%/)).toBeTruthy();
  expect(brief.getByText("What if every completion were logged twice?")).toBeTruthy();
  await click("Close");
  expect(document.activeElement).toBe(trigger);
});

it("reranks after adding sample evidence, shows linked roles and restores SQL on removal", async () => {
  const { click, fill, unmount } = start();
  await click("I have an example");
  expect(screen.queryByDisplayValue(/.+/)).toBeNull();
  await fill(/personally do/, "Grouped orders by session.");
  await fill(/check your work/, "Checked duplicate orders.");
  await click("Save example");
  expect(heading("Why Python?")).toBeTruthy();
  expect(screen.getByText("2 of 4 roles")).toBeTruthy();
  expect(screen.getAllByRole("button", { name: /SQL · Example added/ })).toHaveLength(3);
  await click("Evidence");
  expect(screen.getByText("Self-reported")).toBeTruthy();
  expect(button(/Tandem Bay · Product Insights/)).toBeTruthy();
  await click("Edit");
  await click("Remove");
  await click("Confirm removal");
  await click("Plan");
  expect(heading("Why SQL?")).toBeTruthy();
  await click("Edit Mica Labs Data Analyst Intern");
  await click("Remove");
  await click("Confirm removal");
  expect(screen.getByText(/3 fictional roles/)).toBeTruthy();
  expect(localStorage.getItem(key)).toBeNull();
  unmount();
  render(<App />);
  expect(screen.getByText(/4 fictional roles/)).toBeTruthy();
});

it("reviews and edits personal mentions, excludes negations and keeps pasted markup inert", async () => {
  const { user, click, draft, fill, unmount } = start();
  await click("My search");
  expect(heading("Start with a role")).toBeTruthy();
  await draft("No SQL required. Use <em>React.js</em>.");
  await user.click(screen.getByRole("checkbox", { name: /No SQL required/, checked: true }));
  await click("Save role");
  expect(screen.getByRole("status").textContent).toMatch(/Role added/);
  expect(heading("Why React?")).toBeTruthy();
  expect(screen.getByText("1 of 1 role")).toBeTruthy();
  expect(screen.getByRole("main").textContent).toContain("Use <em>React.js</em>.");
  expect(document.querySelector("em")).toBeNull();
  const table = within(screen.getByRole("table"));
  expect(table.queryByRole("button", { name: /SQL/ })).toBeNull();
  await user.click(table.getByRole("button", { name: /React · Confirmed mention/ }));
  await click("Edit posting");
  expect(screen.getByRole("checkbox", { name: /No SQL required/, checked: false })).toBeTruthy();
  await fill("Posting or requirements", "NoSQL and PostgreSQL");
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.getByText(/You can save other postings too/)).toBeTruthy();
  await click("Save changes");
  expect(heading("No confirmed skills yet")).toBeTruthy();
  unmount();
  render(<App />);
  expect(heading("No confirmed skills yet")).toBeTruthy();
  await click("Edit West Lab Design intern");
  expect(screen.getByDisplayValue("NoSQL and PostgreSQL")).toBeTruthy();
});

it("keeps the draft on whitespace and duplicate errors and counts unrelated roles", async () => {
  const { click, draft, fill } = start();
  await draft("Python", "   ");
  await click("Save role");
  expect(screen.getByRole("alert").textContent).toMatch(/company name/);
  await fill("Company", "West Lab");
  await click("Save role");
  await draft("Design with Figma.", " west  LAB ", "DESIGN   INTERN");
  await click("Save role");
  expect(screen.getByRole("alert").textContent).toMatch(/already exists/);
  expect(screen.getByDisplayValue("Design with Figma.")).toBeTruthy();
  await fill("Company", "Sunrise");
  await click("Save role");
  expect(screen.getByText("1 of 2 roles")).toBeTruthy();
  expect(screen.getByRole("table").textContent).not.toContain("Mica Labs");
});

it("validates, edits and persists personal evidence independently from its role", async () => {
  const { click, draft, fill, unmount } = start();
  await draft("Use Excel.");
  await click("Save role");
  await click("I have an example");
  await fill(/personally do/, "Built a pivot.");
  await fill(/check your work/, "   ");
  await click("Save example");
  expect(screen.getByRole("alert").textContent).toMatch(/how you checked/);
  await fill(/check your work/, "Compared totals.");
  await fill(/Where did AI help/, "Suggested a chart.");
  await fill(/Work sample link/, "javascript:alert(1)");
  await click("Save example");
  expect(screen.getByRole("alert").textContent).toMatch(/HTTPS/);
  await fill(/Work sample link/, "https://example.org/chart");
  await click("Save example");
  expect(heading("Every tracked skill has an example")).toBeTruthy();
  await click("Review my evidence");
  await click("Edit");
  await fill(/personally do/, "Compared the segments.");
  await click("Save example");
  unmount();
  render(<App />);
  expect(heading("Your evidence")).toBeTruthy();
  expect(screen.getByText("Compared the segments.")).toBeTruthy();
  await click("Plan");
  expect(heading("Every tracked skill has an example")).toBeTruthy();
  await click("Edit West Lab Design intern");
  await click("Remove");
  await click("Keep");
  await click("Remove");
  await click("Confirm removal");
  expect(heading("Start with a role")).toBeTruthy();
  await click("Evidence");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByText("Compared the segments.")).toBeTruthy();
  expect(screen.getByText("Suggested a chart.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Open work sample" }).getAttribute("href")).toBe("https://example.org/chart");
  expect(screen.getByText("No related roles yet")).toBeTruthy();
});

it("retains corrupt data through session edits until explicit reset, preserving other keys", async () => {
  localStorage.setItem(key, "{bad");
  localStorage.setItem("unrelated", "keep");
  const { click, draft } = start();
  expect(screen.getByRole("alert").textContent).toContain("session-only");
  await draft("SQL");
  await click("Save role");
  expect(heading("Why SQL?")).toBeTruthy();
  await click("Reset stored data");
  await click("Cancel");
  expect(localStorage.getItem(key)).toBe("{bad");
  await click("Clear my data");
  await click("Confirm reset");
  expect(localStorage.getItem(key)).toBeNull();
  expect(localStorage.getItem("unrelated")).toBe("keep");
  expect(heading("Start with a role")).toBeTruthy();
});

it("still recommends a project when the browser blocks storage", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  const { click, draft } = start();
  expect(screen.getByRole("alert").textContent).toMatch(/storage is unavailable/);
  await draft("Python");
  await click("Save role");
  expect(heading("Why Python?")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("Session only");
});

it("preserves an overlong pasted description and validates limits after trimming", async () => {
  const { draft, click, fill } = start();
  const long = `${"a".repeat(12000)} SQL`;
  await draft(long);
  await click("Save role");
  expect(screen.getByRole("alert").textContent).toContain("12,000");
  expect(screen.getByDisplayValue(long)).toBeTruthy();
  await fill("Posting or requirements", `  ${"a".repeat(11996)} SQL  `);
  await click("Save role");
  expect(heading("Why SQL?")).toBeTruthy();
});

it("does not write back a stale list after a reset in a different tab", async () => {
  const { draft, click } = start();
  await draft("SQL");
  await click("Save role");
  localStorage.removeItem(key);
  await draft("Excel", "East Lab");
  await click("Save role");
  expect(screen.getByRole("alert").textContent).toContain("another tab");
  expect(localStorage.getItem(key)).toBeNull();
});

it("isolates sample edits and routes new roles to an existing personal list", async () => {
  const { click, draft, fill, unmount } = start();
  await draft("Create charts in Excel.");
  await click("Save role");
  const original = localStorage.getItem(key);
  const writes = vi.spyOn(Storage.prototype, "setItem");
  await click("Example");
  await click("I have an example");
  await fill(/personally do/, "Sample note");
  await fill(/check your work/, "Sample check");
  await click("Save example");
  await click("Edit Mica Labs Data Analyst Intern");
  await click("Remove");
  await click("Confirm removal");
  expect(writes).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBe(original);

  await draft("SQL", " WEST  LAB ");
  await click("Save role");
  expect(screen.getByRole("alert").textContent).toMatch(/already exists/);
  await fill("Company", "Elm");
  await click("Save role");
  expect(screen.getByText("1 of 2 roles")).toBeTruthy();
  unmount();
  render(<App />);
  expect(screen.getByRole("table").textContent).toContain("Elm");
  expect(screen.getByRole("table").textContent).not.toContain("Mica Labs");
  await click("Evidence");
  expect(screen.queryByText("Sample note")).toBeNull();
  await click("Plan");
  await click("Example");
  expect(screen.getByText("3 of 4 roles")).toBeTruthy();
});

it("keeps the student's visible list and the newer record when a stale tab requests a reset", async () => {
  const { click, draft } = start();
  await draft("Excel");
  await click("Save role");
  await click("Clear my data");
  const updated = JSON.stringify({ version: 2, roles: [], evidence: [] });
  localStorage.setItem(key, updated);
  await click("Confirm reset");
  expect(screen.getByRole("alert").textContent).toContain("another tab");
  expect(localStorage.getItem(key)).toBe(updated);
  expect(heading("Why Excel?")).toBeTruthy();
});

it("keeps a session change after a failed write and retries using the previous saved snapshot", async () => {
  const { click, draft } = start();
  await draft("React");
  await click("Save role");
  const original = localStorage.getItem(key);
  vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("Quota reached", "QuotaExceededError");
  });
  await draft("Python", "Elm");
  await click("Save role");
  expect(localStorage.getItem(key)).toBe(original);
  expect(screen.getByRole("alert").textContent).toContain("session-only");
  await draft("React", "Pine");
  await click("Save role");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByText("2 of 3 roles")).toBeTruthy();
  expect(localStorage.getItem(key)).toContain("Elm");
});

it("shows every source from the same plan when more than three roles support a skill", async () => {
  const { click, draft } = start();
  for (const company of ["Birch", "Elm", "Cedar", "Fir"]) {
    await draft("Use SQL here.", company);
    await click("Save role");
  }
  expect(screen.getByText("4 of 4 roles")).toBeTruthy();
  await click("Show all 4 sources");
  const list = screen.getByRole("dialog").textContent;
  for (const company of ["Birch", "Elm", "Cedar", "Fir"]) expect(list).toContain(company);
});

it("shows work examples against plan skills and opens the right project and editor", async () => {
  const { click, fill } = start();
  await click("Evidence");
  const region = () => screen.getByRole("region", { name: "Skills in your plan" });
  expect(region().textContent).toContain("Examples for 0 of 4 skills");
  const items = within(region()).getAllByRole("listitem");
  expect(items.map((el) => el.querySelector("strong")?.textContent)).toEqual([
    "SQL",
    "Python",
    "Excel",
    "React",
  ]);
  expect(items[0].textContent).toContain("3 roles");
  await click("View project for SQL");
  expect(heading("Find the checkout drop-off")).toBeTruthy();
  await click("Close");
  expect(document.activeElement).toBe(button("View project for SQL"));
  await click("Add work for SQL");
  expect(heading("SQL evidence")).toBeTruthy();
  await fill(/personally do/, "Grouped the rows.");
  await fill(/check your work/, "Recounted by hand.");
  await click("Save example");
  expect(region().textContent).toContain("Examples for 1 of 4 skills");
  expect(document.activeElement).toBe(button("Review SQL example"));
  await click("Review SQL example");
  expect(screen.getByDisplayValue("Grouped the rows.")).toBeTruthy();
  await click("Remove");
  await click("Confirm removal");
  expect(region().textContent).toContain("Examples for 0 of 4 skills");
  await click("My search");
  expect(screen.queryByRole("region", { name: "Skills in your plan" })).toBeNull();
  expect(button("Add example")).toBeTruthy();
  expect(localStorage.getItem(key)).toBeNull();
});

it("counts only skills in the current plan and keeps examples for past roles accessible", async () => {
  const posting = (skill: string, deadline: string, eligibility = "Consider") => ({
    company: skill,
    id: skill,
    title: "Intern",
    text: `Use ${skill}.`,
    skills: [skill],
    tracking: { stage: "Saved", deadline, eligibility, notes: "", history: [] },
  });
  const raw = JSON.stringify({
    version: 2,
    profile: [],
    roles: [
      posting("Python", ""),
      posting("Excel", "2001-01-01"),
      posting("SQL", "", "Unsure"),
      posting("React", "", "Exclude"),
    ],
    evidence: [{ skill: "Excel", did: "Charted sales", check: "Verified totals", ai: "", url: "" }],
  });
  localStorage.setItem(key, raw);
  const { click } = start();
  await click("Evidence");
  const region = screen.getByRole("region", { name: "Skills in your plan" });
  expect(region.textContent).toContain("Examples for 0 of 1 skill");
  expect(within(region).getAllByRole("listitem")).toHaveLength(1);
  expect(button("Add work for Python")).toBeTruthy();
  expect(screen.getByText("Charted sales")).toBeTruthy();
  expect(localStorage.getItem(key)).toBe(raw);
});
