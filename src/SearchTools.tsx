import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  Layers,
  MapPin,
  ScanText,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { PrivacyLink } from "./Privacy";
import type { Opening } from "./boards";
import { rightsFor } from "./savedSearches";
import { rightsLabels } from "./model";
import { breakdown, matchedSkills } from "./explore";
import { draftFor, openingSkills, postingId } from "./feed";
import type { Role } from "./model";
import { findSkills, searchSkills } from "./searchSkills";
import "./explore.css";

const categories = {
  field: { label: "Fields", icon: Layers },
  company: { label: "Companies", icon: Building2 },
  skill: { label: "In-demand skills", icon: ChartNoAxesColumn },
};
type Category = keyof typeof categories;
type Mode = Category | "profile" | "review";

type Props = {
  jobs: Opening[];
  offset: number;
  saved: Set<string>;
  profile: string[];
  choose: (key: Category, name: string) => void;
  saveSkills: (skills: string[]) => string;
  review: (role: Role) => void;
};

const badge = { graduate: "Graduate", entry: "Entry level", oneYear: "1+ year experience" };

export function RoleTag({ job }: { job: Opening }) {
  return (
    <span className={`role-tag ${job.careerType ?? "internship"}`}>
      {job.careerType ? badge[job.careerType] : "Internship"}
    </span>
  );
}

function SkillProfile({
  profile,
  saveSkills,
  close,
}: Pick<Props, "profile" | "saveSkills"> & { close: () => void }) {
  const [chosen, setChosen] = useState(profile);
  const resume = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  function detect() {
    const input = resume.current;
    if (!input) return;
    const found = findSkills(input.value).map((s) => s.name);
    input.value = "";
    setChosen((prev) => Array.from(new Set([...prev, ...found])));
    setMessage(
      found.length
        ? `Found ${found.join(", ")}. Check your selections below.`
        : "No listed skills found. Select them below.",
    );
  }
  function save() {
    const issue = saveSkills(chosen);
    if (issue) setError(issue);
    else close();
  }
  return (
    <>
      <p className="muted">
        Choose skills to rank matching jobs first. Only the skill names you confirm are saved in
        this browser.
      </p>
      <div className="resume-box">
        <label htmlFor="resume">
          Résumé text <span>Optional</span>
        </label>
        <textarea
          ref={resume}
          id="resume"
          aria-describedby="resume-privacy"
          rows={3}
          placeholder="Paste your skills or experience here…"
          autoComplete="off"
          spellCheck={false}
          maxLength={60000}
        />
        <div>
          <small id="resume-privacy">
            Overlap scans your résumé on this device, then clears the text. It never uploads your
            résumé. <PrivacyLink />
          </small>
          <button type="button" className="btn light" onClick={detect}>
            <ScanText /> Find skills
          </button>
        </div>
        {message && <p role="status">{message}</p>}
      </div>
      <div className="skill-title">
        <strong>Your skills · {chosen.length}</strong>
        {chosen.length > 0 && (
          <button
            type="button"
            className="tlink"
            onClick={() => {
              setChosen([]);
              setMessage("");
            }}
          >
            Clear selection
          </button>
        )}
      </div>
      <div className="skill-choices">
        {searchSkills.map((skill) => (
          <button
            type="button"
            key={skill}
            aria-pressed={chosen.includes(skill)}
            onClick={() =>
              setChosen(
                chosen.includes(skill) ? chosen.filter((s) => s !== skill) : [...chosen, skill],
              )
            }
          >
            {chosen.includes(skill) && <Check />}
            {skill}
          </button>
        ))}
      </div>
      <p className="profile-note">
        A match is a keyword in the posting excerpt. Check the full requirements before applying.
      </p>
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
      <div className="dialogactions">
        <button className="btn light" type="button" onClick={close}>
          Cancel
        </button>
        <button
          className="btn"
          type="button"
          disabled={!chosen.length && !profile.length}
          onClick={save}
        >
          {chosen.length || !profile.length ? (
            <>
              <Sparkles /> Show matches first
            </>
          ) : (
            "Remove my skills"
          )}
        </button>
      </div>
    </>
  );
}

