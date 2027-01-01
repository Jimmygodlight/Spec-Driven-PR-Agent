import {
  ArrowDown,
  Bell,
  Clock3,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { employers, listingKey, type Feed, type Opening } from "./boards";
import { nextCheck } from "./weekly";
import {
  alternatives,
  countryOptions,
  defaults,
  draftFor,
  excerptMatch,
  matchesCountry,
  openingSkills,
  hideAfter,
  postingId,
  staleAfter,
  visibleOpenings,
} from "./feed";
import {
  searchSchema,
  rightsLabels,
  searchKey,
  type SavedSearch,
  trackingFor,
  type Role,
} from "./model";
import { Explore, RoleTag } from "./SearchTools";
import { byMatch, matchedSkills } from "./explore";
import { loadListings } from "./offlineFeed";
import { searchSkills } from "./searchSkills";
import { metroAreas } from "./locations";
import { portablePlanner as localFile } from "./InstallApp";
import { Watchlist } from "./Watchlist";
import {
  closesSoon,
  deadlineLabel,
  effective,
  inScope,
  matchesFor,
  rightsFor,
  scopeRules,
  types,
  unread,
} from "./savedSearches";
import "./discover.css";
import { Companies, Upcoming, ExploreLinks, type Section } from "./DirectoryView";
import "./watch.css";

const pageSize = 12;
const searchDefaults = searchSchema;
type SearchRoute = "world" | "australia";
export type SearchMemory = Partial<
  Record<
    SearchRoute,
    { filters: typeof searchDefaults; page: number; onlyNew: boolean; additions: boolean }
  >
>;
const headerDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const cutoff = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: "h23",
  timeZone: "UTC",
});
const totalBoards = Object.keys(employers).length;

