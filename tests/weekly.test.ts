import { it, expect } from "vitest";
import { nextCheck } from "../src/weekly";

it.each([
  ["2026-12-30T09:00Z", "2027-01-03T21:00Z", "4 Jan"],
  ["2027-01-03T20:50Z", "2027-01-03T21:00Z", "4 Jan"],
  ["2027-01-03T21:00Z", "2027-01-10T21:00Z", "11 Jan"],
  // The Australian autumn and spring clock changes happen on the intervening Sunday.
  ["2027-03-28T21:10Z", "2027-04-04T22:00Z", "5 Apr"],
  ["2027-09-26T22:10Z", "2027-10-03T21:00Z", "4 Oct"],
])("changes to waiting at Sydney Monday 08:00 after %s", (checked, due, date) => {
  const before = nextCheck(checked, Date.parse(due) - 1);
  expect(before).toContain(date);
  expect(before).toContain("8 am Sydney time");
  expect(nextCheck(checked, Date.parse(due))).toContain("Awaiting");
  expect(nextCheck(checked, Date.parse(due) + 8 * 86400000)).toContain("Awaiting");
});
