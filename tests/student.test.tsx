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
const now = Date.now();
const job: Opening = {
  id: "777",
  company: "Stripe",
  board: "stripe",
  location: "Sydney, NSW, Australia",
  title: "Unreal Engine Programmer Intern",
  publishedAt: null,
  deadline: new Date(now + 3650000).toISOString(),
  url: "https://stripe.com/jobs/search?gh_jid=777",
  excerpt: "Use C++. International students are welcome to apply.",
};
const feed: Feed = {
  version: 1,
  checkedAt: new Date(now).toISOString(),
  boards: ["stripe"],
  jobs: [
    job,
    {
      ...job,
      id: "888",
      title: "Software Engineer Intern",
      url: "https://stripe.com/jobs/search?gh_jid=888",
      excerpt: "Applicants can ask about sponsorship.",
      deadline: null,
    },
  ],
};
async function discover() {
  const request = vi.fn(async () => Response.json(feed));
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => fn(1));
  const view = render(<App />);
  await screen.findByRole("heading", { name: "2 roles" });
  return { ...view, request };
}
const click = (name: string) => fireEvent.click(button(name));
it("explicitly saves a zero-result search, restores it privately and does not save ordinary typing", async () => {
  const { request, unmount } = await discover();
  const phrase = "SWE internship in Brisbane";
  fireEvent.change(screen.getByLabelText("Search roles"), { target: { value: phrase } });
  expect(localStorage.getItem(key)).toBeNull();
  click("Save search");
  click("Save this search");
  expect(stored().searches[0].seen).toEqual([]);
  expect(request).toHaveBeenCalledTimes(1);
  unmount();
  await discover();
  click("Saved searches");
  click("View 0 roles");
  expect((screen.getByLabelText("Search roles") as HTMLInputElement).value).toBe(phrase);
  expect(screen.getByText("No matching roles")).toBeTruthy();
  click("Plan");
  click("Backup");
  expect(panel("Backup and restore").getByText(/1 saved search/)).toBeTruthy();
  expect(button("Download backup")).toBeTruthy();
});
it("does not overwrite another tab's records or claim to have saved on conflict", async () => {
  await discover();
  click("Save search");
  const sample = JSON.stringify({ version: 2, roles: [], evidence: [], profile: ["Python"] });
  localStorage.setItem(key, sample);
  click("Save this search");
  expect(panel("Saved searches").getByRole("alert").textContent).toMatch(/another tab/i);
  expect(localStorage.getItem(key)).toBe(sample);
  expect(button("Save this search")).toBeTruthy();
});
it("lets students inspect quoted conditions and recover from combined filters", async () => {
  await discover();
  const parts = (value: string) =>
    fireEvent.change(screen.getByLabelText("Work rights"), { target: { value } });
  parts("international");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByText("“International students are welcome to apply.”")).toBeTruthy();
  click("Closing soon 1");
  expect(screen.getByText("1 hr left ·")).toBeTruthy();
  parts("unknown");
  expect(screen.queryByRole("article")).toBeNull();
  expect(button("All work rights · 1 role")).toBeTruthy();
  click("Any closing date · 1 role");
  expect(screen.getByText("Software Engineer Intern")).toBeTruthy();
  click("Clear filters");
  expect(screen.getAllByRole("article")).toHaveLength(2);
});
it("supports switching back to title priority while the seven-day view is active", async () => {
  await discover();
  const keyword = screen.getByLabelText("Search roles");
  const sort = screen.getByLabelText("Sort results") as HTMLSelectElement;
  fireEvent.change(keyword, { target: { value: "SWE internship" } });
  click("Closing soon 1");
  expect(sort.value).toBe("closing");
  fireEvent.change(sort, { target: { value: "title" } });
  expect(sort.value).toBe("title");
  fireEvent.change(keyword, { target: { value: "" } });
  expect(sort.value).toBe("closing");
});

it("offers a counted way to change two constraints without losing a typed role or location", async () => {
  const { request } = await discover();
  const query = screen.getByLabelText("Search roles") as HTMLInputElement;
  const country = screen.getByLabelText("Country") as HTMLSelectElement;
  fireEvent.change(query, { target: { value: "SWE internship in Sydney" } });
  fireEvent.change(country, { target: { value: "Australia" } });
  click("Remote");
  click("Past 7 days");
  expect(screen.getByText("No matching roles")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Include on-site ·/ })).toBeNull();
  click("All posting dates + Include on-site · 2 roles");
  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: "2 roles" }));
  expect(button("Internships").getAttribute("aria-pressed")).toBe("true");
  expect(query.value).toBe("SWE internship in Sydney");
  expect(country.value).toBe("Australia");
  expect(request).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(key)).toBeNull();
});
