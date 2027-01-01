import type { Feed, Opening } from "./boards";
import { australia, australianOffice, locationMatches, metroAreas } from "./locations";
import { findSkills } from "./searchSkills";
import { type Criteria, localDate, mentions, type Role, skills, trackingFor } from "./model";

const day = 86_400_000;
export const staleAfter = 8 * day;
export const hideAfter = 14 * day;
export const defaults = {
  careerType: "",
  query: "",
  location: "",
  country: "",
  skill: "",
  recent: false,
  remote: false,
  order: "latest",
};
export type Filters = typeof defaults;

export function postingId(job: Opening) {
  return `posting:${job.board}:${job.id}`;
}

const skillCache = new WeakMap<Opening, string[]>();
export function openingSkills(job: Opening) {
  const cached = skillCache.get(job);
  if (cached) return cached;
  const names = findSkills(job.excerpt).map(({ name }) => name);
  skillCache.set(job, names);
  return names;
}

export function draftFor(job: Opening): Role {
  const text = job.excerpt || job.title;
  const found = mentions(text);
  const role: Role = {
    id: postingId(job),
    company: job.company,
    title: job.title,
    text,
    skills: skills.filter((skill) => found[skill] && openingSkills(job).includes(skill)),
    source: { url: job.url, location: job.location },
  };
  if (job.deadline)
    role.tracking = { ...trackingFor(role), deadline: localDate(new Date(job.deadline)) };
  return role;
}

