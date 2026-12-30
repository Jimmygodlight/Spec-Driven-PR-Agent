import type { Feed, Opening } from "./boards";
import { eligibility } from "./eligibility";
import { isTechRole, jobField, matchedSkills } from "./explore";
import { postingId, roleSearch, type SearchRule, visibleOpenings } from "./feed";
import { type Criteria, type SavedSearch, rightsLabels } from "./model";

const week = 7 * 86400000;
export function closesSoon(job: Opening, now: number) {
  if (!job.deadline) return false;
  const ms = Date.parse(job.deadline) - now;
  return ms > 0 && ms <= week;
}

export function deadlineLabel(deadline: string, now: number) {
  const ms = Date.parse(deadline) - now;
  if (ms <= 0) return "Closed";
  if (ms < 60000) return "Under 1 min left";
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes} min left`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} hr left`;
  return `${Math.floor(hours / 24)} days left`;
}

const cache = new WeakMap<Opening, ReturnType<typeof eligibility>>();
export function rightsFor(job: Opening) {
  const prior = cache.get(job);
  if (prior) return prior;
  const detail = eligibility(job.excerpt);
  cache.set(job, detail);
  return detail;
}

export function effective(input: Criteria, profile: string[]) {
  const search = roleSearch(input);
  const order =
    (input.order === "match" && !profile.length) ||
    (input.order === "title" && !search.query.trim())
      ? "auto"
      : input.order;
  return {
    ...input,
    ...search,
    order:
      order === "auto"
        ? input.soon
          ? "closing"
          : search.query.trim()
            ? "title"
            : "latest"
        : order,
  };
}

// The list, the counters and alert comparisons share the same restrictions.
export function scopeRules(filters: Criteria, profile: string[], now: number) {
  const rules: SearchRule[] = [];
  if (filters.company)
    rules.push({
      label: "Any company",
      patch: { company: "" },
      matches: (job) => job.company === filters.company,
    });
  if (filters.field)
    rules.push({
      label: "Any field",
      patch: { field: "" },
      matches: (job) => jobField(job) === filters.field,
    });
  if (filters.matchesOnly)
    rules.push({
      label: "Turn off My matches",
      patch: { matchesOnly: false },
      matches: (job) => matchedSkills(job, profile).length > 0,
    });
  if (filters.techOnly)
    rules.push({ label: "Include other fields", patch: { techOnly: false }, matches: isTechRole });
  if (filters.soon)
    rules.push({
      label: "Any closing date",
      patch: { soon: false },
      matches: (job) => closesSoon(job, now),
    });
  if (filters.rights)
    rules.push({
      label: "All work rights",
      patch: { rights: "" },
      matches: (job) => rightsFor(job).kind === filters.rights,
    });
  return rules;
}

export function inScope(feed: Feed, filters: Criteria, profile: string[], now: number): Feed {
  const rules = scopeRules(filters, profile, now);
  if (!rules.length) return feed;
  return { ...feed, jobs: feed.jobs.filter((job) => rules.every((rule) => rule.matches(job))) };
}

export function matchesFor(feed: Feed, input: Criteria, profile: string[], now: number) {
  const filters = effective(input, profile);
  return visibleOpenings(inScope(feed, filters, profile, now), filters, now);
}

export function capture(
  filters: Criteria,
  feed: Feed,
  jobs: Opening[],
  last?: SavedSearch,
): SavedSearch {
  // Keep older identifiers so a board recovering after an outage does not send duplicate alerts.
  const ids = new Set(jobs.map(postingId));
  for (const id of last?.seen ?? []) {
    if (ids.size === 5000) break;
    ids.add(id);
  }
  return { filters, checkedAt: feed.checkedAt, seen: [...ids] };
}

export function unread(search: SavedSearch, feed: Feed, jobs: Opening[]) {
  if (feed.checkedAt < search.checkedAt) return new Set<string>();
  const prior = new Set(search.seen);
  return new Set(jobs.map(postingId).filter((id) => !prior.has(id)));
}

export const types = {
  "": "All roles",
  internship: "Internships",
  graduate: "Graduate",
  entry: "Entry level",
  oneYear: "1+ year",
};
export function describe(f: Criteria) {
  return (
    [
      f.query.trim(),
      f.location.trim(),
      f.country === "focus" ? "U.S. + Australia" : f.country,
      f.careerType && types[f.careerType as keyof typeof types],
      f.company,
      f.field,
      f.skill,
      f.techOnly && "Tech roles",
      f.rights && rightsLabels[f.rights as keyof typeof rightsLabels],
      f.matchesOnly && "My matches",
      f.soon && "Closing in 7 days",
      f.remote && "Remote",
      f.recent && "Past 7 days",
    ]
      .filter(Boolean)
      .join(" · ") || "All roles worldwide"
  );
}
