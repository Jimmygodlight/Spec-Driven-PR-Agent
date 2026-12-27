import type { profileSkills } from "./model";

// These are discovery filters. The four planner exercises keep their own rules.
// A match is evidence that a term occurs, never a judgement about eligibility.
const terms = {
  SQL: "SQL",
  Python: "Python(?:3(?:\\.\\d+)?)?",
  Excel:
    "(?<!to )(?<!you )(?<!can )(?<!will )(?<!who )(?<!that )Excel(?! (?:at|in|as|when|by|within)\\b)",
  React:
    "React(?:\\.?js)?(?! (?:to(?! (?:build|create|develop|design|implement)\\b)|quickly|rapidly|appropriately)\\b)",
  AWS: "AWS|Amazon Web Services",
  Azure: "(?:Microsoft )?Azure",
  "C++": "C\\+\\+",
  "C#": "C#",
  Cybersecurity: "cyber[ -]?security|information security|infosec",
  Docker: "Docker",
  Git: "Git",
  Java: "Java",
  JavaScript: "JavaScript",
  Kubernetes: "Kubernetes|K8s",
  Linux: "Linux",
  "Machine learning": "machine[- ]learning|ML",
  "Power BI": "Power ?BI",
  Tableau: "Tableau",
  TypeScript: "TypeScript",
} satisfies Record<(typeof profileSkills)[number], string>;
export type SearchSkill = keyof typeof terms;
export const searchSkills = Object.keys(terms) as SearchSkill[];
const patterns = searchSkills.map((name) => ({
  name,
  pattern: new RegExp(`(?<![\\p{L}\\p{N}_])(?:${terms[name]})(?![\\p{L}\\p{N}_])`, "iu"),
}));

export function findSkills(text: string) {
  const hits: { name: SearchSkill; start: number; end: number }[] = [];
  for (const { name, pattern } of patterns) {
    const found = pattern.exec(text);
    if (found) hits.push({ name, start: found.index, end: found.index + found[0].length });
  }
  return hits;
}