// Only assign a country for location labels that we recognize. A remote
// position is not automatically available to applicants in every country.
const markets: Record<string, RegExp> = {
  "United States":
    /\b(united states|usa|u\.s\.?a?\b|us|san francisco|new york|boston|seattle|austin|palo alto|menlo park|mountain view|los angeles|sunnyvale|atlanta|bellevue|chicago|san diego|san jose|denver|washington|texas|california|massachusetts|virginia|florida|colorado|arizona|pittsburgh)\b|,\s?(?:AL|AK|AZ|AR|CA|CO|CT|DC|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i,
  Australia: australia,
  Belgium: /\b(belgium|brussels|ghent)\b/i,
  Brazil: /\b(brazil|s[aã]o paulo)\b/i,
  Canada:
    /\b(canada|toronto|montr[eé]al|vancouver,? (?:bc|british columbia)|ottawa|kitchener|waterloo|calgary|longueuil|ontario|qu[eé]bec)\b/i,
  China: /\b(china|beijing|shanghai|shenzhen)\b/i,
  Denmark: /\b(denmark|aarhus|copenhagen)\b/i,
  France: /\b(france|paris)\b/i,
  Germany: /\b(germany|berlin|munich|frankfurt)\b/i,
  Greece: /\bgreece\b/i,
  "Hong Kong": /\bhong kong\b/i,
  Hungary: /\b(hungary|budapest)\b/i,
  Iceland: /\b(iceland|reykjav[ií]k)\b/i,
  India: /\b(india|bengaluru|bangalore|delhi|hyderabad|mumbai|gurugram|gurgaon|pune|gift city)\b/i,
  Ireland: /\b(ireland|dublin)\b/i,
  Israel: /\b(israel|tel aviv)\b/i,
  Italy: /\bitaly\b/i,
  Japan: /\b(japan|tokyo)\b/i,
  Mexico: /\bmexico\b/i,
  Netherlands: /\b(netherlands|amsterdam)\b/i,
  "New Zealand": /\b(new zealand|auckland|wellington)\b/i,
  Philippines: /\b(philippines|metro manila)\b/i,
  Poland: /\b(poland|warsaw|krak[oó]w)\b/i,
  Portugal: /\b(portugal|lisbon)\b/i,
  Qatar: /\b(qatar|doha)\b/i,
  Romania: /\b(romania|bucharest)\b/i,
  "Saudi Arabia": /\b(saudi arabia|riyadh)\b/i,
  Serbia: /\b(serbia|belgrade)\b/i,
  Singapore: /\bsingapore\b/i,
  "South Korea": /\b(south korea|seoul)\b/i,
  Spain: /\b(spain|madrid|barcelona)\b/i,
  Switzerland: /\b(switzerland|z[uü]rich|lausanne)\b/i,
  Thailand: /\b(thailand|bangkok)\b/i,
  Taiwan: /\b(taiwan|taipei)\b/i,
  "United Arab Emirates": /\b(united arab emirates|dubai|abu dhabi|uae)\b/i,
  "United Kingdom": /\b(united kingdom|london|uk|england|scotland|wales|edinburgh|manchester)\b/i,
};
export function matchesCountry(location: string, country: string): boolean {
  if (country === "focus")
    return matchesCountry(location, "United States") || matchesCountry(location, "Australia");
  if (!Object.hasOwn(markets, country)) return false;
  return location.split(/[;•]/).some((part) => {
    const isAU = australianOffice(part);
    if (country === "Australia") return isAU;
    const label = part.replace(
      /,\s*(ON|QC|AB|BC|MB|NB|NL|NS|NT|NU|PE|SK|YT),\s*CA\b/gi,
      ", Canada",
    );
    // WA is also Western Australia. New South Wales is distinct from Wales.
    if (
      country === "United States" &&
      isAU &&
      !/\b(us|usa|united states|florida|fl)\b/i.test(label)
    )
      return false;
    if (country === "United Kingdom" && /\b(London,? ON|Ontario|Canada)\b/i.test(label))
      return false;
    return markets[country].test(label.replace(/New South Wales/gi, "NSW"));
  });
}

export function countryOptions(jobs: Opening[], selected: string): string[] {
  // Many positions share an office. Normalize each distinct location only once per country.
  const locations = Array.from(new Set(jobs.map((job) => job.location)));
  return Object.keys(markets).filter(
    (country) =>
      country === selected ||
      country === "United States" ||
      country === "Australia" ||
      locations.some((location) => matchesCountry(location, country)),
  );
}

// Keep the raw input editable. Interpret a single explicit career stage as
// the corresponding tab so missing words in an excerpt cannot hide a role.
export function roleSearch({ query, careerType }: Pick<Filters, "query" | "careerType">) {
  const stages = new Set<string>();
  const keywords = query.replace(
    /(?<!\S)(?:entry[\s-]+level|(?:new\s+)?grad(?:uate)?s?|intern(?:ship)?s?)(?=\s|$)/gi,
    (phrase) => {
      stages.add(
        /^entry/i.test(phrase) ? "entry" : /^intern/i.test(phrase) ? "internship" : "graduate",
      );
      return " ";
    },
  );
  if (stages.size !== 1) return { query, careerType };
  return {
    careerType: [...stages][0],
    query: keywords
      .replace(/(?<!\S)(?:jobs?|roles?|in)(?=\s|$)/gi, " ")
      .trim()
      .replace(/\s+/g, " "),
  };
}

// Fixed patterns only. A keyword such as AI must not match "emails", or Git
// match "digital". Keep partial matches for ordinary words and company names.
const technicalTerms = new Map([
  ["ai", /\b(?:ai|artificial intelligence)\b/],
  ["ml", /\b(?:ml|machine[ -]learning)\b/],
  ["cybersecurity", /\b(?:cyber[ -]?security|information security|infosec)\b/],
  ...["sql", "git", "java", "ui", "ux", "qa", "bi", "aws", "hr", "sre"].map(
    (name): [string, RegExp] => [name, new RegExp(`\\b${name}\\b`)],
  ),
]);

// Software titles can be phrased very differently. Never infer a software role
// from the company, a degree requirement, or a list of teams someone works with.
const otherDeveloper =
  /\b(?:(?:business|property|land|real[ -]estate|curriculum)[ -]+developers?|developer[ -]+(?:relations|advoca\w*|evangeli\w*|marketing))\b/i;
function softwareTitle(title: string) {
  return (
    /\b(?:swe|sde|software(?:\/ml)?[ -]+(?:engineer(?:s|ing)?|development|intern(?:ship)?|graduate))\b/i.test(
      title,
    ) ||
    /\b(?:(?:front|back)[ -]?end|full[ -]?stack|web|ios|android|mobile)(?:[ -]+infra(?:structure)?)?[ -]+engineer(?:s|ing)?\b/i.test(
      title,
    ) ||
    (/\b(?:developers?|programmers?)\b/i.test(title) && !otherDeveloper.test(title))
  );
}

type Keyword = { term: string; softwareRole: boolean };

function keywords(query: string): Keyword[] {
  const text = query
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\bcyber[ -]+security\b/g, "cybersecurity")
    .replace(/\bengineering\b/g, "engineer")
    .replace(/\bsoftware-(?=development|engineer|developer|programmer)/g, "software ");
  // Treat “software engineer” as one role, without expanding the word
  // “engineer” on its own or requiring a programmer to have both words.
  const tokens = text.match(
    /software[ -]+(?:development(?:[ -]+engineers?)?|engineers?|developers?|programmers?)(?= |$)|\S+/g,
  );
  const literal = otherDeveloper.test(text);
  return [...new Set(tokens)].map((term) => ({
    term,
    softwareRole:
      /^(?:swe|sde)$/.test(term) ||
      (!literal && /^(?:developers?|programmers?)$/.test(term)) ||
      term.startsWith("software "),
  }));
}