function Directory({
  jobs,
  category,
  switchTo,
  choose,
}: Pick<Props, "jobs" | "choose"> & {
  category: Category;
  switchTo: (category: Category) => void;
}) {
  const [query, setQuery] = useState("");
  const entries = breakdown(jobs, category);
  const visible = entries.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="explore-tabs">
        {(Object.keys(categories) as Category[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === category}
            onClick={() => {
              switchTo(key);
              setQuery("");
            }}
          >
            {categories[key].label}
          </button>
        ))}
      </div>
      <p className="muted">
        Based on {jobs.length} {jobs.length === 1 ? "role" : "roles"} in your current search.{" "}
        {category === "field"
          ? "Fields are estimated from job titles."
          : category === "skill"
            ? "Each bar counts postings that mention a skill in the excerpt."
            : "Choose a company to see its openings."}
      </p>
      <div className="directory-search">
        <Search />
        <input
          type="search"
          aria-label="Search directory"
          spellCheck={false}
          maxLength={140}
          autoComplete="off"
          value={query}
          placeholder={`Search ${categories[category].label.toLowerCase()}`}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="directory-list">
        {visible.map(({ name, count }) => (
          <button type="button" key={name} onClick={() => choose(category, name)}>
            <span>{name}</span>
            <meter aria-hidden="true" min="0" max={jobs.length} value={count} />
            <strong>{count}</strong>
            <ChevronRight />
          </button>
        ))}
        {!visible.length && (
          <p className="muted">
            {query
              ? "No matches. Try a shorter search."
              : "No matches in these roles. Try broadening your search."}
          </p>
        )}
      </div>
    </>
  );
}

function Review({
  jobs,
  offset,
  review,
  saved,
  profile,
  close,
}: Pick<Props, "jobs" | "offset" | "review" | "saved" | "profile"> & {
  close: () => void;
}) {
  // A refresh or deadline may reorder the list while a student is reading.
  // Never let the Save button silently switch to a different posting.
  const [activeId, setActiveId] = useState(() => (jobs[offset] ? postingId(jobs[offset]) : null));
  const index = activeId === null ? jobs.length : jobs.findIndex((j) => postingId(j) === activeId);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const job = jobs[index];
  const excerpt = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const isSaved = !!job && saved.has(postingId(job));
  const wasSaved = useRef(isSaved);
  useLayoutEffect(() => {
    if (isSaved && !wasSaved.current) nextButton.current?.focus({ preventScroll: true });
    wasSaved.current = isSaved;
  }, [isSaved]);
  function step(next: number) {
    const target = jobs[Math.max(0, next)];
    setActiveId(target ? postingId(target) : null);
    if (excerpt.current) {
      excerpt.current.scrollTop = 0;
      const panel = excerpt.current.closest("dialog");
      if (panel) panel.scrollTop = 0;
    }
  }
  const back = (
    <button type="button" className="btn light" disabled={!index} onClick={() => step(index - 1)}>
      <ArrowLeft />
      Back
    </button>
  );
  if (index === -1) {
    return (
      <>
        <p role="status">
          This role is no longer in the results. The listings or deadline changed.
        </p>
        <div className="dialogactions">
          <button type="button" className="btn light" onClick={close}>
            Done
          </button>
          {jobs.length > 0 && (
            <button type="button" className="btn" onClick={() => step(0)}>
              Review current roles
            </button>
          )}
        </div>
      </>
    );
  }
  if (!job)
    return (
      <>
        <p>You've reached the end of this search. Your saved jobs are in My roles.</p>
        <div className="dialogactions">
          {back}
          <button type="button" className="btn" onClick={close}>
            Done
          </button>
        </div>
      </>
    );
  const matches = matchedSkills(job, profile);
  const skills = openingSkills(job);
  const rights = rightsFor(job);
  function save() {
    if (!isSaved) review(draftFor(job));
  }
  return (
    <>
      <div className="review-count" aria-live="polite">
        Role {index + 1} of {jobs.length}
        <progress aria-label="Review progress" max={jobs.length} value={index + 1} />
      </div>
      <div
        className="review-card"
        onTouchStart={(e) => {
          const finger = e.touches[0];
          touch.current = e.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start || e.touches.length) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) < 75 || Math.abs(dx) < Math.abs(dy) * 2) return;
          if (dx < 0) step(index + 1);
          else save();
        }}
      >
        <div className="review-company">
          <BriefcaseBusiness />
          {job.company}
          <RoleTag job={job} />
        </div>
        <h3>{job.title}</h3>
        {rights.quote && (
          <small>
            <b>{rightsLabels[rights.kind]}</b> · “{rights.quote}”
          </small>
        )}
        <div className="review-meta">
          <MapPin />
          {job.location}
        </div>
        {job.deadline && (
          <small>
            Closes{" "}
            {new Date(job.deadline).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            local time
          </small>
        )}
        {profile.length > 0 && (
          <p className="review-match">
            {matches.length
              ? `Your skills · ${matches.join(", ")}`
              : "No selected skills in this excerpt"}
          </p>
        )}
        {skills.length > 0 && (
          <div className="review-skills">
            {skills.map((s) => (
              <span key={s} className={matches.includes(s) ? "chip skill-hit" : "chip"}>
                {s}
              </span>
            ))}
          </div>
        )}
        <div ref={excerpt} className="review-text">
          {job.excerpt || "See the full posting for details."}
        </div>
        <a className="tlink" href={job.url} target="_blank" rel="noopener noreferrer">
          View posting <ArrowUpRight />
        </a>
      </div>
      {!isSaved && (
        <small className="review-hint">Swipe left to skip or right to open the save form.</small>
      )}
      <div className="review-actions">
        {back}
        <button
          ref={nextButton}
          type="button"
          className="btn light"
          onClick={() => step(index + 1)}
        >
          {isSaved ? "Next" : "Skip"}
          <ArrowRight />
        </button>
        <button type="button" className="btn" disabled={isSaved} onClick={save}>
          {isSaved ? (
            <>
              <Check />
              Saved
            </>
          ) : (
            <>
              <Bookmark />
              Save
            </>
          )}
        </button>
      </div>
    </>
  );
}

