import { expect, it } from "vitest";
import type { Opening } from "../src/boards";
import { breakdown, byMatch, jobField, matchedSkills } from "../src/explore";

function job(title: string, excerpt = "", company = "Sigma"): Opening {
  return {
    title,
    excerpt,
    company,
    id: title,
    board: "stripe",
    location: "Sydney, Australia",
    publishedAt: null,
    deadline: null,
    url: "https://example.org/job",
  };
}

it.each([
  ["Junior Software Developer", "Software engineering"],
  ["Graduate Mechatronics Engineer - Robotics", "Hardware & engineering"],
  ["Data Center IT Operations Technician, Data Center Operations", "IT & cloud"],
  ["Machine Learning Engineer Graduate (Trust and Safety Engineering)", "Data & AI"],
  ["Graduate Engineer | IT, OT & Cybersecurity", "Cybersecurity"],
  ["AI Product Manager Intern (TikTok Live-Revenue)", "Product & project"],
  ["UX Quantitative Research", "Design & UX"],
  ["Paid trainee at the sustainability committee", "Other"],
  ["Make it happen", "Other"],
  ["Level 1 Support Engineer", "IT & cloud"],
  ["ICT Support Officer - Warrnambool", "IT & cloud"],
  ["Tech Support Engineer", "IT & cloud"],
  ["L1 Support Engineer (Adelaide)", "IT & cloud"],
  ["Graduate Innovation & Technology Consultant", "IT & cloud"],
  ["JUNIOR REPORTING ENGINEER | PERTH | OIL & GAS", "Data & AI"],
  ["Customer Support Associate", "Other"],
  ["Graduate Civil Engineer", "Hardware & engineering"],
])("estimates one field from the title %s", (title, expected) => {
  expect(jobField(job(title, "Write software and train AI models."))).toBe(expected);
});

it("counts each posting once per mentioned skill, and one time per company and field", () => {
  const jobs = [
    job("Software engineer", "Use SQL, Python and SQL."),
    job("Software developer", "NoSQL and Python."),
    job("AI intern", "Excel and Excel.", "Alpha"),
  ];
  expect(breakdown(jobs, "skill")).toEqual([
    { name: "Python", count: 2 },
    { name: "Excel", count: 1 },
    { name: "SQL", count: 1 },
  ]);
  expect(breakdown(jobs, "company")).toEqual([
    { name: "Sigma", count: 2 },
    { name: "Alpha", count: 1 },
  ]);
  expect(breakdown(jobs, "field")).toEqual([
    { name: "Software engineering", count: 2 },
    { name: "Data & AI", count: 1 },
  ]);
  expect(breakdown([], "field")).toEqual([]);
});

it("sorts by distinct matches without changing the feed, breaking ties or dropping jobs", () => {
  const noMatch = job("SQL intern", "NoSQL.");
  const first = job("Analyst", "Use Python.");
  const second = job("Analyst II", "Use SQL and SQL.");
  const top = job("Consultant", "Use SQL, Python and Excel.");
  const jobs = [noMatch, first, second, top];
  const skills = ["Python", "Python", "SQL"] as const;
  expect(matchedSkills(first, skills)).toEqual(["Python"]);
  expect(matchedSkills(noMatch, skills)).toEqual([]);
  expect(byMatch(jobs, skills)).toEqual([top, first, second, noMatch]);
  expect(byMatch(jobs, [])).toEqual([noMatch, first, second, top]);
  expect(jobs).toEqual([noMatch, first, second, top]);
});