function indexText(raw: string, title = "") {
  return {
    raw,
    lower: raw.toLowerCase(),
    software: !!title && softwareTitle(title),
  };
}

function findTerm({ raw, lower }: ReturnType<typeof indexText>, term: string) {
  const pattern = technicalTerms.get(term);
  if (term === "it" || pattern) {
    // The pronoun "it" is common in posting prose.
    const match = pattern
      ? pattern.exec(lower)
      : (/\bIT\b/.exec(raw) ??
        /\b(?:information technology|it (?:support|systems|operations|services|technician))\b/i.exec(
          raw,
        ));
    return match && { start: match.index, end: match.index + match[0].length };
  }
  const start = lower.indexOf(term);
  return start < 0 ? null : { start, end: start + term.length };
}

// Plain “software” is also a keyword. An explicit role like “SWE” matches
// titles only. Keep literal title hits above related titles and excerpt hits.
function matchWeight(text: ReturnType<typeof indexText>, { term, softwareRole }: Keyword) {
  if (softwareRole && !text.software) return 0;
  if (findTerm(text, term)) return 2;
  return softwareRole || (term === "software" && text.software) ? 1 : 0;
}

function listingText(job: Opening) {
  return [
    job.company,
    job.title,
    job.location,
    ...metroAreas(job.location),
    ...openingSkills(job),
  ].join("\n");
}

// Openings are immutable for the lifetime of one validated snapshot.
const searchable = new WeakMap<Opening, ReturnType<typeof indexText>>();
function searchableText(job: Opening) {
  const cached = searchable.get(job);
  if (cached) return cached;
  const entry = indexText(`${listingText(job)}\n${job.excerpt}`, job.title);
  searchable.set(job, entry);
  return entry;
}

// Give the student the employer's wording when the collapsed card would
// otherwise offer no clue why a keyword matched. Never generate a claim.
export function excerptMatch(job: Opening, query: string) {
  const terms = keywords(query);
  if (!terms.length) return;
  const card = indexText(listingText(job), job.title);
  const term = terms.find((word) => !matchWeight(card, word))?.term;
  if (!term) return;
  const text = job.excerpt.trim().replace(/\s+/g, " ");
  const hit = findTerm(indexText(text), term);
  if (!hit) return;
  const { start, end } = hit;
  const left = start > 55 ? text.lastIndexOf(" ", start - 42) : -1;
  const right = end + 95 < text.length ? text.indexOf(" ", end + 72) : -1;
  return {
    before: (left < 0 ? "" : "…") + text.slice(left + 1, start),
    match: text.slice(start, end),
    after: right < 0 ? text.slice(end) : `${text.slice(end, right)}…`,
  };
}

