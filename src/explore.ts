import type { Opening } from "./boards";
import { openingSkills } from "./feed";

// Employers don't supply a common field. Use one title-based estimate per job,
// preferring specific functions over incidental terms such as "engineering".
const fields: [string, RegExp][] = [
  [
    "Cybersecurity",
    /\b(?:cyber(?: ?security)?|infosec|security (?:engineer(?:ing)?|analyst|risk)|(?:information|enterprise) security)\b/i,
  ],
  [
    "Design & UX",
    /\b(?:UX|UI|user experience|designer|(?:product|content|visual|industrial|level) design|design technologist|animator)\b/i,
  ],
  [
    "Product & project",
    /\b(?:product|project|program) manage(?:r|ment)\b|\bproduct (?:intern(?:ship)?|owner)\b/i,
  ],
  [
    "Software engineering",
    /\b(?:software|programmer|(?:front|back) ?end|full ?stack|developer|iOS|android|systems? development|QA|tester|SWE)\b/i,
  ],
  [
    "Data & AI",
    /\b(?:AI|ML|NLP|(?:deep|machine) learning|artificial intelligence|computer vision|data (?:scien(?:ce|tist)|analyst|engineer(?:ing)?)|analytics|reporting engineer|business intelligence|LLM|foundation models?)\b/i,
  ],
  [
    "Hardware & engineering",
    /\b(?:hardware|FPGA|neuroengineer|robot optics|construction manager)\b/i,
  ],
  ["Business & operations", /\b(?:supply chain|human resources|HR intern|process improvement)\b/i],
  ["IT & cloud", /\bIT\b/],
  [
    "IT & cloud",
    /\b(?:IT (?:support|systems|operations|technician|intern)|M365|HPC|SRE|AWS|data ?cent(?:er|re)|devops|site reliability|service desk|help ?desk|(?:desktop|technical|tech|ict|l1|level 1) support|technology consultant|information (?:systems|technology)|network(?:ing)?|telecom(?:s|munications)|cloud|infrastructure|systems? admin|digital technology|systems? architecture|corporate systems)\b/i,
  ],
  [
    "Finance & trading",
    /\b(?:financ(?:e|ial)|account(?:ing|ant)|quantitative|trad(?:er|ing)|treasury|capital markets|tax|FP&A|invest(?:ment|or)|audit|(?:market|payment) risk)\b/i,
  ],
  [
    "Sales & marketing",
    /\b(?:sales|marketing|SDR|communications|business development|customer acquisition|partnerships?)\b/i,
  ],
  ["Research", /\b(?:research(?:er)?|scientist|science|quantum|economics)\b/i],
  [
    "Hardware & engineering",
    /\b(?:engineer(?:ing)?|silicon|semiconductor|robotics|mechanical|electrical|ASIC|manufacturing)\b/i,
  ],
  [
    "Business & operations",
    /\b(?:business|operations|procurement|strateg(?:y|ist)|area manager|consultant|recruiter|people partner|legal|compliance|regulatory|policy|sourcing)\b/i,
  ],
];

export function jobField(job: Opening): string {
  const title = job.title.replace(/[-_]/g, " ");
  return fields.find(([, pattern]) => pattern.test(title))?.[0] ?? "Other";
}

const techFields = new Set(["Software engineering", "Data & AI", "Cybersecurity", "IT & cloud"]);
export function isTechRole(job: Opening) {
  return techFields.has(jobField(job));
}

export function breakdown(jobs: Opening[], kind: "field" | "company" | "skill") {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    const names =
      kind === "skill" ? openingSkills(job) : [kind === "field" ? jobField(job) : job.company];
    for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return Array.from(counts, ([name, count]) => ({ name, count })).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"),
  );
}

export function matchedSkills(job: Opening, skills: readonly string[]): string[] {
  return openingSkills(job).filter((skill) => skills.includes(skill));
}

export function byMatch(jobs: Opening[], skills: readonly string[]): Opening[] {
  // Stable sorting keeps the existing order for ties and leaves the feed untouched.
  return jobs
    .map((job) => ({ job, count: matchedSkills(job, skills).length }))
    .sort((a, b) => b.count - a.count)
    .map(({ job }) => job);
}
