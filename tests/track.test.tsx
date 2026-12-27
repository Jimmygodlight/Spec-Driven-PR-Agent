import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import App from "../src/App";
import { localDate, type Role } from "../src/model";

const key = "overlap:v1";
const role: Role = {
  id: "legacy",
  title: "Cloud Intern",
  company: "Lab",
  text: "Use SQL",
  skills: ["SQL"],
};
function start(roles: Role[]) {
  localStorage.setItem(key, JSON.stringify({ version: 1, roles, evidence: [] }));
  return render(<App />);
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });

beforeAll(() => {
  if (typeof HTMLDialogElement.prototype.showModal === "function") return;
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  return () => {
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  };
});

beforeEach(() => window.history.replaceState(null, "", "#internships"));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

it("tracks stage changes after reload and excludes applied roles from planning", async () => {
  const user = userEvent.setup();
  const { unmount } = start([role]);
  expect(screen.getByText("No deadline listed")).toBeTruthy();
  await user.selectOptions(screen.getByLabelText(/Stage for Lab/), "Applied");
  await user.click(button("Plan"));
  expect(screen.getByText("No roles to plan for yet")).toBeTruthy();
  await user.click(button("Review roles"));
  unmount();
  render(<App />);
  expect(screen.getByDisplayValue("Applied")).toBeTruthy();
  await user.click(button("Details & notes"));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText("Applied")).toBeTruthy();
  expect(dialog.getByRole("time").getAttribute("datetime")).toBe(localDate());
  await user.click(button("Cancel"));
  await user.selectOptions(screen.getByLabelText(/Stage for Lab/), "Saved");
  await user.click(button("Plan"));
  expect(screen.getByText("Why SQL?")).toBeTruthy();
});

it("saves a deadline, eligibility and searchable notes and shows the review queue", async () => {
  const user = userEvent.setup();
  const { unmount } = start([role, { ...role, id: "two", company: "Studio" }]);
  const lab = within(screen.getByRole("article", { name: /Lab/ }));
  await user.click(lab.getByRole("button", { name: "Details & notes" }));
  fireEvent.change(screen.getByLabelText("Application deadline"), {
    target: { value: localDate() },
  });
  await user.selectOptions(screen.getByLabelText("Eligibility"), "Unsure");
  await user.type(screen.getByLabelText("Application notes"), "Check requirements");
  await user.click(button("Save details"));
  unmount();
  render(<App />);
  expect(screen.getByText("Due today")).toBeTruthy();
  expect(screen.getAllByRole("article")[0].textContent).toContain("Studio");
  await user.selectOptions(screen.getByLabelText("Sort my roles"), "deadline");
  expect(screen.getAllByRole("article")[0].textContent).toContain("Lab");
  await user.click(button(/Needs review/));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByText("Check requirements")).toBeTruthy();
  await user.click(button(/All roles/));
  fireEvent.change(screen.getByLabelText("Search my roles"), { target: { value: "requirements" } });
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await user.click(button("Details & notes"));
  expect(screen.getByDisplayValue("Unsure")).toBeTruthy();
  await user.clear(screen.getByLabelText("Application notes"));
  await user.click(button("Cancel"));
  expect(screen.getByText("Check requirements")).toBeTruthy();
});

it("keeps example stages separate from a student's work", async () => {
  const user = userEvent.setup();
  start([role]);
  const saved = localStorage.getItem(key);
  await user.click(button("Example"));
  await user.selectOptions(screen.getByLabelText(/Stage for Mica Labs/), "Interview");
  await user.click(button(/^Interview /));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await user.click(button("My search"));
  expect(screen.getByDisplayValue("Saved")).toBeTruthy();
  expect(localStorage.getItem(key)).toBe(saved);
});

const stripeLink = "https://stripe.com/jobs/search?gh_jid=1";

it("keeps an approved posting link usable in the tracker and editor", async () => {
  const user = userEvent.setup();
  start([{ ...role, id: "posting:stripe:1", source: { url: stripeLink, location: "Sydney" } }]);
  const link = screen.getByRole("link", { name: /Original posting/ });
  expect(link.getAttribute("href")).toBe(stripeLink);
  expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  await user.click(button("Edit"));
  expect(screen.getByRole("link", { name: /Full posting/ }).getAttribute("href")).toBe(stripeLink);
});

it.each(["posting:stripe:2", "posting:figma:1", "manual", "posting:stripe:1:other"])(
  "disables unrelated posting links for %s without changing saved metadata",
  async (id) => {
    const user = userEvent.setup();
    start([{ ...role, id, source: { url: stripeLink, location: "Sydney" } }]);
    const original = localStorage.getItem(key);
    expect(screen.getByText("Sydney")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Original posting/ })).toBeNull();
    await user.click(button("Edit"));
    expect(screen.queryByRole("link", { name: /Full posting/ })).toBeNull();
    expect(screen.getByText(/posting link unavailable/i)).toBeTruthy();
    expect(localStorage.getItem(key)).toBe(original);
  },
);

it("warns before restoring an unverified posting link and keeps notes and personal evidence", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("My search"));
  await user.click(button("Backup"));
  const data = {
    version: 2,
    roles: [
      {
        ...role,
        id: "posting:stripe:2",
        source: { url: stripeLink, location: "Sydney" },
        tracking: {
          stage: "Saved",
          deadline: "",
          eligibility: "Consider",
          notes: "Ask about placement dates",
          history: [],
        },
      },
    ],
    profile: [],
    evidence: [
      { skill: "SQL", did: "Report", check: "Count", ai: "", url: "https://example.org/work" },
    ],
  };
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const file = { name: "backup.json", size: bytes.length, arrayBuffer: async () => bytes.buffer };
  fireEvent.change(screen.getByLabelText("Backup file"), { target: { files: [file] } });
  await screen.findByRole("button", { name: "Confirm restore" });
  expect(screen.getByText(/posting link unavailable/i)).toBeTruthy();
  expect(localStorage.getItem(key)).toBeNull();
  await user.click(button("Confirm restore"));
  await user.click(button("Done"));
  expect(screen.getByText("Ask about placement dates")).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Original posting/ })).toBeNull();
  await user.click(button("Evidence"));
  const sample = screen.getByRole("link", { name: /Open work sample/ });
  expect(sample.getAttribute("href")).toBe(data.evidence[0].url);
  expect(sample.getAttribute("rel")).toBe("noopener noreferrer");
});
