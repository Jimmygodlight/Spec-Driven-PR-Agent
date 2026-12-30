import { it, expect } from "vitest";
import { announcements, intakeYears, programs } from "../src/programs";
const date = Date.parse("2026-12-30T05:00:00Z");
it("separates the program year from eligibility, closing dates and graduation", () => {
  for (const title of [
    "Undergrad Software Engineering Intern (Grad Year: Spring 2028)",
    "Intern, class of 2028",
    "Developer Intern – graduation in 2028",
    "Data Internship (2028 grads only)",
    "2025 Winter Intern",
    "2026 Cloud Graduate Program",
    "Intern #120288",
    "Data Intern deadline: Sep 15, 2027",
  ]) {
    expect(intakeYears(title, date), title).toEqual([]);
  }
  expect(intakeYears("Summer 2027 Internship for Class of 2028", date)).toEqual([2027]);
  expect(intakeYears("2028 Graduate Program", date)).toEqual([2028]);
  expect(intakeYears("2027/28 Vacationer Program", date)).toEqual([2027, 2028]);
  expect(intakeYears("Graduate Program 2027–2028", date)).toEqual([2027, 2028]);
  expect(intakeYears("2027/28 Internship", Date.parse("2028-01-01"))).toEqual([2028]);
});
it("keeps dated employer notices separate and removes them by the editorial cutoff", () => {
  const current = announcements(date);
  expect(current).toEqual(programs);
  expect(new Set(current.map((x) => x.company + x.title)).size).toBe(current.length);
  for (const program of programs) {
    const link = new URL(program.url);
    expect(link.protocol).toBe("https:");
    expect(link.username + link.password + link.search).toBe("");
    expect(announcements(Date.parse(program.retire))).not.toContain(program);
  }
  expect(
    current.some(
      (p) => p.region.includes("Australia") && p.years.includes(2028) && p.stage === "Announced",
    ),
  ).toBe(true);
  expect(current.some((p) => p.region === "United States" && p.years.includes(2027))).toBe(true);
  expect(current.some((p) => p.stage === "Interest only")).toBe(true);
  expect(announcements(Date.parse("2030-01-01"))).toHaveLength(0);
});
