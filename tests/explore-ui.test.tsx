import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import App from "../src/App";
import type { Feed, Opening } from "../src/boards";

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

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const key = "overlap:v1";
const stored = () => JSON.parse(localStorage.getItem(key) ?? "{}");
const button = (name: string) => screen.getByRole("button", { name });
const panel = (name: string) => within(screen.getByRole("dialog", { name }));
const titles = () =>
  screen
    .getAllByRole("article")
    .map((article) => within(article).getByRole("heading").textContent?.trim());

const finance: Opening = {
  board: "stripe",
  company: "Stripe",
  title: "Finance Intern",
  id: "123",
  location: "Toronto, ON, CA",
  url: "https://stripe.com/jobs/search?gh_jid=123",
  publishedAt: null,
  deadline: null,
  excerpt: "Build forecasts in Excel.",
};
const closingYear = new Date().getFullYear() + 1;
const closingDay = `${closingYear}-05-01`;
const software = {
  ...finance,
  id: "124",
  url: "https://stripe.com/jobs/search?gh_jid=124",
  title: "Software Developer Intern",
  location: "Sydney, NSW, Australia",
  deadline: new Date(closingYear, 4, 1, 0, 15).toISOString(),
  excerpt: "Build tools in Python. Write Python tests and SQL queries.",
};
const data = {
  ...finance,
  board: "affirm",
  company: "Affirm",
  id: "125",
  url: "https://job-boards.greenhouse.io/affirm/jobs/125",
  title: "Data Analyst Intern",
  location: "Melbourne, VIC, Australia",
  excerpt: "Create dashboards in SQL.",
};

async function discover() {
  const feed: Feed = {
    version: 1,
    checkedAt: new Date().toISOString(),
    boards: ["stripe", "affirm"],
    jobs: [finance, data, software],
  };
  const request = vi.fn(async () => Response.json(feed));
  vi.stubGlobal("fetch", request);

  const { unmount } = render(<App />);
  await screen.findByText("3 roles");
  return { request, unmount };
}

it("keeps only confirmed skills, ranks and filters locally, and lets students remove the profile", async () => {
  const { request, unmount } = await discover();
  fireEvent.click(screen.getByText("Match my skills"));
  const profile = panel("Match my skills");
  const resume = profile.getByLabelText(/Résumé text/);
  fireEvent.change(resume, {
    target: { value: "Private applicant: SQL, Python and Excel" },
  });
  fireEvent.click(screen.getByText("Find skills"));
  expect((resume as HTMLTextAreaElement).value).toBe("");
  expect(localStorage.getItem(key)).toBeNull();
  fireEvent.click(profile.getByRole("button", { name: "Excel", pressed: true }));
  fireEvent.click(screen.getByText("Show matches first"));
  expect(stored().profile.sort()).toEqual(["Python", "SQL"]);
  expect(JSON.stringify(localStorage)).not.toContain("Private applicant");
  expect(screen.getByDisplayValue("Best match")).toBeTruthy();
  expect(titles()).toEqual([software.title, data.title, finance.title]);
  fireEvent.click(screen.getByText("My matches"));
  expect(titles()).toEqual([software.title, data.title]);
  expect(screen.getByText("2 matching skills")).toBeTruthy();
  expect(screen.getByText("1 matching skill")).toBeTruthy();
  expect(request).toHaveBeenCalledTimes(1);

  unmount();
  render(<App />);
  await screen.findByText("3 roles");
  expect(titles()[0]).toBe(software.title);
  fireEvent.click(screen.getByText("My skills · 2"));
  fireEvent.click(screen.getByText("Clear selection"));
  fireEvent.click(screen.getByText("Remove my skills"));
  expect(stored().profile).toEqual([]);
  expect(screen.queryByText("My matches")).toBeNull();
  expect(titles()).toEqual([finance.title, data.title, software.title]);
});

it("drills into company, field and skill counts within the selected country", async () => {
  const { request } = await discover();
  fireEvent.click(button("Australia 2"));
  fireEvent.click(screen.getByText("Companies"));
  const directory = () => panel("Explore this search");
  fireEvent.change(directory().getByRole("searchbox"), { target: { value: "str" } });
  expect(directory().queryByText("Affirm")).toBeNull();
  fireEvent.click(directory().getByRole("button", { name: /^Stripe\s*1$/ }));
  expect(titles()).toEqual([software.title]);
  fireEvent.click(button("Remove Stripe"));
  fireEvent.click(screen.getByText("Fields"));
  fireEvent.click(directory().getByRole("button", { name: /^Data & AI\s*1$/ }));
  expect(titles()).toEqual([data.title]);
  fireEvent.click(button("Remove Data & AI"));
  fireEvent.click(screen.getByText("Companies"));
  fireEvent.click(directory().getByRole("button", { name: "In-demand skills" }));
  expect(directory().getByRole("button", { name: /^SQL\s*2$/ })).toBeTruthy();
  fireEvent.click(directory().getByRole("button", { name: /^Python\s*1$/ }));
  expect(screen.getByDisplayValue("Australia")).toBeTruthy();
  expect(screen.getByDisplayValue("Python")).toBeTruthy();
  expect(titles()).toEqual([software.title]);
  fireEvent.click(screen.getByText("Clear filters"));
  expect(titles()).toHaveLength(3);
  expect(request).toHaveBeenCalledTimes(1);
});