// The same rules filter listings and identify exactly what would need to
// change to find a match. Expired jobs and stale snapshots are never options.
export type SearchRule = {
  label: string;
  patch: Partial<Criteria>;
  matches: (job: Opening) => boolean;
};

function listingRules(filters: Filters, now: number) {
  const { query, careerType } = roleSearch(filters);
  const terms = keywords(query);
  const location = filters.location.trim().toLowerCase();
  const rules: SearchRule[] = [];
  if (careerType)
    rules.push({
      label: "All role types",
      patch: { careerType: "" },
      matches: (job) => (job.careerType ?? "internship") === careerType,
    });
  if (filters.skill)
    rules.push({
      label: `Remove ${filters.skill}`,
      patch: { skill: "" },
      matches: (job) => openingSkills(job).includes(filters.skill),
    });
  if (location)
    rules.push({
      label: "Any city",
      patch: { location: "" },
      matches: (job) => locationMatches(job.location, location),
    });
  if (filters.country)
    rules.push({
      label: "All countries",
      patch: { country: "" },
      matches: (job) => matchesCountry(job.location, filters.country),
    });
  if (filters.recent)
    rules.push({
      label: "All posting dates",
      patch: { recent: false },
      matches: (job) => !!job.publishedAt && Date.parse(job.publishedAt) >= now - 7 * day,
    });
  if (filters.remote)
    rules.push({
      label: "Include on-site",
      patch: { remote: false },
      matches: (job) => /\bremote\b/i.test(job.location),
    });
  if (terms.length)
    rules.push({
      label: "Clear keyword",
      patch: { query: "" },
      matches: (job) => {
        const text = searchableText(job);
        return terms.every((term) => matchWeight(text, term));
      },
    });
  return { terms, rules };
}

function available(job: Opening, now: number) {
  return !job.deadline || Date.parse(job.deadline) > now;
}

export function visibleOpenings(feed: Feed, filters: Filters, now: number) {
  if (now - Date.parse(feed.checkedAt) >= hideAfter) return [];
  const { terms, rules } = listingRules(filters, now);
  const result = feed.jobs.filter(
    (job) => available(job, now) && rules.every((rule) => rule.matches(job)),
  );

  if (filters.order === "title" && terms.length) {
    return result
      .map((job) => {
        const title = indexText(job.title, job.title);
        return {
          job,
          hits: terms.reduce((sum, term) => sum + matchWeight(title, term), 0),
        };
      })
      .sort((a, b) => b.hits - a.hits)
      .map(({ job }) => job);
  }
  if (filters.order === "closing") {
    const closing = (j: Opening) => (j.deadline ? Date.parse(j.deadline) : Infinity);
    result.sort((a, b) => closing(a) - closing(b));
  }
  return result;
}

// Offer the smallest change first. If no single change works, count pairs
// of blocking filters in one pass instead of running every pair of searches.
export function alternatives(feed: Feed, filters: Filters, now: number, scope: SearchRule[] = []) {
  if (now - Date.parse(feed.checkedAt) >= hideAfter) return [];
  const rules = [...listingRules(filters, now).rules, ...scope];
  const counts = new Map<string, { label: string; patch: Partial<Criteria>; count: number }>();
  let limit = 2;
  for (const job of feed.jobs) {
    if (!available(job, now)) continue;
    const blocked = rules.filter((rule) => !rule.matches(job));
    if (blocked.length === 0) return [];
    if (blocked.length > limit) continue;
    if (blocked.length < limit) {
      counts.clear();
      limit = blocked.length;
    }
    const label = blocked.map((rule) => rule.label).join(" + ");
    const existing = counts.get(label);
    if (existing) existing.count++;
    else
      counts.set(label, { label, patch: { ...blocked[0].patch, ...blocked[1]?.patch }, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 3);
}
