import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import type { Opening } from "./boards";
import { companies, externalSearch, findCompany, rankings } from "./directory";
import { matchesCountry } from "./feed";
import { announcements, intakeYears } from "./programs";
import "./directory.css";

export type Section = "Companies" | "Upcoming";
export function ExploreLinks({ section, australia }: { section?: Section; australia: boolean }) {
  return (
    <nav className="explore-links" aria-label="Discover sections">
      <a
        href={australia ? "#discover/australia" : "#discover"}
        aria-current={!section ? "page" : undefined}
      >
        <Search />
        Job search
      </a>
      <a href="#upcoming" aria-current={section === "Upcoming" ? "page" : undefined}>
        <CalendarDays />
        Upcoming<span> programs</span>
      </a>
      <a href="#companies" aria-current={section === "Companies" ? "page" : undefined}>
        <Building2 />
        Top 500<span> companies</span>
      </a>
    </nav>
  );
}

type Results = { jobs: Opening[]; listing: (job: Opening) => ReactNode };
const external = { target: "_blank", rel: "noopener noreferrer" };
function Pages({
  total,
  page,
  change,
}: {
  total: number;
  page: number;
  change: (n: number) => void;
}) {
  if (total < 2) return null;
  return (
    <div className="directory-pager">
      <button
        type="button"
        className="btn light"
        disabled={page === 1}
        aria-label="Previous page"
        onClick={() => change(page - 1)}
      >
        <ChevronLeft />
      </button>
      <select aria-label="Go to page" value={page} onChange={(e) => change(Number(e.target.value))}>
        {Array.from({ length: total }, (_, i) => i + 1).map((number) => (
          <option key={number} value={number}>
            Page {number} of {total}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="btn light"
        disabled={page === total}
        aria-label="Next page"
        onClick={() => change(page + 1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
function Openings({ jobs, listing }: Results) {
  const [limit, setLimit] = useState(10);
  return (
    <>
      <div className="card listings">{jobs.slice(0, limit).map(listing)}</div>
      {jobs.length > limit && (
        <button
          type="button"
          className="btn light more-programs"
          onClick={() => setLimit(limit + 10)}
        >
          Show {Math.min(10, jobs.length - limit)} more roles
        </button>
      )}
    </>
  );
}

export function Companies({
  jobs,
  checked,
  listing,
  australia,
}: { checked: string[]; australia: boolean } & Results) {
  const [selected, select] = useState(australia ? 0 : 1);
  const [query, search] = useState("");
  const [only, filter] = useState(false);
  const [requested, change] = useState(1);
  const [detail, view] = useState("");
  const result = useRef<HTMLHeadingElement>(null);
  const list = rankings[selected];
  const rows = useMemo(() => companies(list, jobs, checked), [list, jobs, checked]);
  const visible = rows.filter((row) => (!only || row.posts.length > 0) && findCompany(row, query));
  const active = visible.find((row) => row.name === detail && row.posts.length > 0);
  const count = rows.filter((row) => row.posts.length).length;
  const pages = Math.ceil(visible.length / 15);
  const current = Math.min(requested, pages || 1);
  const offset = (current - 1) * 15;
  function reset() {
    change(1);
    view("");
  }
  function focusResults() {
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView?.({ block: "start" });
    });
  }
  return (
    <section className="directory">
      <div className="finder">
        <h1>Top 500 companies</h1>
        <p>Look up an employer, find roles on Overlap or check its careers site.</p>
        <div className="directory-fields">
          <label>
            <Search />
            <input
              type="search"
              autoComplete="off"
              maxLength={120}
              spellCheck={false}
              aria-label="Find a company"
              placeholder="Company or rank #12"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                reset();
              }}
            />
          </label>
          <select
            aria-label="Company ranking"
            value={selected}
            onChange={(e) => {
              select(Number(e.target.value));
              reset();
            }}
          >
            {rankings.map((r, i) => (
              <option key={r.label} value={i}>
                {i === 1 ? "US " : ""}
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="directory-tools">
        <div>
          <a href={list.source} {...external}>
            {selected === 0 ? "ASX market value" : selected === 1 ? "US revenue" : "Global revenue"}{" "}
            · {list.asOf} <ArrowUpRight />
          </a>
          <p>
            {count} of {rows.length} companies have roles listed worldwide.
          </p>
        </div>
        <button
          type="button"
          className="btn light"
          aria-pressed={only}
          onClick={() => {
            filter(!only);
            reset();
          }}
        >
          With roles only
        </button>
      </div>
      <p className="directory-note">
        {selected === 0 ? "ASX issuers include some overseas companies. " : ""}
        Directory entries aren’t all checked automatically. Search Google sends only the listed
        company name and fixed career terms to Google when clicked.
      </p>
      <div className="directory-tools">
        <h2 ref={result} tabIndex={-1} aria-live="polite">
          {active
            ? active.name
            : visible.length === 1
              ? "1 company"
              : `${visible.length} companies`}
        </h2>
        {active ? (
          <button
            type="button"
            className="tlink"
            onClick={() => {
              view("");
              focusResults();
            }}
          >
            Back to companies
          </button>
        ) : (
          <Pages
            page={current}
            total={pages}
            change={(n) => {
              change(n);
              focusResults();
            }}
          />
        )}
      </div>
      {active ? (
        <Openings jobs={active.posts} listing={listing} />
      ) : visible.length ? (
        <ol className="card company-directory">
          {visible.slice(offset, offset + 15).map((row) => (
            <li key={row.name}>
              <span className="company-rank">#{row.rank}</span>
              <div>
                <h3>{row.name}</h3>
                <span className="directory-note">
                  {row.posts.length && row.status === "Directory only"
                    ? "Via a partner listing"
                    : row.status}
                </span>
              </div>
              <div className="company-links">
                {row.posts.length > 0 && (
                  <button
                    type="button"
                    className="btn light"
                    aria-label={`${row.posts.length} ${row.posts.length === 1 ? "role" : "roles"} at ${row.name}`}
                    onClick={() => {
                      view(row.name);
                      focusResults();
                    }}
                  >
                    {row.posts.length} {row.posts.length === 1 ? "role" : "roles"}
                  </button>
                )}
                <a
                  href={row.career ?? externalSearch(row.name, selected === 0)}
                  {...external}
                  aria-label={
                    row.career
                      ? `Careers site for ${row.name}`
                      : `Search Google for ${row.name} internships`
                  }
                >
                  {row.career ? "Careers site" : "Search Google"}
                  <ArrowUpRight />
                </a>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="card empty">
          <h2>No matching companies</h2>
          <button
            type="button"
            className="tlink"
            onClick={() => {
              search("");
              filter(false);
              reset();
            }}
          >
            Show all 500 companies
          </button>
        </div>
      )}
    </section>
  );
}

export function Upcoming({
  jobs,
  listing,
  now,
  australia,
}: Results & { now: number; australia: boolean }) {
  const [year, select] = useState(0);
  const [region, setRegion] = useState(australia ? "Australia" : "");
  const [query, search] = useState("");
  const [showAll, expand] = useState(false);
  const calendar = announcements(now);
  const dated = useMemo(
    () =>
      jobs
        .map((job) => ({ job, years: intakeYears(job.title, now) }))
        .filter((r) => r.years.length),
    [jobs, now],
  );
  const years = [...new Set([...dated, ...calendar].flatMap((p) => p.years))].sort();
  const includes = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase());
  const match = (dates: number[], location: string) =>
    (!year || dates.includes(year)) &&
    (!region ||
      matchesCountry(location, region) ||
      (location === "Americas" && region === "United States"));
  const events = calendar.filter(
    (p) => match(p.years, p.region) && includes(`${p.company} ${p.title} ${p.region} ${p.timing}`),
  );
  const postings = dated
    .filter(
      ({ job, years }) =>
        match(years, job.location) && includes(`${job.company} ${job.title} ${job.location}`),
    )
    .map((r) => r.job);
  const heading = useRef<HTMLHeadingElement>(null);
  const jump = () => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: "start" });
  };
  return (
    <section className="directory">
      <div className="finder">
        <h1>Upcoming programs</h1>
        <p>Plan around application windows and find roles recruiting for future intakes.</p>
        <div className="directory-fields">
          <label>
            <Search />
            <input
              type="search"
              spellCheck={false}
              autoComplete="off"
              maxLength={120}
              aria-label="Search programs"
              placeholder="Program, employer or city"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                expand(false);
              }}
            />
          </label>
          <select
            aria-label="Program year"
            value={year}
            onChange={(e) => {
              select(Number(e.target.value));
              expand(false);
            }}
          >
            <option value={0}>All years</option>
            {years.map((y) => (
              <option value={y} key={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            aria-label="Program location"
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              expand(false);
            }}
          >
            <option value="">Worldwide</option>
            <option>Australia</option>
            <option>United States</option>
          </select>
        </div>
      </div>
      <div className="directory-tools">
        <h2 aria-live="polite">Program calendar · {events.length}</h2>
        {postings.length > 0 && (
          <button type="button" className="tlink" onClick={jump}>
            Jump to {postings.length} {postings.length === 1 ? "listing" : "listings"}
          </button>
        )}
      </div>
      <p className="directory-note">
        Announcements reviewed 2 Jan 2027. Filter by program start year. Applications may open
        earlier. Confirm dates and eligibility at the source.
      </p>
      {events.length > 0 ? (
        <>
          <div className="program-list">
            {events.slice(0, showAll ? undefined : 3).map((p) => (
              <article key={p.company + p.title} className="card program">
                <div className="program-label">
                  <span>{p.years.join("–")}</span>
                  {p.stage}
                </div>
                <h3>{p.title}</h3>
                <b>
                  {p.company} · {p.region}
                </b>
                <p>{p.timing}</p>
                <a href={p.url} {...external} aria-label={`View program · ${p.company} ${p.title}`}>
                  View program <ArrowUpRight />
                </a>
              </article>
            ))}
          </div>
          {events.length > 3 && (
            <button
              type="button"
              className="btn light more-programs"
              aria-expanded={showAll}
              onClick={() => expand(!showAll)}
            >
              {showAll ? "Show fewer programs" : `Show all ${events.length} programs`}
            </button>
          )}
        </>
      ) : (
        <p className="calendar-empty">No announcements match these filters.</p>
      )}
      <h2 ref={heading} tabIndex={-1} className="future-heading" aria-live="polite">
        {postings.length} {postings.length === 1 ? "listing" : "listings"} with intake years
      </h2>
      <p className="directory-note">
        From the weekly board. Years come from posting titles. Verify openings and start dates with
        the employer.
      </p>
      {postings.length ? (
        <Openings key={JSON.stringify([region, query, year])} jobs={postings} listing={listing} />
      ) : (
        <p className="calendar-empty">No current listings match these filters.</p>
      )}
      {(!postings.length || !events.length) && (region || query || year > 0) && (
        <button
          type="button"
          className="tlink"
          onClick={() => {
            search("");
            select(0);
            setRegion("");
            expand(false);
          }}
        >
          Clear program filters
        </button>
      )}
    </section>
  );
}
