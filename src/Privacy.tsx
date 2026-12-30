import {
  ArrowLeft,
  ArrowUpRight,
  Database,
  Globe2,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { Logo } from "./Artwork";
import { portablePlanner } from "./InstallApp";
import "./privacy.css";

const external = { target: "_blank", rel: "noopener noreferrer" };

// Dialog notices open separately so reading them never submits or discards a draft.
export function PrivacyLink() {
  return (
    <a className="privacy-link" href="#privacy" {...external} title="Opens in a new tab">
      Privacy policy <ArrowUpRight aria-hidden="true" />
    </a>
  );
}

export function PrivacyPage({ returnTo }: { returnTo?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const home = returnTo ?? (portablePlanner ? "#plan" : "#discover");
  useEffect(() => {
    const title = document.title;
    document.title = "Privacy policy · Overlap";
    document.documentElement.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
    return () => {
      document.title = title;
    };
  }, []);
  return (
    <div className="privacy-page">
      <header>
        <div className="policy-width policy-bar">
          <a href={home} className="brand">
            <Logo /> Overlap
          </a>
          <a href={home} className="tlink">
            <ArrowLeft /> {returnTo ? "Back to Overlap" : "Open Overlap"}
          </a>
        </div>
      </header>
      <main className="policy-width">
        <div className="policy-intro">
          <div>
            <ShieldCheck /> Your data
          </div>
          <h1 ref={heading} tabIndex={-1}>
            Privacy policy
          </h1>
          <p>
            Overlap keeps your job search in this browser. GitHub Pages hosts the website and logs
            your IP address when you visit.
          </p>
          <small>Effective 30 December 2026</small>
        </div>
        <section>
          <h2>
            <LockKeyhole /> What stays in your browser
          </h2>
          <p>
            <strong>Searches.</strong> Overlap filters a public list of jobs on your device. Your
            search terms, filters and typed location stay in the open tab unless you save a search.
            A saved search keeps the filters you chose, including any work rights filter, the
            listing snapshot time and previously matched job IDs. This lets you spot new matches
            when you return.
          </p>
          <p>
            <strong>Résumé matching.</strong> The optional scanner checks text on your device and
            clears the field after scanning. Overlap saves only the skills you confirm. It never
            uploads the résumé. Text you put in other fields, such as notes, can be saved.
          </p>
          <p>
            <strong>Applications and projects.</strong> My search stores the roles you save,
            including posting text, employer links, dates, application history, eligibility choices,
            notes, skills and examples of your work. Examples can include links and your description
            of AI assistance. These records help you track applications and choose projects.
          </p>
          <p>
            Overlap uses browser storage without encryption. Anyone using this browser profile, or
            scripts on other pages at the same web origin, may be able to read it. Keep passwords,
            identity documents and sensitive information out of your workspace.
          </p>
        </section>
        <section>
          <h2>
            <Globe2 /> What leaves your device
          </h2>
          <p>
            <strong>Website hosting.</strong> Opening the website and checking for updates sends
            requests for site files and the public job list to GitHub Pages. These requests include
            your IP address, requested file and browser information. GitHub logs IP addresses for
            security, even if you have no GitHub account. GitHub controls retention of its logs. See
            the{" "}
            <a
              href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
              {...external}
            >
              GitHub Privacy Statement
            </a>{" "}
            and{" "}
            <a
              href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages"
              {...external}
            >
              Pages documentation
            </a>
            .
          </p>
          <p>
            <strong>Job listings.</strong> A weekly automated task checks public job boards. It
            receives no visitor searches, résumés or saved records. Discover checks for updates on
            opening, on reconnect and periodically while open. The downloaded planner runs locally
            and does not fetch listings.
          </p>
          <p>
            <strong>Other websites.</strong> When you follow a posting, work sample or other
            external link, the destination receives your visit and applies its own privacy policy.
            The “Search Google” link sends the public company name and fixed career terms to Google
            only when you follow it. It leaves out your typed search, profile and saved roles. You
            apply directly on the employer’s site. Overlap never submits an application for you.
          </p>
          <p>
            Overlap has no user accounts, advertising, analytics trackers or tracking cookies. It
            does not sell personal data, sync records to a server or send your entries to AI
            services.
          </p>
        </section>
        <section>
          <h2>
            <Database /> Keep, export or delete your data
          </h2>
          <p>
            Saved data stays in this browser profile until you remove it or the browser clears it.
            You can edit individual records and remove saved searches. Edits to the fictional
            example reset on reload. New roles, saved searches and confirmed skills go to My search.
          </p>
          <ul>
            <li>
              <strong>Export or restore.</strong> Open My roles → My search → Backup. Overlap reads
              backups locally. Downloaded JSON files are unencrypted and may include all your notes
              and links. Keep them private.
            </li>
            <li>
              <strong>Delete your workspace.</strong> Open My roles → My search, select{" "}
              <strong>Clear my data</strong> in the footer, then <strong>Confirm reset</strong>.
              Close other open tabs. Delete downloaded backups separately and repeat on each browser
              or device you used.
            </li>
            <li>
              <strong>Remove offline files.</strong> The website can cache public listings and site
              files for offline use. Clear site data in your browser to remove those files and local
              records. This may also affect other projects on the same host. It cannot delete
              GitHub’s server logs.
            </li>
          </ul>
        </section>
        <section>
          <h2>
            <UserRound /> Questions and changes
          </h2>
          <p>
            This policy covers Overlap at jimmygodlight.github.io/Spec-Driven-PR-Agent/ and its
            downloadable planner. The maintainer, Jimmygodlight, will post changes here with a new
            effective date.
          </p>
          <p>
            For general privacy questions, contact the maintainer through{" "}
            <a href="https://github.com/Jimmygodlight/Spec-Driven-PR-Agent/issues" {...external}>
              GitHub Issues
            </a>
            . <strong>Issues are public.</strong> Never post personal information, a résumé or
            backup. If you need to discuss something private, ask for a private contact method
            without including the details.
          </p>
        </section>
      </main>
    </div>
  );
}
