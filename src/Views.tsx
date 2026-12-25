import { isJobUrl } from "./boards";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  Clock3,
  Database,
  FolderCheck,
  Pencil,
  Plus,
} from "lucide-react";
import type { ReactNode } from "react";
import { Artwork, CompanyMark } from "./Artwork";
import { projects } from "./catalog";
import { type Open, Quote } from "./Dialogs";
import { skills, type Workspace, type Role } from "./model";
import type { Plan, Recommendation as Suggestion } from "./ranking";

export type Page = "Discover" | "Plan" | "Internships" | "Evidence";
type SectionProps = { data: Workspace; open: Open };
function Byline({ role }: { role: Role }) {
  return (
    <>
      <CompanyMark role={role} />
      <span className="rolestr">
        {role.company}
        <small>{role.title}</small>
        {role.source && <small>{role.source.location}</small>}
      </span>
    </>
  );
}

function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <section className="card empty">
      <div className="big">
        <BriefcaseBusiness />
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </section>
  );
}

function RoleSkills({
  data,
  open,
  manage,
  roles,
}: SectionProps & { manage: () => void; roles: Role[] }) {
  const recorded = new Set(data.evidence.map((e) => e.skill));
  return (
    <section className="card matrix">
      <div className="row spread top">
        <h2>Skill overlap</h2>
        <button type="button" className="tlink" onClick={manage}>
          Manage internships <ArrowRight />
        </button>
      </div>
      <table aria-label="Confirmed skills by internship">
        <thead>
          <tr>
            <th scope="col">Internship</th>
            {skills.map((skill) => (
              <th key={skill} scope="col">
                {skill}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {roles.map((role) => (
            <tr key={role.id}>
              <td>
                <button
                  type="button"
                  className="role"
                  onClick={() => open({ type: "role", role })}
                  aria-label={`Edit ${role.company} ${role.title}`}
                >
                  <Byline role={role} />
                </button>
              </td>
              {skills.map((skill) => {
                const saved = recorded.has(skill);
                return (
                  <td key={skill}>
                    {role.skills.includes(skill) ? (
                      <button
                        type="button"
                        className={saved ? "hit work" : "hit"}
                        aria-label={`${role.company} · ${skill} · ${saved ? "Example added" : "Confirmed mention"} · Show source`}
                        onClick={() => open({ type: "sources", skill, role })}
                      >
                        {saved ? <FolderCheck /> : <Check />}
                      </button>
                    ) : (
                      <>
                        <span className="miss" aria-hidden="true">
                          –
                        </span>
                        <span className="sr">No match</span>
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="legend">
        <span>
          <span className="hit">
            <Check />
          </span>
          Confirmed mention
        </span>
        <span>
          <span className="hit work">
            <FolderCheck />
          </span>
          Example added
        </span>
        <span>– &nbsp;No match</span>
      </div>
    </section>
  );
}

function Recommendation({ item, total, open }: { item: Suggestion; total: number; open: Open }) {
  const { skill, roles: related } = item;
  const project = projects[skill];
  return (
    <section className="cols">
      <div className="feature card">
        <div className="row meta">
          <span className="tag">
            <Database />
            {skill}
          </span>
          <span className="mini">
            <Clock3 />
            {project.minutes} min
          </span>
        </div>
        <h2>{project.title.replace("drop-off", "drop‑off")}</h2>
        <p>{project.description}</p>
        <div className="actions">
          <button
            type="button"
            className="btn lime"
            onClick={() => open({ type: "project", skill })}
          >
            View project <ArrowRight />
          </button>
          <button type="button" className="tlink" onClick={() => open({ type: "evidence", skill })}>
            I have an example
          </button>
        </div>
        <Artwork skill={skill} />
      </div>
      <div className="card reason">
        <div className="row spread">
          <h2>Why {skill}?</h2>
          <span className="pill">
            {related.length} of {total} {total === 1 ? "role" : "roles"}
          </span>
        </div>
        {related.slice(0, 3).map((r) => (
          <Quote key={r.id} role={r} skill={skill} />
        ))}
        {related.length > 3 && (
          <button
            type="button"
            className="tlink"
            onClick={() => open({ type: "sources", skill, roles: related })}
          >
            Show all {related.length} sources <ArrowRight />
          </button>
        )}
      </div>
    </section>
  );
}

function Internships({ data, open }: SectionProps) {
  return (
    <div className="stack">
      {data.roles.map((role) => (
        <article key={role.id} className="card listitem">
          <div className="row spread">
            <div className="role">
              <Byline role={role} />
            </div>
            <button
              type="button"
              className="btn light"
              onClick={() => open({ type: "role", role })}
            >
              <Pencil /> Edit
            </button>
          </div>
          <p>{role.text}</p>
          {role.source && isJobUrl(role.source.url) && (
            <a
              className="posting-link tlink"
              href={role.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Original posting <ArrowUpRight />
            </a>
          )}
          <div className="chips">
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
        </article>
      ))}
    </div>
  );
}

function Examples({ data, open }: SectionProps) {
  const add = (
    <button type="button" className="btn" onClick={() => open({ type: "choose" })}>
      <Plus />
      Add example
    </button>
  );
  if (!data.evidence.length)
    return (
      <Empty title="What have you already done?" action={add}>
        A class project, volunteer assignment or personal experiment can be useful. Save what you
        did and how you checked it.
      </Empty>
    );
  return (
    <div className="stack">
      <div>{add}</div>
      {data.evidence.map((e) => {
        const roles = data.roles.filter((r) => r.skills.includes(e.skill));
        return (
          <article key={e.skill} className="card evid">
            <div className="row spread">
              <div className="row">
                <h2>{e.skill}</h2>
                <span className="pill">Self-reported</span>
              </div>
              <button
                type="button"
                className="tlink"
                onClick={() => open({ type: "evidence", skill: e.skill })}
              >
                Edit
              </button>
            </div>
            <h3>My contribution</h3>
            <p className="record">{e.did}</p>
            <h3>How I checked it</h3>
            <p className="record">{e.check}</p>
            {e.ai && (
              <>
                <h3>AI assistance</h3>
                <p className="record">{e.ai}</p>
              </>
            )}
            {e.url && (
              <a href={e.url} target="_blank" rel="noopener noreferrer">
                Open work sample <ArrowUpRight />
              </a>
            )}
            <div className="note">
              <b>Interview practice</b>
              <p>{projects[e.skill].question}</p>
            </div>
            <div className="chips">
              {roles.length ? (
                roles.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    className="chip"
                    onClick={() => open({ type: "sources", role, skill: e.skill })}
                  >
                    {role.company} · {role.title} <ArrowUpRight />
                  </button>
                ))
              ) : (
                <small>No related roles yet</small>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function Contents({
  plan,
  data,
  open,
  page,
  navigate,
}: SectionProps & { plan: Plan; page: Page; navigate: (page: Page) => void }) {
  if (page === "Evidence") return <Examples data={data} open={open} />;
  if (!data.roles.length)
    return (
      <Empty
        title="Start with an internship"
        action={
          <button type="button" className="btn" onClick={() => open({ type: "role" })}>
            <Plus />
            Add internship
          </button>
        }
      >
        Paste one posting to get a project idea. Add two more to see which skills come up most
        often.
      </Empty>
    );
  if (page === "Internships") return <Internships data={data} open={open} />;
  const first = plan.recommendations[0];
  return (
    <>
      {first ? (
        <Recommendation item={first} total={plan.roles.length} open={open} />
      ) : plan.hasMentions ? (
        <Empty
          title="Every tracked skill has an example"
          action={
            <button type="button" className="btn" onClick={() => navigate("Evidence")}>
              Review my evidence
            </button>
          }
        >
          Check that each example is relevant to what the employer actually asks for.
        </Empty>
      ) : (
        <Empty
          title="No confirmed skills yet"
          action={
            <button type="button" className="btn" onClick={() => navigate("Internships")}>
              Review internships
            </button>
          }
        >
          We currently check for SQL, Python, Excel and React. Keep other postings here for
          reference.
        </Empty>
      )}
      <RoleSkills
        roles={plan.roles}
        data={data}
        open={open}
        manage={() => navigate("Internships")}
      />
    </>
  );
}
