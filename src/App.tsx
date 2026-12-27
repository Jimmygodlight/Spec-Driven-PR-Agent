import {
  BriefcaseBusiness,
  Compass,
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
import { InstallApp, portablePlanner } from "./InstallApp";
import { Backup } from "./Backup";
import { Discover, type SearchMemory } from "./Discover";
import { useWorkspace } from "./useWorkspace";
import { Contents, type Page } from "./Views";
import type { Change } from "./workspace";

const pages = [
  { name: "Discover", icon: Compass },
  { name: "Plan", icon: LayoutDashboard },
  { name: "Internships", icon: BriefcaseBusiness },
  { name: "Evidence", icon: FolderCheck },
] as const;

type Route = Page | "DiscoverAustralia";

function currentPage(hasWork: boolean): Route {
  if (window.location.hash === "#discover/australia") return "DiscoverAustralia";
  if (window.location.hash === "#install") return "Discover";
  const requested = pages.find(({ name }) => window.location.hash === `#${name.toLowerCase()}`);
  return requested?.name ?? (hasWork || portablePlanner ? "Plan" : "Discover");
}

export default function App() {
  const workspace = useWorkspace();
  const { data, plan, warning, scope, setScope } = workspace;
  const demo = scope === "sample";
  const hasWork = !demo && !!(data.roles.length || data.evidence.length);
  const [route, setRoute] = useState<Route>(() => currentPage(hasWork));
  const page = route === "DiscoverAustralia" ? "Discover" : route;
  const discovering = page === "Discover";
  const [panel, setPanel] = useState<Panel | null>(null);
  // Keep each discovery route's search for Back/Forward in memory only.
  const searches = useRef<SearchMemory>({});
  const opener = useRef<HTMLElement | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const count = plan.roles.length;
  const titles = {
    Plan: [
      "What to build next",
      count
        ? `Based on ${count} ${demo ? "fictional " : ""}role${count === 1 ? "" : "s"}${data.evidence.length ? " and your examples" : ""}.`
        : "Find one project you can use in several applications.",
    ],
    Internships: [
      "Your roles",
      demo
        ? "Try the tracker with fictional roles."
        : "Track applications, notes and deadlines in one place.",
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
  useEffect(() => {
    const followHash = () => {
      opener.current = null;
      setPanel(null);
      setRoute(currentPage(hasWork));
      setAnnouncement("");
      document.documentElement.scrollTop = 0;
    };
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [hasWork]);

  function navigate(next: Page) {
    const hash = `#${next.toLowerCase()}`;
    if (!window.location.hash) {
      window.history.replaceState(null, "", `#${page.toLowerCase()}`);
    }
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    setRoute(next);
    setAnnouncement("");
    document.documentElement.scrollTop = 0;
  }

  function home() {
    if (portablePlanner) navigate("Plan");
    else if (discovering) document.documentElement.scrollTop = 0;
    else navigate("Discover");
  }

  function update(action: Change): string {
    const result = workspace.change(action);
    if (!result.ok) return result.error;
    if (action.type === "addRole" && !action.source) navigate("Plan");
    setPanel(null);
    setAnnouncement(result.message);
    return "";
  }

  function clear() {
    const cleared = workspace.clear();
    setPanel(null);
    if (cleared) {
      searches.current = {};
      navigate("Plan");
    }
    setAnnouncement(
      cleared ? "Personal data cleared" : "The list could not be cleared. Your work was kept.",
    );
  }
  return (
    <>
      <button
        type="button"
        className="skip-link btn"
        onClick={() => document.querySelector("main")?.focus()}
      >
        Skip to content
      </button>
      <header>
        <div className="wrap bar">
          <button type="button" className="brand" aria-label="Overlap home" onClick={home}>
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
                {name === "Internships" ? "My roles" : name}
              </button>
            ))}
          </nav>
          <button type="button" className="btn" id="add" onClick={() => open({ type: "role" })}>
            <Plus />
            Add role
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
      <main className="wrap" tabIndex={-1}>
        {discovering ? (
          <Discover
            key={route}
            memory={searches}
            route={route === "DiscoverAustralia" ? "australia" : "world"}
            roles={workspace.personalRoles}
            profile={workspace.personalSkills}
            watches={workspace.personalSearches}
            updateWatches={(items) => update({ type: "updateSearches", searches: items })}
            saveSkills={(skills) => update({ type: "saveProfile", skills })}
            review={(draft) => open({ type: "role", draft })}
            showSaved={() => {
              setScope("personal");
              navigate("Internships");
            }}
          />
        ) : (
          <>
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
            <Contents
              key={scope}
              today={workspace.today}
              update={update}
              plan={plan}
              data={data}
              open={open}
              page={page}
              navigate={navigate}
            />
          </>
        )}
      </main>
      <footer className="wrap">
        <div className="row">
          <LockKeyhole />
          {discovering
            ? "Your search and saved roles stay in this browser."
            : demo
              ? "Fictional example. Changes reset on reload."
              : warning
                ? "Session only. Keep a copy of important work."
                : "Saved in this browser. Clearing browser data removes your work."}
        </div>
        <div className="row footer-actions">
          {!discovering && !demo && <Backup workspace={workspace} />}
          {((!discovering && !demo) ||
            (discovering &&
              (workspace.personalSkills.length > 0 || workspace.personalSearches.length > 0))) && (
            <button type="button" className="tlink danger" onClick={() => open({ type: "clear" })}>
              Clear my data
            </button>
          )}
          <button type="button" className="tlink" onClick={() => open({ type: "how" })}>
            How it works
          </button>
          <InstallApp />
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