function useListings() {
  const [feed, setFeed] = useState<Feed>();
  const [loading, setLoading] = useState(!localFile);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(() => !localFile && navigator.onLine === false);
  const [now, setNow] = useState(Date.now);
  const [generation, setGeneration] = useState(0);
  const reload = () => setGeneration((n) => n + 1);

  useEffect(() => {
    if (localFile) return;
    // Expire deadlines even when students leave a tab open between checks.
    const tick = window.setInterval(() => setNow(Date.now()), 60_000);
    const timer = window.setInterval(() => setGeneration((n) => n + 1), 6 * 3_600_000);
    const wake = () => {
      if (document.visibilityState === "visible") {
        setOffline(navigator.onLine === false);
        setNow(Date.now());
        setGeneration((n) => n + 1);
      }
    };
    const disconnect = () => setOffline(true);
    const reconnect = () => {
      setOffline(false);
      setGeneration((n) => n + 1);
    };
    window.addEventListener("offline", disconnect);
    window.addEventListener("online", reconnect);
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(timer);
      clearInterval(tick);
      window.removeEventListener("offline", disconnect);
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  useEffect(() => {
    if (localFile) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    let active = true;
    setLoading(true);
    setFailed(false);
    async function refresh() {
      try {
        const { feed: next, fallback } = await loadListings(
          controller.signal,
          generation > 0,
          offline,
        );
        if (active) {
          if (next) setFeed((last) => (last && last.checkedAt > next.checkedAt ? last : next));
          setFailed(fallback);
          setNow(Date.now());
        }
      } catch {
        if (active) setFailed(true);
      } finally {
        clearTimeout(timeout);
        if (active) setLoading(false);
      }
    }
    void refresh();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [generation, offline]);
  // Also wake on exact boundaries between the regular minute ticks.
  useEffect(() => {
    if (!feed) return;
    let next = Date.parse(feed.checkedAt) + hideAfter;
    if (next <= now) return;
    for (const job of feed.jobs) {
      if (!job.deadline) continue;
      const end = Date.parse(job.deadline);
      const start = end - 7 * 86400000;
      if (start > now) next = Math.min(next, start);
      else if (end > now) next = Math.min(next, end);
    }
    const ms = next - Date.now();
    if (ms > 60000) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(1, ms));
    return () => clearTimeout(timer);
  }, [feed, now]);
  return { feed, loading, failed, offline, now, reload };
}

function Illustration() {
  return (
    <svg viewBox="0 0 300 160" className="finder-art" fill="none" aria-hidden="true">
      <g stroke="#74c8a3" opacity=".55" strokeDasharray="3 6">
        <ellipse cx="170" cy="86" rx="150" ry="41" transform="rotate(-17 170 86)" />
        <ellipse cx="142" cy="74" rx="135" ry="52" transform="rotate(24 142 74)" />
      </g>
      <g stroke="#092e27" strokeWidth="2.3" strokeLinejoin="round">
        <rect
          x="64"
          y="41"
          width="97"
          height="99"
          rx="10"
          fill="#69c19b"
          transform="rotate(-12 64 41)"
        />
        <g transform="rotate(8 150 82)">
          <rect x="101" y="18" width="104" height="122" rx="10" fill="#efffdf" />
          <rect x="114" y="32" width="31" height="28" rx="5" fill="#a5eacc" />
          <path
            d="M154 41h36m-36 10h27m-65 25h69m-69 13h53m-53 13h69m-69 13h37"
            strokeLinecap="round"
            strokeWidth="4"
          />
        </g>
        <path d="m212 106 37 28a7 7 0 0 1-10 11l-34-30Z" fill="#ddff82" />
        <circle cx="195" cy="87" r="39" fill="#6eb594" />
        <circle cx="195" cy="84" r="39" fill="#daff80" />
        <circle cx="195" cy="84" r="30" fill="#164f44" />
        <path d="m180 85 10 10 20-22" stroke="#dfff8c" strokeWidth="6" strokeLinecap="round" />
      </g>
      <path
        d="m241 19 3 11 11 3-11 3-3 11-3-11-11-3 11-3ZM47 70l2 8 8 2-8 2-2 8-2-8-8-2 8-2Z"
        fill="#dcff91"
      />
      <circle cx="54" cy="119" r="4" fill="#84dcbb" />
      <circle cx="268" cy="99" r="4" fill="#dcff91" />
    </svg>
  );
}

type Actions = {
  review: (draft: Role) => void;
  showSaved: (id: string) => void;
};
function Listing({
  job,
  query,
  review,
  showSaved,
  saved,
  now,
  isNew,
  added,
  profile,
}: Actions & {
  job: Opening;
  now: number;
  isNew: boolean;
  added?: boolean;
  query: string;
  saved?: Role;
  profile: string[];
}) {
  const matches = matchedSkills(job, profile);
  const snippet = excerptMatch(job, query);
  const rights = rightsFor(job);

  const color = job.company.charCodeAt(0) % 5;
  const metros = metroAreas(job.location);
  return (
    <article className="opening">
      <span aria-hidden="true" className={`company-tile tone-${color}`}>
        {job.company[0]}
      </span>
      <div className="position">
        <div className="company-line">
          {isNew ? (
            <span className="new-flag">New match</span>
          ) : (
            added && <span className="added-flag">Added this update</span>
          )}
          <b>{job.company}</b>
          <RoleTag job={job} />
          {job.board === "employmenthero" && <span className="via">via Employment Hero</span>}
          {job.board === "prosple" && <span className="via">via Prosple</span>}
          {matches.length > 0 && (
            <span className="match-count">
              <Sparkles />
              {matches.length} matching {matches.length === 1 ? "skill" : "skills"}
            </span>
          )}
          {job.publishedAt && (
            <time dateTime={job.publishedAt}>
              Posted {headerDate.format(Date.parse(job.publishedAt))}
            </time>
          )}
        </div>
        <h2>
          <a href={job.url} target="_blank" rel="noopener noreferrer">
            {job.title} <ArrowUpRight />
          </a>
        </h2>
        <div className="opening-facts">
          <span className="place">
            <MapPin />
            {job.location}
          </span>
          {metros.length > 0 && (
            <span className="metro-tag">{metros.map((city) => `Greater ${city}`).join(" · ")}</span>
          )}
          {openingSkills(job).map((s) => (
            <span key={s} className={matches.includes(s) ? "chip skill-hit" : "chip"}>
              {s}
            </span>
          ))}
          {job.deadline && (
            <time
              className={closesSoon(job, now) ? "closing imminent" : "closing"}
              dateTime={job.deadline}
            >
              {closesSoon(job, now) && <b>{deadlineLabel(job.deadline, now)} · </b>}
              Closes {cutoff.format(Date.parse(job.deadline))} UTC
            </time>
          )}
        </div>
        {rights.quote && (
          <details className="rights-quote">
            <summary>
              {rightsLabels[rights.kind]} <ChevronDown />
            </summary>
            <p>“{rights.quote}”</p>
          </details>
        )}
        {snippet && (
          <p className="match-excerpt">
            {snippet.before}
            <mark>{snippet.match}</mark>
            {snippet.after}
          </p>
        )}
        <details>
          <summary>
            Posting excerpt <ChevronDown />
          </summary>
          <p>{job.excerpt}</p>
        </details>
      </div>
      <div className="listing-actions">
        <a className="btn" href={job.url} target="_blank" rel="noopener noreferrer">
          View posting <ArrowUpRight />
        </a>
        <button
          type="button"
          className={saved ? "btn light saved" : "btn light"}
          onClick={() => (saved ? showSaved(saved.id) : review(draftFor(job)))}
        >
          {saved ? (
            <>
              <BookmarkCheck />
              {trackingFor(saved).stage}
            </>
          ) : (
            <>
              <Bookmark />
              Save
            </>
          )}
        </button>
      </div>
    </article>
  );
}

function ResultPages({
  page,
  total,
  goTo,
}: {
  page: number;
  total: number;
  goTo: (number: number) => void;
}) {
  // Keep seven slots at most, including the first and last page and any gaps.
  const start = Math.max(1, Math.min(page - 3, total - 6));
  return (
    <nav aria-label="Results pages" className="result-pages">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => goTo(page - 1)}
      >
        <ChevronLeft />
      </button>
      {Array.from({ length: Math.min(7, total) }, (_, i) => {
        if ((i === 1 && start > 1) || (i === 5 && start + 6 < total)) {
          return (
            <span key={i === 1 ? "before" : "after"} aria-hidden="true">
              …
            </span>
          );
        }
        const number = i === 0 ? 1 : i === 6 ? total : start + i;
        return (
          <button
            type="button"
            key={number}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            onClick={() => goTo(number)}
          >
            {number}
          </button>
        );
      })}
      <button
        type="button"
        aria-label="Next page"
        disabled={page === total}
        onClick={() => goTo(page + 1)}
      >
        <ChevronRight />
      </button>
    </nav>
  );
}

export function Discover({
  section,
  memory,
  route,
  roles,
  review,
  showSaved,
  profile,
  watches,
  updateWatches,
  saveSkills,
}: Actions & {
  section?: Section;
  memory: RefObject<SearchMemory>;
  route: SearchRoute;
  roles: Role[];
  watches: SavedSearch[];
  updateWatches: (watches: SavedSearch[]) => string;
  profile: string[];
  saveSkills: (skills: string[]) => string;
}) {
  const { feed, loading, failed, offline, now, reload } = useListings();
  const reset = {
    ...searchDefaults,
    order: profile.length ? "match" : "auto",
  };
  const [input, setFilters] = useState(() => {
    const last = memory.current[route]?.filters;
    if (!last) return { ...reset, country: route === "australia" ? "Australia" : "" };
    if (!profile.length)
      return {
        ...last,
        order: last.order === "match" ? "auto" : last.order,
      };
    return last;
  });
  const [requestedPage, setPage] = useState(() => memory.current[route]?.page ?? 1);
  const [additions, setAdditions] = useState(() => memory.current[route]?.additions ?? false);
  const [onlyNew, setOnlyNew] = useState(() => memory.current[route]?.onlyNew ?? false);
  useEffect(() => {
    if (!section)
      memory.current[route] = { filters: input, page: requestedPage, onlyNew, additions };
  }, [input, requestedPage, onlyNew, additions, memory, route, section]);
  const [watchOpen, setWatchOpen] = useState(false);
  const filters = effective(input, profile);
  const hasKeywords = !!filters.query.trim();
  const currentFeed = feed && now - Date.parse(feed.checkedAt) < hideAfter ? feed : undefined;
  const alerts = useMemo(
    () =>
      watches.map((search) => {
        const jobs = currentFeed ? matchesFor(currentFeed, search.filters, profile, now) : [];
        const fresh = currentFeed ? unread(search, currentFeed, jobs) : new Set<string>();
        return { search, jobs, fresh };
      }),
    [currentFeed, watches, profile, now],
  );
  const active = alerts.find((item) => searchKey(item.search.filters) === searchKey(input));
  const newCount = new Set(alerts.flatMap((item) => [...item.fresh])).size;
  const showNew = onlyNew && !!active && active.fresh.size > 0;
  // On return, wait for the feed before deciding that a search has no unread
  // matches. A removed or acknowledged alert must not hide future results.
  useEffect(() => {
    if (onlyNew && (!active || (feed && !active.fresh.size))) {
      setOnlyNew(false);
      setPage(1);
    }
  }, [active, feed, onlyNew]);
  const results = useRef<HTMLDivElement>(null);
  const update = (changes: Partial<typeof searchDefaults>) => {
    setOnlyNew(false);
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  };
  function adjustResults(patch: Partial<typeof searchDefaults>) {
    // Switching the type or clearing a keyword should remove only that part
    // of a typed phrase and retain the rest of the search.
    if ("careerType" in patch || "query" in patch) {
      update({
        query: filters.query,
        careerType: filters.careerType,
        ...patch,
      });
    } else update(patch);
  }
  const age = feed ? now - Date.parse(feed.checkedAt) : 0;
  const missing = feed && totalBoards - feed.boards.length;
  const all = useMemo(() => (feed ? visibleOpenings(feed, defaults, now) : []), [feed, now]);
  const countries = useMemo(() => countryOptions(all, filters.country), [all, filters.country]);
  const focusCounts = useMemo(
    () =>
      ["United States", "Australia"].map((country) => ({
        country,
        count: all.filter((job) => matchesCountry(job.location, country)).length,
      })),
    [all],
  );
  const comparison = currentFeed?.changes;
  const addedKeys = useMemo(() => new Set(comparison?.added), [comparison]);
  const showAdded = additions && !!comparison && !showNew;
  const narrowed = feed && inScope(feed, filters, profile, now);
  const allMatches = narrowed ? visibleOpenings(narrowed, { ...filters, careerType: "" }, now) : [];
  const addedMatches = allMatches.filter((job) => addedKeys.has(listingKey(job)));
  const addedCount = addedMatches.filter(
    (job) => !filters.careerType || (job.careerType ?? "internship") === filters.careerType,
  ).length;
  const matching = showAdded ? addedMatches : allMatches;
  const byType = (type: string) =>
    type ? matching.filter((job) => (job.careerType ?? "internship") === type) : matching;
  const filtered = byType(filters.careerType);
  const sorted =
    filters.order === "match" && profile.length ? byMatch(filtered, profile) : filtered;
  const jobs = showNew ? sorted.filter((job) => active.fresh.has(postingId(job))) : sorted;
  const closingCount = sorted.filter((job) => closesSoon(job, now)).length;
  const changed = (Object.keys(filters) as (keyof typeof searchDefaults)[]).some(
    (key) => input[key] !== reset[key],
  );
  const suggestions =
    !showAdded && !jobs.length && changed && currentFeed && all.length
      ? alternatives(currentFeed, filters, now, scopeRules(filters, profile, now))
      : [];
  const pages = Math.ceil(jobs.length / pageSize);
  const page = Math.min(requestedPage, Math.max(1, pages));
  const offset = (page - 1) * pageSize;
  // A refresh or deadline can remove the page the student was reading.
  useEffect(() => {
    if (feed && page !== requestedPage) setPage(page);
  }, [feed, page, requestedPage]);

  function goTo(next: number) {
    setPage(next);
    results.current?.scrollIntoView?.({ block: "start" });
  }

  function jumpToResults() {
    results.current?.querySelector("h2")?.focus({ preventScroll: true });
    results.current?.scrollIntoView?.({ block: "start" });
  }

  function selectWatch(search: SavedSearch, fresh: boolean) {
    setAdditions(false);
    update(search.filters);
    setOnlyNew(fresh);
    setWatchOpen(false);
    requestAnimationFrame(jumpToResults);
  }
  const saved = new Map(roles.map((r) => [r.id, r]));
  function resetSearch() {
    setAdditions(false);
    update(reset);
  }
  const clear = (
    <button type="button" className="tlink" onClick={resetSearch}>
      Clear filters
    </button>
  );

  const australia = route === "australia";
  const links = !localFile && <ExploreLinks section={section} australia={australia} />;
  if (section) {
    const listing = (job: Opening) => (
      <Listing
        key={postingId(job)}
        job={job}
        now={now}
        isNew={false}
        query=""
        saved={saved.get(postingId(job))}
        profile={profile}
        review={review}
        showSaved={showSaved}
      />
    );
    return (
      <div className="discover">
        {links}
        {!currentFeed && (
          <p role="status" className="feed-note">
            {loading
              ? "Loading current listings…"
              : "Current listings unavailable. You can still explore the directory and program calendar."}{" "}
            {!loading && (
              <button type="button" className="tlink" onClick={reload}>
                Reload
              </button>
            )}
          </p>
        )}
        {section === "Companies" ? (
          <Companies
            checked={currentFeed?.boards ?? []}
            jobs={all}
            listing={listing}
            australia={australia}
          />
        ) : (
          <Upcoming jobs={all} listing={listing} now={now} australia={australia} />
        )}
        {currentFeed && (
          <p className="directory-note">
            Listings checked {headerDate.format(Date.parse(currentFeed.checkedAt))} UTC ·{" "}
            {currentFeed.boards.length} of {totalBoards} boards.{" "}
            {offline
              ? "Offline. Reconnect to open links."
              : age >= staleAfter
                ? "The weekly update is overdue."
                : ""}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="discover">
      {links}
      <section className="finder">
        <div className="finder-top">
          <div>
            <div className="cadence">
              <CalendarDays /> Updated weekly
              {feed && age < hideAfter && (
                <button type="button" className="jump-results" onClick={jumpToResults}>
                  {jobs.length
                    ? `View ${jobs.length} ${jobs.length === 1 ? "role" : "roles"}`
                    : "See options"}
                  <ArrowDown />
                </button>
              )}
            </div>
            <h1>Discover jobs &amp; internships</h1>
            <p>
              For uni students and graduates chasing their first IT role in Australia or the U.S.
            </p>
          </div>
          <Illustration />
        </div>
        {!localFile && (
          <search
            className="search-tools"
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.nativeEvent.isComposing &&
                event.target instanceof HTMLInputElement &&
                results.current
              ) {
                event.preventDefault();
                jumpToResults();
              }
            }}
          >
            <label>
              <Search />
              <input
                type="search"
                spellCheck={false}
                enterKeyHint="search"
                aria-label="Search roles"
                maxLength={240}
                autoComplete="off"
                placeholder="Try “software internship”"
                value={input.query}
                onChange={(e) => update({ query: e.target.value })}
              />
            </label>
            <label>
              <MapPin />
              <input
                type="search"
                spellCheck={false}
                enterKeyHint="search"
                aria-label="City or location"
                maxLength={160}
                autoComplete="off"
                placeholder="City or location"
                value={filters.location}
                onChange={(e) => update({ location: e.target.value })}
              />
            </label>
            <select
              aria-label="Country"
              value={filters.country}
              onChange={(e) => update({ country: e.target.value })}
            >
              <option value="">Worldwide</option>
              <option value="focus">U.S. + Australia</option>
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
            <select
              aria-label="Skill"
              value={filters.skill}
              onChange={(e) => update({ skill: e.target.value })}
            >
              <option value="">All skills</option>
              {searchSkills.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </search>
        )}
        {!localFile && (
          <Explore
            jobs={jobs}
            offset={offset}
            saved={new Set(saved.keys())}
            profile={profile}
            review={review}
            choose={(key, name) => update({ [key]: name })}
            saveSkills={(skills) => {
              const issue = saveSkills(skills);
              if (!issue)
                update({
                  order: skills.length ? "match" : "auto",
                  matchesOnly: false,
                });
              return issue;
            }}
          />
        )}
      </section>
      {!localFile && (
        <div className="feed-tools">
          <div className="quick-filters">
            {all.length > 0 &&
              focusCounts.map(({ country, count }) => (
                <button
                  type="button"
                  key={country}
                  aria-pressed={filters.country === country}
                  onClick={() =>
                    update({
                      country: filters.country === country ? "" : country,
                    })
                  }
                >
                  {country === "United States" ? "U.S." : country} <span>{count}</span>
                </button>
              ))}
            <button
              type="button"
              aria-pressed={filters.techOnly}
              title="Software, data, AI, cybersecurity, IT and cloud roles by job title"
              onClick={() => update({ techOnly: !filters.techOnly })}
            >
              {filters.techOnly && <Check />}Tech roles
            </button>
            <button
              type="button"
              aria-pressed={filters.recent}
              onClick={() => update({ recent: !filters.recent })}
            >
              {filters.recent && <Check />}Past 7 days
            </button>
            <button
              type="button"
              aria-pressed={filters.remote}
              onClick={() => update({ remote: !filters.remote })}
            >
              {filters.remote && <Check />}Remote
            </button>
            <button
              type="button"
              className="deadline-filter"
              aria-pressed={filters.soon}
              aria-description="Confirmed closing times within seven days"
              title="Roles with a confirmed closing time in the next seven days"
              onClick={() =>
                update({
                  soon: !filters.soon,
                  order: !filters.soon || !profile.length ? "auto" : "match",
                })
              }
            >
              <Clock3 /> Closing soon <span>{closingCount}</span>
            </button>
            <select
              aria-label="Work rights"
              className="rights-filter"
              value={filters.rights}
              onChange={(event) => update({ rights: event.target.value })}
            >
              <option value="">Work rights</option>
              {Object.entries(rightsLabels).map(([type, name]) => (
                <option key={type} value={type}>
                  {name}
                </option>
              ))}
            </select>
            {(profile.length > 0 || filters.matchesOnly) && (
              <button
                type="button"
                aria-pressed={filters.matchesOnly}
                onClick={() => update({ matchesOnly: !filters.matchesOnly })}
              >
                <Sparkles /> My matches
              </button>
            )}
            {(["field", "company"] as const).map(
              (key) =>
                filters[key] && (
                  <button
                    type="button"
                    key={key}
                    className="remove-filter"
                    aria-label={`Remove ${filters[key]}`}
                    onClick={() => update({ [key]: "" })}
                  >
                    {filters[key]}
                    <X />
                  </button>
                ),
            )}
            {(changed || showAdded) && clear}
          </div>
          <div className="freshness">
            {feed && (
              <span>
                Checked {headerDate.format(Date.parse(feed.checkedAt))} UTC · {feed.boards.length}{" "}
                boards
              </span>
            )}
            <button
              className="tlink"
              type="button"
              onClick={reload}
              disabled={loading || offline}
              aria-label="Reload listings"
              title="Reload the latest weekly list"
            >
              <RefreshCw />
              {loading ? "Loading" : "Reload"}
            </button>
          </div>
          {currentFeed && comparison && (
            <div className="weekly-update">
              <div>
                <strong>
                  <CalendarDays className="weekly-icon" aria-hidden="true" />
                  {addedCount} {addedCount === 1 ? "role" : "roles"} added since{" "}
                  {headerDate.format(Date.parse(comparison.since))} UTC
                </strong>
                <span className="weekly-timing">{nextCheck(currentFeed.checkedAt, now)}</span>
              </div>
              <button
                type="button"
                className="tlink"
                aria-pressed={showAdded}
                disabled={!showAdded && !addedCount}
                onClick={() => {
                  setOnlyNew(false);
                  setAdditions(!showAdded);
                  setPage(1);
                }}
              >
                {showAdded ? "Show all matches" : "Show additions only"}
              </button>
            </div>
          )}
        </div>
      )}
      {!localFile && watchOpen && (
        <Watchlist
          feed={currentFeed}
          items={alerts}
          current={input}
          results={showAdded && currentFeed ? matchesFor(currentFeed, input, profile, now) : sorted}
          select={selectWatch}
          close={() => setWatchOpen(false)}
          change={updateWatches}
        />
      )}
      {!localFile && !currentFeed && watches.length > 0 && (
        <button
          type="button"
          className="tlink"
          onClick={(event) => {
            event.currentTarget.focus();
            setWatchOpen(true);
          }}
        >
          <Bell />
          Saved searches
        </button>
      )}
      {!feed && loading && (
        <div className="loading-results" role="status">
          Checking the latest weekly listings…
        </div>
      )}
      {localFile && (
        <p className="feed-note">
          The offline planner has no job feed.{" "}
          <a
            href={`${document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content ?? "https://jimmygodlight.github.io/Spec-Driven-PR-Agent/"}#discover`}
            rel="noreferrer"
            target="_blank"
          >
            Browse openings online
          </a>
          .
        </p>
      )}
      {offline && (
        <p role="status" className="feed-note">
          <CircleAlert />
          {feed && age < hideAfter
            ? "You’re offline. Browsing the last downloaded list. Reconnect to open postings."
            : "You’re offline. Listings will refresh when you reconnect."}
        </p>
      )}
      {!offline && failed && (
        <p role="alert" className="feed-note">
          <CircleAlert />
          {!feed
            ? "We couldn’t load roles. Try Reload or add a posting manually."
            : age >= hideAfter
              ? "Reload failed. Try again later."
              : "Reload failed. Showing the last downloaded list. Check its date."}
        </p>
      )}
      {age >= staleAfter && (
        <p role="alert" className="feed-note">
          {age >= hideAfter
            ? "The last check is two weeks old. Listings are hidden until the next successful update."
            : "This update is overdue. Some postings may have closed."}
        </p>
      )}
      {feed && age < hideAfter && (
        <>
          {!!missing && (
            <p className="feed-note">
              Partial update. {missing} of {totalBoards} employer boards could not be checked. Their
              openings are omitted.
            </p>
          )}
          <div className="role-nav">
            <fieldset className="role-types" aria-label="Role type">
              {Object.entries(types).map(([value, name]) => {
                const count = byType(value).length;
                return (
                  <button
                    type="button"
                    key={value}
                    className="type-button"
                    aria-description={count === 1 ? "1 role" : `${count} roles`}
                    aria-pressed={filters.careerType === value}
                    onClick={() => adjustResults({ careerType: value })}
                  >
                    {name} <span aria-hidden="true">{count}</span>
                  </button>
                );
              })}
            </fieldset>
            <button
              type="button"
              className="watch-trigger"
              onClick={(event) => {
                event.currentTarget.focus();
                setWatchOpen(true);
              }}
              aria-haspopup="dialog"
            >
              <Bell />
              {watches.length ? "Saved searches" : "Save search"}
              {newCount > 0 && <span className="new-flag">{newCount} new</span>}
            </button>
          </div>
          {active && active.fresh.size > 0 && (
            <div className="new-summary" role="status">
              <span>
                {active.fresh.size} new {active.fresh.size === 1 ? "match" : "matches"} for this
                search
              </span>
              <button
                type="button"
                className="tlink"
                onClick={() => {
                  setAdditions(false);
                  setOnlyNew(!showNew);
                  setPage(1);
                }}
              >
                {showNew ? "View all matches" : "View new only"}
              </button>
            </div>
          )}
          <div className="results-bar" ref={results}>
            <h2 aria-live="polite" tabIndex={-1}>
              {jobs.length} {jobs.length === 1 ? "role" : "roles"}
            </h2>
            {pages > 1 && (
              <select
                className="page-picker"
                aria-label="Go to page"
                value={page}
                onChange={(event) => goTo(Number(event.target.value))}
              >
                {Array.from({ length: pages }, (_, i) => {
                  const number = i + 1;
                  return (
                    <option key={number} value={number}>
                      Page {number} of {pages}
                    </option>
                  );
                })}
              </select>
            )}
            <select
              aria-label="Sort results"
              value={filters.order}
              onChange={(e) => {
                const order = e.target.value;
                setFilters((previous) => ({
                  ...previous,
                  order: order === "title" && !previous.soon ? "auto" : order,
                }));
                setPage(1);
              }}
            >
              {hasKeywords && <option value="title">Title first</option>}
              <option value="latest">Newest first</option>
              {profile.length > 0 && <option value="match">Best match</option>}
              <option value="closing">Closing soon</option>
            </select>
          </div>
          <div className="coverage-line">
            <p className="coverage">
              {showAdded &&
                "Additions can include returning roles and older posts from new sources. "}
              {filters.soon &&
                "Confirmed deadlines within 7 days, earliest first by default. Times are in UTC. "}
              {filters.rights &&
                (filters.rights === "unknown"
                  ? "The available text gives no clear work rights information. "
                  : "Expand the work rights label for the original wording. This filter cannot confirm eligibility. ")}
              {filters.matchesOnly &&
                !profile.length &&
                "Choose skills in Match my skills to use this saved search. "}
              {filters.techOnly &&
                "Tech roles cover software, data, AI, cybersecurity, IT and cloud by job title. "}
              {filters.careerType === "oneYear"
                ? "These roles ask for at least one year of experience. "
                : ""}
              Confirm eligibility and availability on the employer’s site. Listings can close
              between checks.
            </p>
            <span className="search-privacy">
              <ShieldCheck aria-hidden="true" /> Searches stay local. GitHub Pages logs IP
              addresses. <a href="#privacy">Privacy policy</a>
            </span>
          </div>
          {jobs.length ? (
            <div className="results-layout">
              {pages > 1 && <ResultPages page={page} total={pages} goTo={goTo} />}
              <div className="card listings">
                {jobs.slice(offset, offset + pageSize).map((job) => {
                  const id = postingId(job);
                  return (
                    <Listing
                      key={id}
                      job={job}
                      now={now}
                      isNew={!!active?.fresh.has(id)}
                      added={age < staleAfter && addedKeys.has(listingKey(job))}
                      query={filters.query}
                      saved={saved.get(id)}
                      profile={profile}
                      review={review}
                      showSaved={showSaved}
                    />
                  );
                })}
              </div>
            </div>
          ) : (
            <section className="card empty">
              <h2>
                {showAdded
                  ? "No additions match these filters"
                  : all.length
                    ? "No matching roles"
                    : "No current openings"}
              </h2>
              {showAdded && (
                <button
                  type="button"
                  className="tlink"
                  onClick={() => {
                    setAdditions(false);
                    setPage(1);
                  }}
                >
                  Include earlier listings
                </button>
              )}
              {!showAdded && changed && all.length > 0 && (
                <>
                  <p>
                    {suggestions.length
                      ? "Choose a broader search. Only the filters shown will change."
                      : "Try removing a few filters or start again with all available roles."}
                  </p>
                  <div className="alternatives">
                    {suggestions.map(({ label, patch, count }) => (
                      <button
                        type="button"
                        className="btn light"
                        key={label}
                        onClick={() => {
                          adjustResults(patch);
                          jumpToResults();
                        }}
                      >
                        {label}{" "}
                        <span>
                          · {count} {count === 1 ? "role" : "roles"}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      className="tlink"
                      onClick={() => {
                        resetSearch();
                        jumpToResults();
                      }}
                    >
                      Show all {all.length} {all.length === 1 ? "role" : "roles"}
                    </button>
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
