import { it, expect } from "vitest";
import { announcements, intakeYears, programs } from "../src/programs";
const date = Date.parse("2027-01-02T01:00:00+11:00");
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
    "Engineering Intern – applications close 4 February 2027",
    "Analyst Intern – applications close on 1st March 2027",
    "Summer Intern (closing date: 10/03/2027)",
    "Intern – posted 2027-01-01",
    "Developer internship (graduating between December 2027 and June 2028)",
    "Data Intern (graduation date: Dec 2027 – June 2028)",
    "IT Intern (2027/28 graduates only)",
  ]) {
    expect(intakeYears(title, date), title).toEqual([]);
  }
  expect(intakeYears("Summer 2027 Internship for Class of 2028", date)).toEqual([2027]);
  expect(intakeYears("2028 Graduate Program", date)).toEqual([2028]);
  expect(intakeYears("2027/28 Vacationer Program", date)).toEqual([2027, 2028]);
  expect(intakeYears("Graduate Program 2027–2028", date)).toEqual([2027, 2028]);
  expect(intakeYears("2028 Digital Graduate Program – apply by 31 March 2027", date)).toEqual([2028]);
  expect(intakeYears("Summer 2027 Internship – graduating May 2028", date)).toEqual([2027]);
  expect(intakeYears("2028 Graduate Program – applications open February 2027", date)).toEqual([2028]);
});
it("keeps the second intake year through the December and January rollover", () => {
  const title = "2027/28 Internship";
  expect(intakeYears(title, Date.parse("2027-11-30T23:59:59Z"))).toEqual([2027, 2028]);
  for (const now of ["2027-12-01", "2027-12-31T23:59:59Z", "2028-01-01"]) {
    expect(intakeYears(title, Date.parse(now))).toEqual([2028]);
    expect(intakeYears("2027 Cloud Graduate Program", Date.parse(now))).toEqual([]);
  }
  expect(intakeYears(title, Date.parse("2029-01-01"))).toEqual([]);
  expect(intakeYears("2027 Software Engineer Intern", date)).toEqual([2027]);
});
it("keeps dated employer notices separate and removes them by the editorial cutoff", () => {
  const current = announcements(date);
  expect(current).toEqual(programs);
  expect(new Set(current.map((x) => x.company + x.title)).size).toBe(current.length);
  for (const program of programs) {
    const link = new URL(program.url);
    expect(link.protocol).toBe("https:");
    expect(link.username + link.password + link.search + link.hash).toBe("");
    expect(new Date(program.retire).toISOString().slice(0, 10)).toBe(program.retire);
    expect(announcements(Date.parse(program.retire) - 1)).toContain(program);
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
