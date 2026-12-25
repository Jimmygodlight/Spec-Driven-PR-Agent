import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
const button = (name: string) => screen.getByRole("button", { name });
const stripe: Opening = {
  board: "stripe",
  company: "Stripe",
  title: "Finance Intern",
  id: "123",
  location: "Toronto, ON, CA",
  url: "https://stripe.com/jobs/search?gh_jid=123",
  publishedAt: null,
  deadline: null,
  excerpt: "Build forecasts in Excel. No SQL experience required.",
};

function located(id: string, location: string): Opening {
  return { ...stripe, id, location, url: `https://stripe.com/jobs/search?gh_jid=${id}` };
}

function snapshot(jobs = [stripe], daysOld = 0): Response {
  const feed: Feed = {
    version: 1,
    checkedAt: new Date(Date.now() - daysOld * 86_400_000).toISOString(),
    boards: ["stripe"],
    jobs,
  };
  return Response.json(feed);
}

function requests() {
  const mock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", mock);
  return mock;
}

it("opens Discover first and only imports reviewed skills, keeping the posting after a reload", async () => {
  const user = userEvent.setup();
  requests().mockResolvedValueOnce(snapshot()).mockResolvedValueOnce(snapshot());
  const { unmount } = render(<App />);
  expect(screen.getByRole("heading", { name: "Discover internships" })).toBeTruthy();
  expect(
    screen.getByText(/uni students and graduates.*IT role.*Australia or the U\.S\./i),
  ).toBeTruthy();
  const listing = await screen.findByRole("link", { name: "View posting" });
  expect(listing.getAttribute("href")).toBe(stripe.url);
  expect(screen.getByRole("heading", { name: "1 internship" })).toBeTruthy();
  expect(screen.getByText(/Partial update/)).toBeTruthy();
  await user.click(button("Save"));
  expect(screen.getByDisplayValue(stripe.excerpt)).toBeTruthy();
  await user.click(button("Cancel"));
  expect(localStorage.getItem(key)).toBeNull();
  await user.click(button("Save"));
  await user.click(screen.getByRole("checkbox", { name: /SQL/, checked: true }));
  await user.click(button("Save internship"));
  expect(button("Saved")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(JSON.parse(localStorage.getItem(key) ?? "{}").roles).toEqual([
    expect.objectContaining({
      title: stripe.title,
      skills: ["Excel"],
      source: { location: stripe.location, url: stripe.url },
    }),
  ]);
  unmount();
  window.history.replaceState(null, "", "#discover");
  render(<App />);
  await user.click(await screen.findByRole("button", { name: "Saved" }));
  expect(screen.getByRole("link", { name: "Original posting" }).getAttribute("href")).toBe(
    stripe.url,
  );
  expect(screen.getByText(stripe.location)).toBeTruthy();
  await user.click(button("Plan"));
  expect(screen.getByRole("heading", { name: "Why Excel?" })).toBeTruthy();
});

it("keeps local records and filters out of feed requests and leaves personal data alone on refresh", async () => {
  const user = userEvent.setup();
  const privateRecord = JSON.stringify({
    version: 1,
    roles: [
      { id: "private", company: "Private", title: "Intern", text: "Sensitive notes", skills: [] },
    ],
    evidence: [],
  });
  localStorage.setItem(key, privateRecord);
  window.history.replaceState(null, "", "#discover");
  const mock = requests().mockResolvedValueOnce(snapshot()).mockResolvedValueOnce(snapshot());
  render(<App />);
  await screen.findByRole("article");
  await user.type(screen.getByLabelText("Search internships"), "private search");
  expect(screen.getByText("No matching internships")).toBeTruthy();
  expect(mock).toHaveBeenCalledTimes(1);
  await user.click(button("Reload listings"));
  await user.click(button("Clear filters"));
  await screen.findByRole("article");
  expect(mock).toHaveBeenCalledTimes(2);
  for (const [url, init] of mock.mock.calls) {
    expect(url).toBe("./internships.json");
    expect(init?.method ?? "GET").toBe("GET");
    expect(init).toMatchObject({
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
    });
    expect(init?.body).toBeUndefined();
    expect(init?.headers).toBeUndefined();
  }
  expect(localStorage.getItem(key)).toBe(privateRecord);
});

it("rejects unsafe links, recovers on reload and keeps the last good list through a server failure", async () => {
  const user = userEvent.setup();
  requests()
    .mockResolvedValueOnce(snapshot([{ ...stripe, url: "https://untrusted.example/job/123" }]))
    .mockResolvedValueOnce(snapshot())
    .mockResolvedValueOnce(new Response("", { status: 503 }));
  render(<App />);
  expect((await screen.findByRole("alert")).textContent).toContain("couldn’t load");
  expect(screen.queryByRole("article")).toBeNull();
  await user.click(button("Reload listings"));
  await screen.findByRole("article");
  expect(screen.queryByRole("alert")).toBeNull();
  await user.click(button("Reload listings"));
  expect((await screen.findByRole("alert")).textContent).toContain("Reload failed");
  expect(screen.getByRole("link", { name: "View posting" }).getAttribute("href")).toBe(stripe.url);
});

it.each([
  [9, "overdue", 1],
  [15, "hidden", 0],
] as const)("handles a %i-day-old snapshot visibly", async (days, message, expected) => {
  requests().mockResolvedValueOnce(snapshot([stripe], days));
  render(<App />);
  expect((await screen.findByRole("alert")).textContent).toContain(message);
  expect(screen.queryAllByRole("article")).toHaveLength(expected);
});

it("starts worldwide and switches between Australia, the US and the country menu", async () => {
  const user = userEvent.setup();
  requests().mockResolvedValueOnce(
    snapshot([stripe, located("124", "Sydney, Australia"), located("125", "San Francisco, CA")]),
  );
  render(<App />);
  await screen.findByText("3 internships");
  const country = screen.getByRole("combobox", { name: "Country" }) as HTMLSelectElement;
  expect(country.value).toBe("");
  await user.click(screen.getByRole("button", { name: /Australia 1/ }));
  expect(screen.getByText("Sydney, Australia")).toBeTruthy();
  expect(screen.queryByText("San Francisco, CA")).toBeNull();
  await user.selectOptions(country, "focus");
  expect(screen.getByText("2 internships")).toBeTruthy();
  await user.selectOptions(country, "Canada");
  expect(screen.getByText("Toronto, ON, CA")).toBeTruthy();
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await user.click(button("Clear filters"));
  expect(screen.getAllByRole("article")).toHaveLength(3);
});

it("recovers a Sydney search one filter at a time and saves the employer’s address and excerpt", async () => {
  const user = userEvent.setup();
  const role = {
    ...located("124", "Kings Park, NSW, Australia"),
    title: "Software Intern",
    excerpt: "Build internal tools with Python and JavaScript.",
  };
  requests().mockResolvedValueOnce(
    snapshot([stripe, role, located("125", "Melbourne, VIC, Australia")]),
  );
  render(<App />);
  await user.click(await screen.findByRole("button", { name: "Australia 2" }));
  const city = screen.getByLabelText("City or location");
  const skill = screen.getByLabelText("Skill");
  await user.type(city, "Sydney");
  await user.selectOptions(skill, "Excel");
  expect(screen.getByText("No matching internships")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /All countries/ })).toBeNull();
  await user.click(button("Any city · 1 role"));
  expect(screen.getByText("Melbourne, VIC, Australia")).toBeTruthy();
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByDisplayValue("Excel")).toBe(skill);
  await user.type(city, "Sydney");
  await user.click(button("Remove Excel · 1 role"));
  expect(screen.getByDisplayValue("Sydney")).toBe(city);
  expect(screen.getByDisplayValue("Australia")).toBeTruthy();
  expect(screen.getByDisplayValue("All skills")).toBe(skill);
  await user.selectOptions(skill, "JavaScript");
  expect(screen.getByText("Greater Sydney")).toBeTruthy();
  expect(screen.getByText(role.location)).toBeTruthy();
  await user.click(button("Save"));
  expect(screen.getByDisplayValue(role.excerpt)).toBeTruthy();
  expect(screen.getByRole("checkbox", { name: /Python/, checked: true })).toBeTruthy();
  await user.click(button("Save internship"));
  expect(JSON.parse(localStorage.getItem(key) ?? "{}").roles).toEqual([
    expect.objectContaining({
      text: role.excerpt,
      skills: ["Python"],
      source: { location: role.location, url: role.url },
    }),
  ]);
});