export function Explore(props: Props) {
  const [mode, setMode] = useState<Mode | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const open = !!mode;
  const enabled = !!props.jobs.length;
  function close() {
    ref.current?.close();
    setMode(null);
  }
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  const titles = {
    profile: "Match my skills",
    review: "Quick review",
    directory: "Explore this search",
  };
  return (
    <>
      <div className="explore-tools">
        <button type="button" className="profile-button" onClick={() => setMode("profile")}>
          <Sparkles />
          <span>
            {props.profile.length ? (
              `My skills · ${props.profile.length}`
            ) : (
              <>
                {" "}
                <span className="desktop-label">Match my skills</span>
                <span className="phone-label">My skills</span>
              </>
            )}
          </span>
        </button>
        {(Object.keys(categories) as Category[]).map((key) => {
          const { label, icon: Icon } = categories[key];
          return (
            <button
              type="button"
              className="directory-button"
              key={key}
              disabled={!enabled}
              onClick={() => setMode(key)}
            >
              <Icon />
              {key === "field" ? (
                <>
                  <span className="desktop-label">{label}</span>
                  <span className="phone-label">Explore</span>
                </>
              ) : (
                label
              )}
            </button>
          );
        })}
        <button
          type="button"
          className="review-button"
          disabled={!enabled}
          onClick={() => setMode("review")}
        >
          <ArrowRight />
          Quick review
        </button>
      </div>
      {mode && (
        <dialog
          ref={ref}
          className="explore-panel"
          aria-labelledby="explore-title"
          onCancel={close}
        >
          <div className="hd">
            <h2 id="explore-title">
              {mode === "profile" || mode === "review" ? titles[mode] : titles.directory}
            </h2>
            <button className="iconbtn" type="button" onClick={close} aria-label="Close">
              <X />
            </button>
          </div>
          <div className="inside">
            {mode === "profile" ? (
              <SkillProfile {...props} close={close} />
            ) : mode === "review" ? (
              <Review {...props} close={close} />
            ) : (
              <Directory
                category={mode}
                switchTo={setMode}
                jobs={props.jobs}
                choose={(key, name) => {
                  props.choose(key, name);
                  close();
                }}
              />
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
