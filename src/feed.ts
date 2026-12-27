import type { Feed, Opening } from "./boards";
import { australia, australianOffice, locationMatches, metroAreas } from "./locations";
import { findSkills } from "./searchSkills";
import { localDate, mentions, type Role, skills, trackingFor } from "./model";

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
  "Hong Kong": /\bhong kong\b/i,
  Iceland: /\b(iceland|reykjav[ií]k)\b/i,
  India: /\b(india|bengaluru|bangalore|delhi|hyderabad|mumbai|gurugram|gurgaon|pune|gift city)\b/i,
  Ireland: /\b(ireland|dublin)\b/i,
  Israel: /\b(israel|tel aviv)\b/i,
  Japan: /\b(japan|tokyo)\b/i,
  Mexico: /\bmexico\b/i,
  Netherlands: /\b(netherlands|amsterdam)\b/i,
  "New Zealand": /\b(new zealand|auckland|wellington)\b/i,
  Poland: /\b(poland|warsaw|krak[oó]w)\b/i,
  Portugal: /\b(portugal|lisbon)\b/i,
  Qatar: /\b(qatar|doha)\b/i,
  Romania: /\b(romania|bucharest)\b/i,
  Serbia: /\b(serbia|belgrade)\b/i,
  Singapore: /\bsingapore\b/i,
  "South Korea": /\b(south korea|seoul)\b/i,
  Spain: /\b(spain|madrid|barcelona)\b/i,
  Switzerland: /\b(switzerland|z[uü]rich|lausanne)\b/i,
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

// Openings are immutable for the lifetime of one validated snapshot.
const searchable = new WeakMap<Opening, string>();
function searchableText(job: Opening) {
  const cached = searchable.get(job);
  if (cached !== undefined) return cached;
  const text = [
    job.company,
    job.title,
    job.location,
    ...metroAreas(job.location),
    job.excerpt,
    ...openingSkills(job),
  ]
    .join(" ")
    .toLowerCase();
  searchable.set(job, text);
  return text;
}

export function visibleOpenings(feed: Feed, filters: Filters, now: number) {
  if (now - Date.parse(feed.checkedAt) >= hideAfter) return [];
  const terms = filters.query.toLowerCase().trim().split(/\s+/);
  const location = filters.location.trim().toLowerCase();
  const result = feed.jobs.filter((job) => {
    if (job.deadline && Date.parse(job.deadline) <= now) return false;
    if (filters.recent && (!job.publishedAt || Date.parse(job.publishedAt) < now - 7 * day))
      return false;
    if (filters.careerType && (job.careerType ?? "internship") !== filters.careerType) return false;
    if (filters.remote && !/\bremote\b/i.test(job.location)) return false;
    if (filters.country && !matchesCountry(job.location, filters.country)) return false;
    if (!locationMatches(job.location, location)) return false;
    if (filters.skill && !openingSkills(job).includes(filters.skill)) return false;
    if (!filters.query.trim()) return true;
    const haystack = searchableText(job);
    return terms.every((term) => haystack.includes(term));
  });

  if (filters.order === "closing") {
    const closing = (j: Opening) => (j.deadline ? Date.parse(j.deadline) : Infinity);
    result.sort((a, b) => closing(a) - closing(b));
  }
  return result;
}

// Only suggest changes with actual results. Never remove a filter silently.
export function alternatives(feed: Feed, filters: Filters, now: number) {
  const options: { label: string; patch: Partial<Filters> }[] = [];
  if (filters.careerType) options.push({ label: "All role types", patch: { careerType: "" } });
  if (filters.skill) options.push({ label: `Remove ${filters.skill}`, patch: { skill: "" } });
  if (filters.location) options.push({ label: "Any city", patch: { location: "" } });
  if (filters.country) options.push({ label: "All countries", patch: { country: "" } });
  if (filters.recent) options.push({ label: "All posting dates", patch: { recent: false } });
  if (filters.remote) options.push({ label: "Include on-site", patch: { remote: false } });
  if (filters.query) options.push({ label: "Clear keyword", patch: { query: "" } });
  return options
    .map((option) => ({
      ...option,
      count: visibleOpenings(feed, { ...filters, ...option.patch }, now).length,
    }))
    .filter((option) => option.count > 0)
    .slice(0, 3);
}
