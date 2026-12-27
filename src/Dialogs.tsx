import { savedPostingUrl } from "./boards";
import { ArrowRight, Download, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { PrivacyLink } from "./Privacy";
import { CompanyMark } from "./Artwork";
import { practiceCsv, projects } from "./catalog";
import {
  type Evidence,
  mentions,
  type Role,
  type Workspace,
  type Skill,
  skills,
  skillToken,
} from "./model";
import type { Change } from "./workspace";

export type Panel =
  | { type: "role"; role?: Role; draft?: Role }
  | { type: "project" | "evidence"; skill: Skill }
  | { type: "sources"; skill: Skill; role: Role }
  | { type: "sources"; skill: Skill; roles: Role[]; role?: never }
  | { type: "choose" | "how" | "clear" };

export type Open = (panel: Panel) => void;

interface Props {
  panel: Panel;
  data: Workspace;
  demo: boolean;
  open: Open;
  close: () => void;
  update: (action: Change) => string;
  clear: () => void;
}

export function Quote({ role, skill }: { role: Role; skill: Skill }) {
  const text = mentions(role.text)[skill] ?? "";
  const match = skillToken(skill).exec(text);
  return (
    <div className="quote">
      <CompanyMark role={role} />
      <div>
        <b>{role.company}</b>
        <p>
          “
          {match ? (
            <>
              {text.slice(0, match.index)}
              <mark>{match[0]}</mark>
              {text.slice(match.index + match[0].length)}
            </>
          ) : (
            text
          )}
          ”
        </p>
      </div>
    </div>
  );
}

function SubmitRow({
  error,
  close,
  remove,
  label,
}: {
  error: string;
  close: () => void;
  remove?: () => void;
  label: string;
}) {
  const [confirm, setConfirm] = useState(false);
  const keepButton = useRef<HTMLButtonElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const changed = useRef(false);
  useEffect(() => {
    if (changed.current) (confirm ? keepButton : removeButton).current?.focus();
  }, [confirm]);
  function toggle() {
    changed.current = true;
    setConfirm((value) => !value);
  }
  return (
    <>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <div className="dialogactions">
        {remove && !confirm && (
          <button type="button" className="tlink danger" ref={removeButton} onClick={toggle}>
            Remove
          </button>
        )}
        {confirm ? (
          <>
            <span role="alert">Remove this item?</span>
            <button
              key="keep"
              ref={keepButton}
              type="button"
              className="btn light"
              onClick={toggle}
            >
              Keep
            </button>
            <button type="button" className="btn destructive" onClick={remove}>
              Confirm removal
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn light" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn">
              {label}
            </button>
          </>
        )}
      </div>
    </>
  );
}

function RoleForm({
  role,
  draft,
  close,
  update,
  demo,
}: Omit<Props, "panel"> & { role?: Role; draft?: Role }) {
  const initial = role ?? draft;
  const postingUrl = initial && savedPostingUrl(initial);
  const [text, setText] = useState(initial?.text ?? "");
  const [chosen, setChosen] = useState(initial?.skills ?? []);
  const [error, setError] = useState("");
  const overLimit = text.trim().length > 12000;
  const detected = overLimit ? {} : mentions(text);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const error = update({
      ...(role
        ? { type: "editRole" as const }
        : {
            type: "addRole" as const,
            source: draft?.source,
            deadline: String(form.get("deadline") ?? ""),
          }),
      id:
        initial?.id ??
        crypto.randomUUID?.() ??
        Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
      fields: {
        company: String(form.get("company")),
        title: String(form.get("title")),
        text,
        skills: chosen,
      },
    });
    if (error) setError(error);
  }
  return (
    <form onSubmit={submit} autoComplete="off">
      <p className="muted" id="role-privacy">
        {draft && "Review SQL, Python, Excel and React for project suggestions. "}
        {role && demo
          ? "You’re editing a fictional example for this session."
          : "My search saves the posting and your chosen skills in this browser. Leave out personal details."}{" "}
        <PrivacyLink />
      </p>
      {initial?.source && (
        <p className="note">
          {initial.source.location} ·{" "}
          {postingUrl ? (
            <a href={postingUrl} target="_blank" rel="noopener noreferrer">
              Full posting ↗
            </a>
          ) : (
            "Posting link unavailable. Check the employer’s careers page."
          )}
        </p>
      )}
      <label htmlFor="company">Company</label>
      <input
        required
        id="company"
        aria-describedby="role-privacy"
        spellCheck={false}
        name="company"
        defaultValue={initial?.company}
        placeholder="Company name"
      />
      <label htmlFor="title">Role title</label>
      <input
        required
        id="title"
        spellCheck={false}
        name="title"
        defaultValue={initial?.title}
        placeholder="Product Analyst Intern"
      />
      {!role && (
        <>
          <label htmlFor="role-deadline">Closing date (optional)</label>
          <input
            type="date"
            id="role-deadline"
            name="deadline"
            min="0001-01-01"
            max="9999-12-31"
            defaultValue={draft?.tracking?.deadline ?? ""}
          />
          {draft?.tracking?.deadline && (
            <small>Local date from the listing. Check the posting for the exact time.</small>
          )}
        </>
      )}
      <label htmlFor="text">Posting or requirements</label>
      <textarea
        id="text"
        aria-describedby="role-privacy"
        spellCheck={false}
        required
        rows={4}
        value={text}
        placeholder="Paste the public description. Skip personal information."
        onChange={(e) => {
          const value = e.target.value,
            found = value.trim().length > 12000 ? {} : mentions(value);
          setText(value);
          setChosen(skills.filter((s) => found[s]));
          setError("");
        }}
      />
      {overLimit && (
        <p className="err">Shorten the posting to 12,000 characters to check its skills.</p>
      )}
      <h3>Review skill mentions</h3>
      <p className="fine">
        Uncheck anything irrelevant or negated. Changing the text resets these matches.
      </p>
      {skills
        .filter((s) => detected[s])
        .map((skill) => (
          <label className="source" key={skill}>
            <input
              type="checkbox"
              checked={chosen.includes(skill)}
              onChange={(e) =>
                setChosen(e.target.checked ? [...chosen, skill] : chosen.filter((s) => s !== skill))
              }
            />
            <span>
              <b>{skill}</b>
              {detected[skill]}
            </span>
          </label>
        ))}
      {!Object.keys(detected).length && (
        <p className="note">
          We check for SQL, Python, Excel and React. You can save other postings too.
        </p>
      )}
      <SubmitRow
        error={error}
        label={role ? "Save changes" : "Save role"}
        close={close}
        remove={role ? () => update({ type: "removeRole", id: role.id }) : undefined}
      />
    </form>
  );
}

