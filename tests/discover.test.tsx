import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
  vi.restoreAllMocks();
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
  expect(screen.getByRole("heading", { name: "Discover jobs & internships" })).toBeTruthy();
  expect(
    screen.getByText(/uni students and graduates.*IT role.*Australia or the U\.S\./i),
  ).toBeTruthy();
  const listing = await screen.findByRole("link", { name: "View posting" });
  expect(listing.getAttribute("href")).toBe(stripe.url);
  expect(screen.getByRole("heading", { name: "1 role" })).toBeTruthy();
  expect(screen.getByText(/Partial update/)).toBeTruthy();
  await user.click(button("Save"));
  expect(screen.getByDisplayValue(stripe.excerpt)).toBeTruthy();
  await user.click(button("Cancel"));
  expect(localStorage.getItem(key)).toBeNull();
  await user.click(button("Save"));
  await user.click(screen.getByRole("checkbox", { name: /SQL/, checked: true }));
  await user.click(button("Save role"));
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
  await user.type(screen.getByLabelText("Search roles"), "private search");
  expect(screen.getByText("No matching roles")).toBeTruthy();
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

it.each(["online", "visibilitychange"])(
  "reopens offline, excludes expired roles and refreshes on %s",
  async (event) => {
    const online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
    const expired = {
      ...located("125", "Perth, Australia"),
      deadline: new Date(Date.now() - 60_000).toISOString(),
    };
    const match = vi.fn(async () => snapshot([stripe, expired], 2));
    const put = vi.fn();
    vi.stubGlobal("caches", { open: async () => ({ match, put }) });
    const fetch = requests().mockResolvedValueOnce(snapshot([located("124", "Sydney, Australia")]));
    render(<App />);
    await screen.findByText("Toronto, ON, CA");
    expect(screen.getByText(/You’re offline.*last downloaded list/)).toBeTruthy();
    expect(screen.queryByText("Perth, Australia")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();

    online.mockReturnValue(true);
    fireEvent(event === "online" ? window : document, new Event(event));
    await screen.findByText("Sydney, Australia");
    expect(screen.queryByText(/You’re offline/)).toBeNull();
    expect(screen.queryByText("Toronto, ON, CA")).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledTimes(1);
  },
);

it("hides expired cached lists even while offline", async () => {
  vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
  vi.stubGlobal("caches", { open: async () => ({ match: async () => snapshot([stripe], 15) }) });
  const fetch = requests();
  render(<App />);
  await screen.findByText(/Listings are hidden/);
  expect(screen.queryByRole("article")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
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
  await screen.findByRole("heading", { name: "3 roles" });
  const country = screen.getByRole("combobox", { name: "Country" }) as HTMLSelectElement;
  expect(country.value).toBe("");
  await user.click(screen.getByRole("button", { name: /Australia 1/ }));
  expect(screen.getByText("Sydney, Australia")).toBeTruthy();
  expect(screen.queryByText("San Francisco, CA")).toBeNull();
  await user.selectOptions(country, "focus");
  expect(screen.getByRole("heading", { name: "2 roles" })).toBeTruthy();
  await user.selectOptions(country, "Canada");
  expect(screen.getByText("Toronto, ON, CA")).toBeTruthy();
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await user.click(button("Clear filters"));
  expect(screen.getAllByRole("article")).toHaveLength(3);
});

const pagedJobs = Array.from({ length: 25 }, (_, index) => ({
  ...located(String(500 + index), index < 12 ? "Perth, Australia" : "Sydney, Australia"),
  title: `Internship ${index + 1}`,
}));

it("switches between distinct pages of 12 roles locally and keeps saved jobs", async () => {
  const user = userEvent.setup();
  const fetch = requests().mockResolvedValueOnce(snapshot(pagedJobs));
  render(<App />);
  await screen.findByRole("navigation", { name: "Results pages" });
  expect(button("Previous page").hasAttribute("disabled")).toBe(true);
  expect(screen.getAllByRole("article")).toHaveLength(12);
  button("Page 2").focus();
  await user.keyboard("{Enter}");
  expect(button("Page 2").getAttribute("aria-current")).toBe("page");
  expect(screen.getAllByText(/^Internship \d+$/).map((el) => el.textContent?.trim())).toEqual(
    pagedJobs.slice(12, 24).map((job) => job.title),
  );
  await user.click(button("Next page"));
  expect(screen.getByText("Internship 25")).toBeTruthy();
  expect(button("Next page").hasAttribute("disabled")).toBe(true);
  await user.click(button("Save"));
  await user.click(button("Save role"));
  await user.click(button("Previous page"));
  expect(button("Page 2").getAttribute("aria-current")).toBe("page");
  await user.selectOptions(screen.getByLabelText("Go to page"), "3");
  expect(button("Saved")).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("resets on sorting or filtering and hides the controls for a single page", async () => {
  const user = userEvent.setup();
  requests().mockResolvedValueOnce(snapshot([stripe, ...pagedJobs]));
  render(<App />);
  await user.click(await screen.findByRole("button", { name: "Page 2" }));
  await user.selectOptions(screen.getByLabelText("Country"), "Australia");
  expect(button("Page 1").getAttribute("aria-current")).toBe("page");
  await user.click(button("Page 2"));
  await user.selectOptions(screen.getByLabelText("Sort results"), "closing");
  expect(button("Page 1").getAttribute("aria-current")).toBe("page");
  await user.click(button("Page 3"));
  expect(screen.getByDisplayValue("Australia")).toBeTruthy();
  expect(screen.getByDisplayValue("Closing soon")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("City or location"), { target: { value: "Perth" } });
  expect(screen.getAllByRole("article")).toHaveLength(12);
  expect(screen.queryByRole("navigation", { name: "Results pages" })).toBeNull();
  expect(screen.queryByLabelText("Go to page")).toBeNull();
});

it("jumps across gaps and clamps to the last remaining page after a shorter refresh", async () => {
  const user = userEvent.setup();
  const many = Array.from({ length: 120 }, (_, i) => located(String(700 + i), "Sydney, Australia"));
  requests()
    .mockResolvedValueOnce(snapshot(many, 1))
    .mockResolvedValueOnce(snapshot(pagedJobs.slice(0, 13)));
  render(<App />);
  await user.selectOptions(await screen.findByLabelText("Go to page"), "6");
  expect(button("Page 6").getAttribute("aria-current")).toBe("page");
  expect(button("Page 1")).toBeTruthy();
  expect(button("Page 10")).toBeTruthy();
  await user.click(button("Reload listings"));
  await screen.findByText("Internship 13");
  expect(button("Page 2").getAttribute("aria-current")).toBe("page");
  expect(screen.getAllByRole("article")).toHaveLength(1);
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
  expect(screen.getByText("No matching roles")).toBeTruthy();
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
  await user.click(button("Save role"));
  expect(JSON.parse(localStorage.getItem(key) ?? "{}").roles).toEqual([
    expect.objectContaining({
      text: role.excerpt,
      skills: ["Python"],
      source: { location: role.location, url: role.url },
    }),
  ]);
});

const graduate: Opening = {
  ...located("126", "Sydney, NSW, Australia"),
  title: "Graduate Software Developer",
  excerpt: "Write code in Python.",
  careerType: "graduate",
};
const mixed: Opening[] = [
  stripe,
  located("125", "Sydney, NSW, Australia"),
  graduate,
  {
    ...located("127", "Melbourne, VIC, Australia"),
    title: "Service Desk Agent",
    careerType: "entry",
  },
  {
    ...located("128", "Sydney, NSW, Australia"),
    title: "Systems Engineer",
    careerType: "oneYear",
    excerpt: "1+ years of networking experience.",
  },
];

it("opens Australia with existing records and retains a reviewed graduate role after reload", async () => {
  const user = userEvent.setup();
  const original = {
    id: "manual",
    company: "Local",
    title: "Prior role",
    text: "Research",
    skills: [],
  };
  localStorage.setItem(key, JSON.stringify({ version: 1, roles: [original], evidence: [] }));
  window.history.replaceState(null, "", "#discover/australia");
  requests().mockImplementation(async () => snapshot(mixed));
  const { unmount } = render(<App />);
  await screen.findByRole("heading", { name: "4 roles" });
  expect(screen.getByDisplayValue("Australia")).toBe(screen.getByLabelText("Country"));
  expect(screen.queryByText(stripe.location)).toBeNull();
  await user.click(button("Graduate"));
  expect(screen.getByRole("heading", { name: "1 role" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "View posting" }).getAttribute("href")).toBe(
    graduate.url,
  );
  await user.click(button("Save"));
  await user.click(button("Save role"));
  expect(button("Saved")).toBeTruthy();
  expect(button("Graduate").getAttribute("aria-pressed")).toBe("true");
  const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
  expect(stored.roles).toHaveLength(2);
  expect(stored.roles).toContainEqual(original);
  expect(stored.roles).toContainEqual(
    expect.objectContaining({
      title: graduate.title,
      skills: ["Python"],
      source: { url: graduate.url, location: graduate.location },
    }),
  );
  unmount();
  render(<App />);
  await screen.findByRole("heading", { name: "4 roles" });
  await user.click(button("Saved"));
  expect(window.location.hash).toBe("#internships");
  expect(screen.getByRole("heading", { name: "Your roles" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Original posting" }).getAttribute("href")).toBe(
    graduate.url,
  );
});

it("keeps role types separate and switches between worldwide and Australian discovery", async () => {
  const user = userEvent.setup();
  requests().mockImplementation(async () => snapshot(mixed));
  window.history.replaceState(null, "", "#discover");
  render(<App />);
  await screen.findByRole("heading", { name: "5 roles" });
  window.history.replaceState(null, "", "#discover/australia");
  fireEvent(window, new HashChangeEvent("hashchange"));
  await screen.findByRole("heading", { name: "4 roles" });
  expect(button("All roles").textContent).toMatch(/4$/);
  for (const [name, role] of [
    ["Internships", mixed[1]],
    ["Graduate", graduate],
    ["1+ year", mixed[4]],
    ["Entry level", mixed[3]],
  ] as const) {
    await user.click(button(name));
    expect(button(name).getAttribute("aria-pressed")).toBe("true");
    expect(button(name).textContent).toMatch(/1$/);
    if (name === "1+ year") {
      expect(screen.getByText("1+ year experience")).toBeTruthy();
      expect(screen.getByText(/at least one year of experience/)).toBeTruthy();
    }
    expect(screen.getByRole("link", { name: "View posting" }).getAttribute("href")).toBe(role.url);
  }
  await user.type(screen.getByLabelText("City or location"), "Sydney");
  expect(screen.getByRole("heading", { name: "No matching roles" })).toBeTruthy();
  expect(button("All roles").textContent).toMatch(/3$/);
  expect(button("Entry level").textContent).toMatch(/0$/);
  await user.click(button("All role types · 3 roles"));
  expect(button("All roles").getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByDisplayValue("Sydney")).toBeTruthy();
  expect(screen.getByDisplayValue("Australia")).toBeTruthy();
  expect(screen.getAllByRole("article")).toHaveLength(3);
  await user.click(button("Discover"));
  await screen.findByRole("heading", { name: "5 roles" });
  expect(window.location.hash).toBe("#discover");
  expect(screen.getByDisplayValue("Worldwide")).toBeTruthy();
});

it("shows only additions for this search, independent of employer dates and saved searches", async () => {
  const user = userEvent.setup();
  const now = Date.now();
  const jobs = [
    {
      ...located("101", "Belrose, NSW, Australia"),
      publishedAt: new Date(now - 10000).toISOString(),
    },
    { ...located("102", "Sydney, Australia"), title: "Python intern" },
    { ...located("103", "Sydney, Australia"), deadline: new Date(now - 1000).toISOString() },
    located("104", "Boston, MA, United States"),
  ];
  const content: Feed = {
    version: 1,
    checkedAt: new Date(now).toISOString(),
    boards: ["stripe"],
    jobs,
    changes: {
      since: new Date(now - 86400000).toISOString(),
      added: ["stripe:102", "stripe:103", "stripe:104"],
    },
  };
  const mock = requests().mockResolvedValueOnce(Response.json(content));
  render(<App />);
  await screen.findByText(/2 roles added since/);
  await user.click(button("Australia 2"));
  expect(screen.getByText(/1 role added since/)).toBeTruthy();
  await user.type(screen.getByLabelText("City or location"), "Sydney");
  expect(screen.getByRole("heading", { name: "2 roles" })).toBeTruthy();
  await user.click(button("Show additions only"));
  expect(screen.getByRole("heading", { name: "1 role" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Python intern" })).toBeTruthy();
  expect(screen.queryByText("Finance Intern")).toBeNull();
  await user.click(button("Past 7 days"));
  expect(screen.getByText("No additions match these filters")).toBeTruthy();
  await user.click(button("Include earlier listings"));
  expect(screen.getByRole("link", { name: "Finance Intern" })).toBeTruthy();
  await user.click(button("Clear filters"));
  expect(screen.getByRole("heading", { name: "3 roles" })).toBeTruthy();
  expect(localStorage.getItem(key)).toBeNull();
  expect(mock).toHaveBeenCalledTimes(1);
});

it("keeps the list visible on a weekly check with no additions", async () => {
  const base = await snapshot().json();
  const changes = { since: new Date(Date.now() - 3600000).toISOString(), added: [] };
  requests().mockResolvedValueOnce(Response.json({ ...base, changes }));
  render(<App />);
  await screen.findByText(/0 roles added since/);
  expect(button("Show additions only").hasAttribute("disabled")).toBe(true);
  expect(screen.getByRole("heading", { name: "1 role" })).toBeTruthy();
});
