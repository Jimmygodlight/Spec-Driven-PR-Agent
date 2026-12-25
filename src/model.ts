export const skills = ["SQL", "Python", "Excel", "React"] as const;
export type Skill = (typeof skills)[number];

export type Role = {
  id: string;
  company: string;
  title: string;
  text: string;
  skills: Skill[];
  source?: { url: string; location: string };
};

export type Evidence = {
  skill: Skill;
  did: string;
  check: string;
  ai: string;
  url: string;
};

export type Workspace = { version: 1; roles: Role[]; evidence: Evidence[] };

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
    return "An internship with this company and title already exists.";
  }
  return "";
}
