export const skills = ["SQL", "Python", "Excel", "React"] as const;
export type Skill = (typeof skills)[number];

// The collector's pattern table is checked against this list of approved skill names.
export const profileSkills = [
  ...skills,
  "AWS",
  "Azure",
  "C++",
  "C#",
  "Cybersecurity",
  "Docker",
  "Git",
  "Java",
  "JavaScript",
  "Kubernetes",
  "Linux",
  "Machine learning",
  "Power BI",
  "Tableau",
  "TypeScript",
] as const;

export function isProfile(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= profileSkills.length &&
    [...value].every((name) => profileSkills.includes(name)) &&
    new Set(value).size === value.length
  );
}

export const stages = ["Saved", "Applied", "Interview", "Offer", "Closed"] as const;
export type Stage = (typeof stages)[number];
export const eligibilityOptions = ["Consider", "Unsure", "Exclude"] as const;

export type Tracking = {
  stage: Stage;
  deadline: string;
  eligibility: (typeof eligibilityOptions)[number];
  notes: string;
  history: { stage: Stage; date: string }[];
};

export type Role = {
  id: string;
  company: string;
  title: string;
  text: string;
  skills: Skill[];
  source?: { url: string; location: string };
  tracking?: Tracking;
};

export type Evidence = {
  skill: Skill;
  did: string;
  check: string;
  ai: string;
  url: string;
};

export type Workspace = { roles: Role[]; evidence: Evidence[] } & (
  | { version: 1; profile?: never }
  | { version: 2; profile: string[] }
);

export function trackingFor(role: Role): Tracking {
  return (
    role.tracking ?? {
      stage: "Saved",
      deadline: "",
      eligibility: "Consider",
      notes: "",
      history: [],
    }
  );
}

// Deadlines are calendar days. Formatting UTC midnight could select a different local day.
export function localDate(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${month}-${day}`;
}

export function calendarDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000"))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function trackingError(fields: Record<keyof Omit<Tracking, "history">, unknown>) {
  if (!stages.some((stage) => stage === fields.stage)) return "Choose an application stage.";
  if (!eligibilityOptions.some((choice) => choice === fields.eligibility))
    return "Choose an eligibility setting.";
  if (fields.deadline !== "" && !calendarDay(fields.deadline)) return "Enter a valid closing date.";
  if (typeof fields.notes !== "string" || fields.notes.length > 4000)
    return "Use up to 4,000 characters for notes.";
  return "";
}

export function emptyWorkspace(): Workspace {
  return { version: 1, roles: [], evidence: [] };
}

// Match identifiers and quoted text using the same Unicode word boundaries.
export function skillToken(skill: Skill) {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${skill}(?![\\p{L}\\p{N}_])`, "iu");
}

export function mentions(text: string): Partial<Record<Skill, string>> {
  const excerpts = text.split(/[\r\n\u2028\u2029]+|(?<=[.!?])\s+/u);
  const found: Partial<Record<Skill, string>> = {};
  for (const skill of skills) {
    const token = skillToken(skill);
    const excerpt = excerpts.find((part) => token.test(part));
    if (excerpt) found[skill] = excerpt.trim();
  }
  return found;
}

export function validUrl(url: string): boolean {
  if (!/^https:\/\/[^/]/i.test(url) || /[\s\\]/u.test(url)) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" && !!parsed.hostname && !parsed.username && !parsed.password
    );
  } catch {
    return false;
  }
}

export function roleKey({ company, title, id, source }: Role): string {
  // Boards can publish separate postings for the same title in different cities.
  if (source) return id;
  const normalize = (value: string) => value.trim().replace(/\s+/gu, " ").toLowerCase();
  return JSON.stringify([normalize(company), normalize(title)]);
}

export function roleError(role: Role, others: Role[]): string {
  const company = role.company.trim();
  const title = role.title.trim();
  const text = role.text.trim();
  if (!company || company.length > 100) return "Enter a company name between 1 and 100 characters.";
  if (!title || title.length > 100) return "Enter a title between 1 and 100 characters.";
  if (!text || text.length > 12000) return "Enter posting text between 1 and 12,000 characters.";
  const key = roleKey(role);
  if (others.some((other) => other.id !== role.id && roleKey(other) === key)) {
    return "A role with this company and title already exists.";
  }
  return "";
}
