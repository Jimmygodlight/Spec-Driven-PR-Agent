import {
  ArrowUpRight,
  Bookmark,
  CalendarClock,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  FolderClosed,
  Layers,
  MessagesSquare,
  NotebookPen,
  Pencil,
  Search,
  Send,
  X,
} from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { PrivacyLink } from "./Privacy";
import { CompanyMark } from "./Artwork";
import { savedPostingUrl } from "./boards";
import type { Open } from "./Dialogs";
import {
  eligibilityOptions,
  type Role,
  type Stage,
  stages,
  type Tracking,
  trackingFor,
} from "./model";
import type { Change } from "./workspace";
import "./tracker.css";

type TrackerProps = {
  roles: Role[];
  targetRoleId?: string;
  today: string;
  open: Open;
  update: (action: Change) => string;
};
type Details = Omit<Tracking, "history">;
type Filter = Stage | "All roles" | "Needs review" | "Due soon";
const icons = {
  "All roles": Layers,
  Saved: Bookmark,
  Applied: Send,
  Interview: MessagesSquare,
  Offer: CheckCheck,
  Closed: FolderClosed,
};
const formatter = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// ISO calendar dates represent local days. Subtracting their UTC midnights
// keeps the labels and filter aligned even across daylight saving changes.
function daysUntil(date: string, today: string) {
  return (Date.parse(date) - Date.parse(today)) / 86_400_000;
}

function dueSoon({ deadline, stage, eligibility }: Tracking, today: string) {
  if (!deadline || stage !== "Saved" || eligibility === "Exclude") return false;
  const days = daysUntil(deadline, today);
  return days >= 0 && days <= 7;
}

function deadlineLabel(days: number) {
  if (days < 0) return "Deadline passed";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return days <= 7 ? `Due in ${days} days` : "Deadline";
}

function Deadline({ date, today }: { date: string; today: string }) {
  const days = daysUntil(date, today);
  return (
    <div className="track-deadline" data-urgent={days <= 7}>
      <CalendarDays />
      {date ? (
        <div>
          <strong>{deadlineLabel(days)}</strong>
          <time dateTime={date}>{formatter.format(Date.parse(date))}</time>
        </div>
      ) : (
        "No deadline listed"
      )}
    </div>
  );
}

function ApplicationDetails({
  role,
  save,
  close: dismiss,
}: {
  role: Role;
  save: (fields: Details) => string;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  function close() {
    // Let the browser return focus to the trigger before React unmounts the dialog.
    dialog.current?.close();
    dismiss();
  }
  const [error, setError] = useState("");
  const { history, ...initial } = trackingFor(role);
  const [fields, setFields] = useState(initial);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={dialog} className="track-dialog" aria-labelledby="track-title" onCancel={close}>
      <div className="hd">
        <h2 id="track-title">Application details</h2>
        <button className="iconbtn" type="button" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <form
        className="inside"
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault();
          const issue = save(fields);
          if (issue) setError(issue);
          else close();
        }}
      >
        <p>
          <strong>{role.title}</strong> · {role.company}
        </p>
        <details className="track-posting">
          <summary>Posting and requirements</summary>
          <p className="record">{role.text}</p>
        </details>
        <div className="track-inputs">
          <label>
            Application deadline
            <input
              type="date"
              value={fields.deadline}
              max="9999-12-31"
              onChange={(e) => setFields({ ...fields, deadline: e.target.value })}
            />
          </label>
          <label>
            Eligibility
            <select
              value={fields.eligibility}
              onChange={(e) =>
                setFields({ ...fields, eligibility: e.target.value as Details["eligibility"] })
              }
            >
              {eligibilityOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
        <small>
          Choose Unsure to review eligibility later. Only open Saved roles marked Consider count
          toward your plan.
        </small>
        <label>
          Application notes
          <textarea
            aria-describedby="notes-privacy"
            value={fields.notes}
            rows={3}
            autoComplete="off"
            spellCheck={false}
            maxLength={4000}
            placeholder="Interview prep or next steps"
            onChange={(e) => setFields({ ...fields, notes: e.target.value })}
          />
        </label>
        <small id="notes-privacy">
          Anyone using this browser profile can read notes saved in My search. Leave out sensitive
          details. <PrivacyLink />
        </small>
        <h3>Stage history</h3>
        {history.length ? (
          <ol className="track-history">
            {history.map(({ stage, date }, index) => {
              const transition = index + 1;
              return (
                <li key={transition}>
                  <strong>{stage}</strong>
                  <time dateTime={date}>{formatter.format(Date.parse(date))}</time>
                </li>
              );
            })}
          </ol>
        ) : (
          <small>No stage changes recorded yet.</small>
        )}
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <div className="dialogactions">
          <button type="button" className="btn light" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn">
            Save details
          </button>
        </div>
      </form>
    </dialog>
  );
}