function EvidenceForm({
  data,
  skill,
  close,
  update,
  demo,
}: Omit<Props, "panel"> & { skill: Skill }) {
  const existing = data.evidence.find((e) => e.skill === skill);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    const entry: Evidence = {
      skill,
      did: value("did"),
      check: value("check"),
      ai: value("ai"),
      url: value("url"),
    };
    const error = update({ type: "saveEvidence", entry });
    if (error) setError(error);
  }
  return (
    <form onSubmit={submit} autoComplete="off">
      <p className="muted" id="evidence-privacy">
        {demo
          ? "Practice only. Switch to My search to keep personal work."
          : "My search saves your answers and work sample link in this browser. Avoid confidential details."}{" "}
        <PrivacyLink />
      </p>
      <label htmlFor="did">What did you personally do?</label>
      <textarea
        id="did"
        aria-describedby="evidence-privacy"
        spellCheck={false}
        name="did"
        rows={3}
        required
        maxLength={1800}
        defaultValue={existing?.did}
        placeholder="Describe a specific decision and what you built."
      />
      <label htmlFor="check">How did you check your work?</label>
      <textarea
        id="check"
        spellCheck={false}
        name="check"
        rows={2}
        required
        maxLength={1600}
        defaultValue={existing?.check}
        placeholder="Describe a test, comparison or limitation."
      />
      <label htmlFor="ai">
        Where did AI help? <small>Optional</small>
      </label>
      <textarea
        id="ai"
        spellCheck={false}
        name="ai"
        rows={2}
        maxLength={1200}
        defaultValue={existing?.ai}
        placeholder="What did you keep, change or reject?"
      />
      <label htmlFor="url">
        Work sample link <small>Optional · HTTPS</small>
      </label>
      <input
        id="url"
        aria-describedby="evidence-privacy"
        spellCheck={false}
        name="url"
        type="url"
        maxLength={2000}
        defaultValue={existing?.url}
        placeholder="https://…"
      />
      <SubmitRow
        error={error}
        label="Save example"
        close={close}
        remove={existing ? () => update({ type: "removeEvidence", skill }) : undefined}
      />
    </form>
  );
}

