import {
  ArrowUp,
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
import { PrivacyPage } from "./Privacy";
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

type Route = Page | "DiscoverAustralia" | "Upcoming" | "Companies";

// Only named views are addressable. Never use a URL value as a workspace key,
// record ID or instruction. An unknown link must not load personal records.
function requestedPage(): Route | undefined {
  if (location.hash === "#discover/australia") return "DiscoverAustralia";
  if (!portablePlanner && location.hash === "#upcoming") return "Upcoming";
  if (!portablePlanner && location.hash === "#companies") return "Companies";
  if (location.hash === "#install") return "Discover";
  return pages.find(({ name }) => location.hash === `#${name.toLowerCase()}`)?.name;
}

function routeState(opened = false) {
  const view =
    !location.hash || requestedPage()
      ? "app"
      : location.hash === "#privacy"
        ? "privacy"
        : "missing";
  return { view, opened: opened || view === "app" } as const;
}

function MissingPage() {
  return (
    <main className="wrap">
      <div className="card empty">
        <h1>Page not found</h1>
        <p>This link doesn’t lead to an Overlap page.</p>
        <a className="btn" href={portablePlanner ? "#plan" : "#discover"}>
          Open Overlap
        </a>
        <p>
          <a href="#privacy">Privacy policy</a>
        </p>
      </div>
    </main>
  );
}

export default function App() {
  // Keep an existing session in memory while reading the policy, including
  // when persistent storage is unavailable. Direct links need no session.
  const [{ view, opened }, setRouteState] = useState(() => routeState());
  useEffect(() => {
    const sync = () => setRouteState((previous) => routeState(previous.opened));
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  if (!opened) return view === "privacy" ? <PrivacyPage /> : <MissingPage />;
  return <Workspace view={view} />;
}

function Workspace({ view }: { view: ReturnType<typeof routeState>["view"] }) {
  const workspace = useWorkspace();
  const { data, plan, warning, scope, setScope } = workspace;
  const demo = scope === "sample";
  const hasWork = !demo && !!(data.roles.length || data.evidence.length);
  const homeRoute = hasWork || portablePlanner ? "Plan" : "Discover";
  const [route, setRoute] = useState<Route>(() => requestedPage() ?? homeRoute);
  const section = route === "Upcoming" || route === "Companies" ? route : undefined;
  const page =
    route === "DiscoverAustralia" || route === "Upcoming" || route === "Companies"
      ? "Discover"
      : route;
  const discovering = page === "Discover";
  const [targetRoleId, setTargetRoleId] = useState<string>();
  const main = useRef<HTMLElement>(null);
  const lastSearch = useRef<"Discover" | "DiscoverAustralia">("Discover");
  const previousRoute = useRef(route);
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
    if (view !== "app") return;
    if (route === "Discover" || route === "DiscoverAustralia") lastSearch.current = route;
    // Use static labels only. Private filters and saved roles never belong in tab titles.
    document.title = `${section === "Upcoming" ? "Upcoming programs" : section === "Companies" ? "Top 500 companies" : page === "Internships" ? "My roles" : page} · Overlap`;
    if (previousRoute.current !== route && !targetRoleId && location.hash !== "#install")
      main.current?.focus({ preventScroll: true });
    previousRoute.current = route;
  }, [page, route, view, targetRoleId, section]);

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
      setTargetRoleId(undefined);
      const next = requestedPage();
      if (!location.hash || next) setRoute(next ?? homeRoute);
      setAnnouncement("");
      document.documentElement.scrollTop = 0;
    };
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [homeRoute]);

  function navigate(next: Page, roleId?: string) {
    // A return from another tab resumes the last search. Direct URLs still
    // open their own view, with independent worldwide and Australian filters.
    const destination =
      next === "Discover" && (!discovering || section) ? lastSearch.current : next;
    const hash =
      destination === "DiscoverAustralia" ? "#discover/australia" : `#${next.toLowerCase()}`;
    if (!window.location.hash) {
      window.history.replaceState(null, "", `#${page.toLowerCase()}`);
    }
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    setTargetRoleId(roleId);
    setRoute(destination);
    setAnnouncement("");
    document.documentElement.scrollTop = 0;
  }

  function home() {
    if (portablePlanner) navigate("Plan");
    else if (discovering && !section) document.documentElement.scrollTop = 0;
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
      lastSearch.current = "Discover";
      navigate("Plan");
    }
    setAnnouncement(
      cleared ? "Personal data cleared" : "The list could not be cleared. Your work was kept.",
    );
  }
  if (view === "missing") return <MissingPage />;
  if (view === "privacy") {
    return (
      <PrivacyPage
        returnTo={route === "DiscoverAustralia" ? "#discover/australia" : `#${page.toLowerCase()}`}
      />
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
      <main className="wrap" ref={main} tabIndex={-1}>
        {discovering ? (
          <Discover
            key={route}
            memory={searches}
            section={section}
            route={
              (section ? lastSearch.current : route) === "DiscoverAustralia" ? "australia" : "world"
            }
            roles={workspace.personalRoles}
            profile={workspace.personalSkills}
            watches={workspace.personalSearches}
            updateWatches={(items) => update({ type: "updateSearches", searches: items })}
            saveSkills={(skills) => update({ type: "saveProfile", skills })}
            review={(draft) => open({ type: "role", draft })}
            showSaved={(id) => {
              setScope("personal");
              navigate("Internships", id);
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
                    setTargetRoleId(undefined);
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
                    setTargetRoleId(undefined);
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
              targetRoleId={targetRoleId}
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
          {discovering && !portablePlanner && (
            <button
              className="tlink"
              type="button"
              onClick={() => {
                document.documentElement.scrollTop = 0;
                main.current
                  ?.querySelector<HTMLInputElement>(".search-tools input, .directory-fields input")
                  ?.focus({ preventScroll: true });
              }}
            >
              <ArrowUp /> Back to search
            </button>
          )}
          {!discovering && !demo && <Backup workspace={workspace} />}
          {((!discovering && !demo) || (discovering && workspace.hasPersonalData)) && (
            <button type="button" className="tlink danger" onClick={() => open({ type: "clear" })}>
              Clear my data
            </button>
          )}
          <button type="button" className="tlink" onClick={() => open({ type: "how" })}>
            How it works
          </button>
          <a className="tlink" href="#privacy">
            Privacy policy
          </a>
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