type ApplicationProps = Omit<TrackerProps, "roles" | "targetRoleId"> & {
  role: Role;
  targetRef?: RefObject<HTMLElement | null>;
};

function Application({ role, today, open, update, targetRef }: ApplicationProps) {
  const [details, setDetails] = useState(false);
  const [error, setError] = useState("");
  const { stage, eligibility, deadline, notes } = trackingFor(role);
  const postingUrl = savedPostingUrl(role);
  const save = (fields: Details) => update({ type: "trackRole", id: role.id, fields });
  return (
    <article
      className="tracked-role"
      ref={targetRef}
      tabIndex={targetRef ? -1 : undefined}
      aria-label={`${role.company} · ${role.title}`}
    >
      <div className="track-identity">
        <CompanyMark role={role} />
        <div>
          <b>{role.company}</b>
          <h2>{role.title}</h2>
          {role.source && <small>{role.source.location}</small>}
        </div>
      </div>
      <Deadline date={deadline} today={today} />
      <div className="track-stage" data-stage={stage}>
        <select
          aria-label={`Stage for ${role.company} · ${role.title}`}
          value={stage}
          onChange={(e) =>
            setError(save({ stage: e.target.value as Stage, eligibility, deadline, notes }))
          }
        >
          {stages.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <ChevronDown />
      </div>
      <button
        type="button"
        className="tlink track-edit"
        onClick={() => open({ type: "role", role })}
      >
        <Pencil /> Edit
      </button>
      <div className="chips track-skills">
        {eligibility !== "Consider" && (
          <span className="chip track-eligibility">
            {eligibility === "Unsure" ? "Needs review" : "Excluded"}
          </span>
        )}
        {role.skills.length ? (
          role.skills.map((skill) => (
            <button
              type="button"
              className="chip"
              key={skill}
              onClick={() => open({ type: "sources", role, skill })}
            >
              {skill} <ArrowUpRight />
            </button>
          ))
        ) : (
          <small>No confirmed skills</small>
        )}
      </div>
      <div className="track-links">
        {postingUrl && (
          <a
            className="posting-link tlink"
            href={postingUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Original posting <ArrowUpRight />
          </a>
        )}
        <button type="button" className="tlink" onClick={() => setDetails(true)}>
          <NotebookPen /> Details &amp; notes
        </button>
      </div>
      {notes && <p className="track-note">{notes}</p>}
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
      {details && <ApplicationDetails role={role} save={save} close={() => setDetails(false)} />}
    </article>
  );
}

export function Tracker({ roles, targetRoleId, ...props }: TrackerProps) {
  const [filter, setFilter] = useState<Filter>("All roles");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [dueSort, setDueSort] = useState("deadline");
  const inQueue = filter === "Due soon";
  const order = inQueue ? dueSort : sort;
  const filters = useRef<HTMLDivElement>(null);
  const allRoles = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const target = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!targetRoleId) return;
    target.current?.focus({ preventScroll: true });
    target.current?.scrollIntoView?.({ block: "center" });
  }, [targetRoleId]);
  const edited = useRef<string | null>(null);
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matching = roles.filter((role) => {
    const text = [
      role.title,
      role.company,
      role.source?.location,
      role.tracking?.notes,
      ...role.skills,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  function byFilter(name: Filter) {
    if (name === "All roles") return matching;
    return matching.filter((role) => {
      const item = trackingFor(role);
      if (name === "Due soon") return dueSoon(item, props.today);
      return name === "Needs review" ? item.eligibility === "Unsure" : item.stage === name;
    });
  }
  const visible = byFilter(filter).slice().reverse();
  useEffect(() => {
    if (edited.current && !visible.some((role) => role.id === edited.current)) {
      filters.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    }
    edited.current = null;
  }, [visible]);
  if (order === "deadline") {
    visible.sort((left, right) => {
      const a = trackingFor(left).deadline || "9999-12-31";
      const b = trackingFor(right).deadline || "9999-12-31";
      return a.localeCompare(b);
    });
  }
  return (
    <div className="tracker" ref={filters}>
      <fieldset className="track-filters" aria-label="Filter by application stage">
        {(["All roles", ...stages] as const).map((name) => {
          const Icon = icons[name];
          return (
            <button
              type="button"
              key={name}
              ref={name === "All roles" ? allRoles : undefined}
              data-stage={name}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              <Icon /> {name} <strong>{byFilter(name).length}</strong>
            </button>
          );
        })}
      </fieldset>
      <div className="track-tools">
        <search>
          <Search />
          <input
            ref={search}
            type="search"
            aria-label="Search my roles"
            spellCheck={false}
            maxLength={200}
            autoComplete="off"
            placeholder="Search my roles"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </search>
        <select
          aria-label="Sort my roles"
          value={order}
          onChange={(e) => (inQueue ? setDueSort : setSort)(e.target.value)}
        >
          <option value="recent">Last saved</option>
          <option value="deadline">Deadline first</option>
        </select>
        <div className="track-queues">
          <button
            type="button"
            aria-pressed={inQueue}
            onClick={() => setFilter(inQueue ? "All roles" : "Due soon")}
          >
            <CalendarClock /> Due soon <strong>{byFilter("Due soon").length}</strong>
          </button>
          <button
            type="button"
            aria-pressed={filter === "Needs review"}
            onClick={() => setFilter(filter === "Needs review" ? "All roles" : "Needs review")}
          >
            <CircleHelp /> Needs review <strong>{byFilter("Needs review").length}</strong>
          </button>
        </div>
      </div>
      {inQueue && visible.length > 0 && (
        <p className="track-window">
          Saved roles due today or in the next 7 days. Check the posting for the exact closing time.
        </p>
      )}
      {visible.length ? (
        <div className="card">
          {visible.map((role) => (
            <Application
              key={role.id}
              role={role}
              targetRef={targetRoleId === role.id ? target : undefined}
              {...props}
              update={(change) => {
                edited.current = role.id;
                return props.update(change);
              }}
            />
          ))}
        </div>
      ) : (
        <div className="card empty">
          <h2>
            {query.trim()
              ? "No matching roles"
              : inQueue
                ? "No applications due soon"
                : filter === "Needs review"
                  ? "No roles to review"
                  : `No roles in ${filter}`}
          </h2>
          <p>
            {query.trim()
              ? "Try another company, role, skill or word from your notes."
              : inQueue
                ? "Use Details & notes to set a deadline. Saved roles due today or in the next 7 days appear here unless you exclude them."
                : filter === "Needs review"
                  ? "Choose Unsure under Eligibility in Details & notes to keep track of requirements you need to check."
                  : "Try another stage or clear your search."}
          </p>
          <div className="row">
            {query.trim() && filter !== "All roles" && (
              <button
                type="button"
                className="btn light"
                onClick={() => {
                  setQuery("");
                  search.current?.focus();
                }}
              >
                Clear search
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => {
                setQuery("");
                setFilter("All roles");
                allRoles.current?.focus();
              }}
            >
              Show all roles
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
