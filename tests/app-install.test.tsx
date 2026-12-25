import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { InstallApp } from "../src/InstallApp";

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
  Reflect.deleteProperty(navigator, "standalone");
  window.history.replaceState(null, "", "/");
});

const button = (name: string) => screen.getByRole("button", { name });
const guide = () => screen.getByRole("dialog");

it("explains each device's install steps without changing the current page", async () => {
  window.history.replaceState(null, "", "#plan");
  const user = userEvent.setup();
  render(<InstallApp />);
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.click(button("Install app"));
  expect(screen.getByRole("heading", { name: "Install Overlap" })).toBeTruthy();
  for (const [device, instructions] of [
    ["iPhone / iPad", /Safari.*Add to Home Screen/is],
    ["Android", /Chrome/i],
    ["Computer", /Edge/i],
  ] as const) {
    await user.click(button(device));
    expect(screen.getByRole("button", { pressed: true })).toBe(button(device));
    expect(guide().textContent).toMatch(instructions);
  }
  await user.click(button("Close installation guide"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(window.location.hash).toBe("#plan");
});

it("opens a direct install link and returns to Discover on close", async () => {
  window.history.replaceState(null, "", "#install");
  const user = userEvent.setup();
  render(<InstallApp />);
  expect(guide()).toBeTruthy();
  await user.click(button("Close installation guide"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(window.location.hash).toBe("#discover");
});

it.each(["dismissed", "accepted"])("uses the native prompt once when %s", async (outcome) => {
  const user = userEvent.setup();
  render(<InstallApp />);
  let choose!: (choice: { outcome: string }) => void;
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: new Promise<{ outcome: string }>((resolve) => {
      choose = resolve;
    }),
  });
  fireEvent(window, event);
  expect(event.defaultPrevented).toBe(true);
  await user.click(button("Install app"));
  expect(event.prompt).not.toHaveBeenCalled();
  await user.click(button("Install Overlap"));
  expect(event.prompt).toHaveBeenCalledTimes(1);
  expect(guide()).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Install Overlap" })).toBeNull();
  await act(async () => choose({ outcome }));
  if (outcome === "dismissed") {
    expect(screen.queryByRole("button", { name: "Install Overlap" })).toBeNull();
    await user.click(button("Android"));
    expect(guide().textContent).toMatch(/Chrome/i);
  } else {
    expect(screen.queryByRole("dialog")).toBeNull();
  }
});

it("hides the install action when installation finishes through the browser menu", () => {
  render(<InstallApp />);
  expect(button("Install app")).toBeTruthy();
  fireEvent(window, new Event("appinstalled"));
  expect(screen.queryByRole("button", { name: "Install app" })).toBeNull();
});

it.each(["iOS", "display mode"])("hides the install action in standalone mode (%s)", (mode) => {
  if (mode === "iOS") {
    Object.defineProperty(navigator, "standalone", { configurable: true, value: true });
  } else {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(display-mode: standalone)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  }
  const { unmount } = render(<InstallApp />);
  expect(screen.queryByRole("button", { name: "Install app" })).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.documentElement.hasAttribute("data-standalone")).toBe(true);
  unmount();
  expect(document.documentElement.hasAttribute("data-standalone")).toBe(false);
});