function Brief({ skill, open }: { skill: Skill; open: Open }) {
  const project = projects[skill];
  return (
    <>
      <div className="row">
        <span className="pill">{skill}</span>
        <small>{project.minutes} min · Independent practice</small>
      </div>
      <div className="note">
        <p>
          <b>Starter data</b> · 9 checkout events
        </p>
        <p>
          Each session belongs to a guest or member. Some events repeat. Use the rows in the order
          shown.
        </p>
        <details>
          <summary>Preview the dataset</summary>
          <pre>{practiceCsv}</pre>
        </details>
        <a
          className="tlink"
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(practiceCsv)}`}
          download="checkouts.csv"
        >
          <Download />
          Download checkouts.csv
        </a>
      </div>
      <h3>Your assignment</h3>
      <p>{project.task}</p>
      <h3>What to share</h3>
      <p>{project.deliverable}</p>
      <details>
        <summary>Check your answer</summary>
        <p>{project.check}</p>
      </details>
      <h3>Interview question</h3>
      <p>{project.question}</p>
      <div className="dialogactions">
        <button type="button" className="btn" onClick={() => open({ type: "evidence", skill })}>
          Add my work <ArrowRight />
        </button>
      </div>
    </>
  );
}

function panelTitle(panel: Panel) {
  switch (panel.type) {
    case "role":
      return panel.role ? "Edit role" : panel.draft ? "Save to My search" : "Add role";
    case "project":
      return projects[panel.skill].title;
    case "evidence":
      return `${panel.skill} evidence`;
    case "sources":
      return `${panel.skill} in your roles`;
    case "choose":
      return "Choose a skill";
    case "clear":
      return "Clear personal data?";
    case "how":
      return "How it works";
  }
}

export function Dialogs(props: Props) {
  const { panel, data, open, close, clear } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  useEffect(() => {
    if (dialog.current) {
      dialog.current.scrollTop = 0;
      const target =
        panel.type === "role" || panel.type === "evidence" ? "input, textarea" : ".iconbtn";
      dialog.current.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
    }
  }, [panel.type]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="panel-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="hd">
        <h2 id="panel-title">{panelTitle(panel)}</h2>
        <button type="button" className="iconbtn" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">
        {panel.type === "role" && <RoleForm {...props} role={panel.role} draft={panel.draft} />}
        {panel.type === "evidence" && <EvidenceForm {...props} skill={panel.skill} />}
        {panel.type === "project" && <Brief skill={panel.skill} open={open} />}
        {panel.type === "choose" && (
          <div className="stack">
            <p>Save one example per skill.</p>
            {skills.map((skill) => (
              <button
                type="button"
                key={skill}
                className="btn light"
                onClick={() => open({ type: "evidence", skill })}
              >
                {skill}
                {data.evidence.some((e) => e.skill === skill) ? " · Edit example" : ""}
              </button>
            ))}
          </div>
        )}
        {panel.type === "sources" && (
          <>
            <p className="muted">The first matching sentence in each selected posting.</p>
            {(panel.role ? [panel.role] : panel.roles).map((r) => (
              <Quote key={r.id} role={r} skill={panel.skill} />
            ))}
            <div className="dialogactions">
              {panel.role && (
                <button
                  type="button"
                  className="tlink"
                  onClick={() => open({ type: "role", role: panel.role })}
                >
                  Edit posting
                </button>
              )}
              <button
                type="button"
                className="btn light"
                onClick={() => open({ type: "project", skill: panel.skill })}
              >
                View project
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => open({ type: "evidence", skill: panel.skill })}
              >
                {data.evidence.some((e) => e.skill === panel.skill) ? "Edit" : "Add"} example
              </button>
            </div>
          </>
        )}
        {panel.type === "clear" && (
          <>
            <p>
              This removes your saved roles, application history, notes, skills, saved searches and
              evidence from this browser. Downloaded backups stay on your device. This cannot be
              undone.
            </p>
            <div className="dialogactions">
              <button type="button" className="btn light" onClick={close}>
                Cancel
              </button>
              <button type="button" className="btn destructive" onClick={clear}>
                Confirm reset
              </button>
            </div>
          </>
        )}
        {panel.type === "how" && (
          <>
            <p className="muted">
              A weekly Codex task checks public employer boards. Discover shows short excerpts.
              Follow the posting link for full requirements and current availability.
            </p>
            <ol>
              <li>
                <b>Find a match.</b> Select skills in Discover or paste résumé text for a local
                keyword check. Only chosen skills are saved. Each match is a word in the excerpt.
                Check eligibility on the full posting.
              </li>
              <li>
                <b>Save relevant roles.</b> Browse Discover or paste a public job description.
                Confirm which mentions of SQL, Python, Excel and React matter. You decide whether
                you qualify.
              </li>
              <li>
                <b>Track applications.</b> In My roles, update your stage, deadline and notes. Plan
                uses open Saved roles marked Consider.
              </li>
              <li>
                <b>Look for shared skills.</b> We count each role once for each confirmed skill. The
                most common skill without an example comes first. Ties favor shorter projects, then
                alphabetical order.
              </li>
              <li>
                <b>Start with existing work.</b> A class project can support multiple applications.
                If you need practice, try the checkout dataset and explain your results.
              </li>
            </ol>
            <p className="note">
              Anyone using this browser profile can see saved entries. GitHub Pages logs IP
              addresses when you visit the website. <PrivacyLink />
            </p>
          </>
        )}
      </div>
    </dialog>
  );
}
