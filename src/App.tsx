import {
  BriefcaseBusiness,
  FolderCheck,
  LayoutDashboard,
  LockKeyhole,
  Plus,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Artwork";
import { Dialogs, type Panel } from "./Dialogs";
import { useWorkspace } from "./useWorkspace";
import { Contents, type Page } from "./Views";
import type { Change } from "./workspace";

const pages = [
  { name: "Plan", icon: LayoutDashboard },
  { name: "Internships", icon: BriefcaseBusiness },
  { name: "Evidence", icon: FolderCheck },
] as const;

export default function App() {
  const workspace = useWorkspace();
  const { data, plan, warning, scope, setScope } = workspace;
  const demo = scope === "sample";
  const [page, setPage] = useState<Page>("Plan");
  const [panel, setPanel] = useState<Panel | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const count = plan.roles.length;
  const titles = {
    Plan: [
      "What to build next",
      count
        ? `Based on ${count} ${demo ? "fictional " : ""}internship${count === 1 ? "" : "s"}${data.evidence.length ? " and your examples" : ""}.`
        : "Find one project you can use in several applications.",
    ],
    Internships: [
      "Your internships",
      demo
        ? "Try the planner with fictional roles."
        : "Review each posting and confirm the skills that matter.",
    ],
    Evidence: ["Your evidence", "Save your work and prepare to explain how you checked it."],
  };
  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(""), 3500);
    return () => clearTimeout(timer);
  }, [announcement]);
  useEffect(() => {
    if (!panel && opener.current) {
      const trigger = opener.current;
      opener.current = null;
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
      else
        document.querySelector<HTMLElement>("nav [aria-current]")?.focus({ preventScroll: true });
    }
  }, [panel]);

  function open(next: Panel) {
    if (!panel && document.activeElement instanceof HTMLElement)
      opener.current = document.activeElement;
    setPanel(next);
  }
  function navigate(next: Page) {
    setPage(next);
    setAnnouncement("");
    document.documentElement.scrollTop = 0;
  }

  function update(action: Change): string {
    const result = workspace.change(action);
    if (!result.ok) return result.error;
    if (action.type === "addRole") navigate("Plan");
    setPanel(null);
    setAnnouncement(result.message);
    return "";
  }

  function clear() {
    const cleared = workspace.clear();
    setPanel(null);
    if (cleared) navigate("Plan");
    setAnnouncement(
      cleared ? "Personal data cleared" : "The list could not be cleared. Your work was kept.",
    );
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <button
            type="button"
            className="brand"
            aria-label="Overlap home"
            onClick={() => navigate("Plan")}
          >
            <Logo />
            Overlap
          </button>
          <nav aria-label="Workspace">
            {pages.map(({ name, icon: Icon }) => (
              <button
                type="button"
                key={name}
                className="navbtn"
                aria-current={name === page ? "page" : undefined}
                onClick={() => navigate(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <button type="button" className="btn" id="add" onClick={() => open({ type: "role" })}>
            <Plus />
            Add internship
          </button>
        </div>
      </header>
      {warning && (
        <div id="warning" role="alert">
          {warning}{" "}
          {workspace.canResetInvalid && (
            <button type="button" className="tlink danger" onClick={() => open({ type: "clear" })}>
              Reset stored data
            </button>
          )}
        </div>
      )}
      <main className="wrap">
        <div className="lead">
          <div>
            <h1>{titles[page][0]}</h1>
            <p>{titles[page][1]}</p>
          </div>
          <div className="switch">
            <button
              type="button"
              aria-pressed={demo}
              onClick={() => {
                setScope("sample");
                setAnnouncement("");
              }}
            >
              <Sparkles />
              Example
            </button>
            <button
              type="button"
              aria-pressed={!demo}
              onClick={() => {
                setScope("personal");
                setAnnouncement("");
              }}
            >
              <UserRound />
              My search
            </button>
          </div>
        </div>
        <Contents plan={plan} data={data} open={open} page={page} navigate={navigate} />
      </main>
      <footer className="wrap">
        <div className="row">
          <LockKeyhole />
          {demo
            ? "Fictional example. Changes reset on reload."
            : warning
              ? "Session only. Keep a copy of important work."
              : "Saved in this browser. Clearing browser data removes your work."}
        </div>
        <div className="row">
          {!demo && (
            <button type="button" className="tlink danger" onClick={() => open({ type: "clear" })}>
              Clear my data
            </button>
          )}
          <button type="button" className="tlink" onClick={() => open({ type: "how" })}>
            How it works
          </button>
        </div>
      </footer>
      <output id="live">{announcement}</output>
      {panel && (
        <Dialogs
          panel={panel}
          data={data}
          demo={demo}
          open={open}
          close={() => setPanel(null)}
          update={update}
          clear={clear}
        />
      )}
    </>
  );
}
