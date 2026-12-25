import type { Feed, Opening } from "./boards";
import { mentions, type Role, skills } from "./model";

const day = 86_400_000;
export const staleAfter = 8 * day;
export const hideAfter = 14 * day;
export const defaults = {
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

export function draftFor(job: Opening): Role {
  const text = job.excerpt || job.title;
  const found = mentions(text);
  return {
    id: postingId(job),
    company: job.company,
    title: job.title,
    text,
    skills: skills.filter((skill) => found[skill]),
    source: { url: job.url, location: job.location },
  };
}

// Only assign a country for location labels that we recognize. A remote
// position is not automatically available to applicants in every country.
const markets: Record<string, RegExp> = {
  "United States":
    /\b(united states|usa|u\.s\.?a?\b|us|san francisco|new york|boston|seattle|austin|palo alto|menlo park|mountain view|los angeles|sunnyvale|atlanta|bellevue|chicago|san diego|san jose|denver|washington|texas|california|massachusetts|virginia|florida|colorado|arizona|pittsburgh)\b|,\s?(?:AL|AK|AZ|AR|CA|CO|CT|DC|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i,
  Australia:
    /\b(australia|au|sydney|melbourne|brisbane|perth|adelaide|canberra|hobart|gold coast|queensland|new south wales|nsw|victoria, au)\b/i,
  Canada:
    /\b(canada|toronto|montr[eé]al|vancouver,? (?:bc|british columbia)|ottawa|kitchener|waterloo|calgary|longueuil|ontario|qu[eé]bec)\b/i,
  China: /\b(china|beijing|shanghai|shenzhen)\b/i,
  France: /\b(france|paris)\b/i,
  Germany: /\b(germany|berlin|munich|frankfurt)\b/i,
  "Hong Kong": /\bhong kong\b/i,
  India: /\b(india|bengaluru|bangalore|delhi|hyderabad|mumbai|gurugram|gurgaon|pune)\b/i,
  Ireland: /\b(ireland|dublin)\b/i,
  Israel: /\b(israel|tel aviv)\b/i,
  Japan: /\b(japan|tokyo)\b/i,
  Mexico: /\bmexico\b/i,
  Netherlands: /\b(netherlands|amsterdam)\b/i,
  "New Zealand": /\b(new zealand|auckland|wellington)\b/i,
  Poland: /\b(poland|warsaw|krak[oó]w)\b/i,
  Portugal: /\b(portugal|lisbon)\b/i,
  Romania: /\b(romania|bucharest)\b/i,
  Serbia: /\b(serbia|belgrade)\b/i,
  Singapore: /\bsingapore\b/i,
  Spain: /\b(spain|madrid|barcelona)\b/i,
  Switzerland: /\b(switzerland|z[uü]rich|lausanne)\b/i,
  Taiwan: /\b(taiwan|taipei)\b/i,
  "United Kingdom": /\b(united kingdom|london|uk|england|scotland|wales|edinburgh|manchester)\b/i,
};
export function matchesCountry(location: string, country: string): boolean {
  if (country === "focus")
    return matchesCountry(location, "United States") || matchesCountry(location, "Australia");
  if (!Object.hasOwn(markets, country)) return false;
  return location.split(/[;•]/).some((part) => {
    const label = part.replace(
      /,\s*(ON|QC|AB|BC|MB|NB|NL|NS|NT|NU|PE|SK|YT),\s*CA\b/gi,
      ", Canada",
    );
    // WA is also Western Australia. New South Wales is distinct from Wales.
    if (
      country === "United States" &&
      markets.Australia.test(label) &&
      !/\b(us|usa|united states)\b/i.test(label)
    )
      return false;
    return markets[country].test(label.replace(/New South Wales/gi, "NSW"));
  });
}

export function countryOptions(jobs: Opening[], selected: string): string[] {
  return Object.keys(markets).filter(
    (country) =>
      country === selected ||
      country === "United States" ||
      country === "Australia" ||
      jobs.some((j) => matchesCountry(j.location, country)),
  );
}

export function visibleOpenings(feed: Feed, filters: Filters, now: number) {
  if (now - Date.parse(feed.checkedAt) >= hideAfter) return [];
  const terms = filters.query.toLowerCase().trim().split(/\s+/);
  const location = filters.location.trim().toLowerCase();
  const result = feed.jobs.filter((job) => {
    if (job.deadline && Date.parse(job.deadline) <= now) return false;
    if (filters.recent && (!job.publishedAt || Date.parse(job.publishedAt) < now - 7 * day))
      return false;
    if (filters.remote && !/\bremote\b/i.test(job.location)) return false;
    if (filters.country && !matchesCountry(job.location, filters.country)) return false;
    if (!job.location.toLowerCase().includes(location)) return false;
    if (filters.skill && !draftFor(job).skills.some((s) => s === filters.skill)) return false;
    const haystack = [job.company, job.title, job.location, job.excerpt].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });

  if (filters.order === "closing") {
    const closing = (j: Opening) => (j.deadline ? Date.parse(j.deadline) : Infinity);
    result.sort((a, b) => closing(a) - closing(b));
  }
  return result;
}