it("reviews a filtered search, requires confirmation after swiping, and imports the local deadline", async () => {
  const { request } = await discover();
  fireEvent.click(button("Australia 2"));
  fireEvent.click(screen.getByText("Quick review"));
  const review = panel("Quick review");
  expect(review.getByText(data.title)).toBeTruthy();
  fireEvent.click(review.getByRole("button", { name: "Skip" }));
  expect(review.getByText("Role 2 of 2")).toBeTruthy();
  expect(review.getByRole("link", { name: "View posting" }).getAttribute("href")).toBe(
    software.url,
  );
  fireEvent.click(review.getByRole("button", { name: "Back" }));
  const card = () => review.getByRole("heading", { level: 3 });
  const swipe = (x: number) => {
    fireEvent.touchStart(card(), { touches: [{ clientX: 150, clientY: 50 }] });
    fireEvent.touchEnd(card(), {
      touches: [],
      changedTouches: [{ clientX: x, clientY: 50 }],
    });
  };
  swipe(30);
  expect(review.getByText(software.title)).toBeTruthy();
  swipe(270);
  const save = panel("Save to My search");
  expect(save.getByDisplayValue(closingDay)).toBeTruthy();
  fireEvent.click(save.getByRole("button", { name: "Cancel" }));
  expect(localStorage.getItem(key)).toBeNull();
  fireEvent.click(review.getByRole("button", { name: "Save" }));
  fireEvent.click(screen.getByText("Save role"));
  expect(stored().roles).toMatchObject([
    {
      title: software.title,
      source: { url: software.url },
      tracking: {
        stage: "Saved",
        deadline: closingDay,
        history: [{ stage: "Saved" }],
      },
    },
  ]);
  expect(review.getByRole("button", { name: "Saved" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(review.getByRole("button", { name: "Next" }));
  fireEvent.click(review.getByRole("button", { name: "Done" }));
  expect(button("Saved")).toBeTruthy();
  expect(request).toHaveBeenCalledTimes(1);
});

it("keeps a typed role type visible and lets students change it without losing the search", async () => {
  const { request } = await discover();
  const query = screen.getByLabelText("Search roles") as HTMLInputElement;
  const country = screen.getByLabelText("Country") as HTMLSelectElement;
  fireEvent.change(country, { target: { value: "Australia" } });
  fireEvent.change(query, { target: { value: "software internship" } });
  expect(titles()).toEqual([software.title]);
  expect(button("Internships").getAttribute("aria-pressed")).toBe("true");
  expect(query.value).toBe("software internship");
  fireEvent.click(button("Graduate"));
  expect(query.value).toBe("software");
  expect(screen.queryAllByRole("article")).toHaveLength(0);
  fireEvent.click(button("All role types · 1 role"));
  expect(titles()).toEqual([software.title]);
  expect(country.value).toBe("Australia");
  fireEvent.change(query, { target: { value: "finance internship" } });
  fireEvent.click(button("All countries · 1 role"));
  expect(titles()).toEqual([finance.title]);
  expect(query.value).toBe("finance internship");
  expect(request).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(key)).toBeNull();
});

it("narrows to tech titles and restores all roles without losing other filters", async () => {
  await discover();
  const tech = button("Tech roles");
  fireEvent.click(tech);
  expect(titles()).toEqual([data.title, software.title]);
  expect(tech.getAttribute("aria-pressed")).toBe("true");
  fireEvent.change(screen.getByLabelText("Search roles"), {
    target: { value: "finance" },
  });
  expect(screen.queryAllByRole("article")).toHaveLength(0);
  fireEvent.click(button("Include other fields · 1 role"));
  expect(titles()).toEqual([finance.title]);
  expect(tech.getAttribute("aria-pressed")).toBe("false");
});

it("offers precise recovery from a company or field selected through Explore", async () => {
  await discover();
  fireEvent.click(button("Australia 2"));
  fireEvent.click(screen.getByText("Companies"));
  const directory = () => panel("Explore this search");
  fireEvent.click(directory().getByRole("button", { name: /^Affirm\s*1$/ }));
  const query = screen.getByLabelText("Search roles");
  fireEvent.change(query, { target: { value: "software internship" } });
  fireEvent.click(button("Any company · 1 role"));
  expect(titles()).toEqual([software.title]);
  fireEvent.click(screen.getByText("Fields"));
  fireEvent.click(directory().getByRole("button", { name: /^Software engineering\s*1$/ }));
  fireEvent.change(query, { target: { value: "data" } });
  fireEvent.click(button("Any field · 1 role"));
  expect(titles()).toEqual([data.title]);
  expect(button("Australia 2").getAttribute("aria-pressed")).toBe("true");
  expect(localStorage.getItem(key)).toBeNull();
});
