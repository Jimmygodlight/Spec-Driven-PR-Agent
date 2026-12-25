import { Download, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "./install.css";

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const instructions = {
  "iPhone / iPad": (
    <ol>
      <li>
        Open this page in <strong>Safari</strong> and tap <strong>Share</strong>. You may need to
        tap the menu first.
      </li>
      <li>
        Choose <strong>Add to Home Screen</strong>.
      </li>
      <li>
        Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.
      </li>
    </ol>
  ),
  Android: (
    <ol>
      <li>
        Open this page in <strong>Chrome</strong> and tap the three-dot menu.
      </li>
      <li>
        Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.
      </li>
      <li>
        Tap <strong>Install</strong> to confirm.
      </li>
    </ol>
  ),
  Computer: (
    <ol>
      <li>
        In <strong>Chrome</strong> or <strong>Edge</strong>, click the install icon in the address
        bar and choose <strong>Install</strong>.
      </li>
      <li>
        If the icon is missing in Chrome, open the menu and choose{" "}
        <strong>Cast, save, and share → Install page as app</strong>.
      </li>
      <li>
        On a Mac with Safari, choose <strong>File → Add to Dock</strong>.
      </li>
    </ol>
  ),
};

function device(): keyof typeof instructions {
  if (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  )
    return "iPhone / iPad";
  return /Android/i.test(navigator.userAgent) ? "Android" : "Computer";
}

function standalone() {
  return Boolean(
    window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone,
  );
}

export function InstallApp() {
  const [installed, setInstalled] = useState(false);
  const [inApp, setInApp] = useState(standalone);
  const [open, setOpen] = useState(location.hash === "#install");
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [selected, setSelected] = useState(device);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const hidden =
    inApp ||
    installed ||
    location.protocol === "file:" ||
    (import.meta.env.PROD && !document.querySelector('link[rel="manifest"]'));

  useEffect(() => {
    const mode = window.matchMedia?.("(display-mode: standalone)");
    const update = () => setInApp(standalone());
    const followHash = () => setOpen(location.hash === "#install");
    const capture = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const finish = () => setInstalled(true);
    mode?.addEventListener?.("change", update);
    window.addEventListener("appinstalled", finish);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("hashchange", followHash);
    return () => {
      mode?.removeEventListener?.("change", update);
      window.removeEventListener("appinstalled", finish);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("hashchange", followHash);
    };
  }, []);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-standalone", inApp);
    return () => document.documentElement.removeAttribute("data-standalone");
  }, [inApp]);

  useEffect(() => {
    const panel = dialog.current;
    if (!panel || !open || hidden) return;
    panel.showModal();
    return () => panel.close();
  }, [open, hidden]);

  function close() {
    if (location.hash === "#install") history.replaceState(history.state, "", "#discover");
    dialog.current?.close();
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  async function install() {
    if (!prompt) return;
    setPrompt(null);
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") close();
    } catch {
      // Browsers consume an install event once. Leave the manual steps available.
    }
  }

  if (hidden) return null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="install-trigger"
        aria-label="Install app"
        aria-haspopup="dialog"
        title="Install app"
        onClick={() => setOpen(true)}
      >
        <Download />
        <span>
          Install<span className="install-suffix"> app</span>
        </span>
      </button>
      {open && (
        <dialog
          className="install-guide"
          aria-labelledby="install-title"
          ref={dialog}
          onCancel={close}
        >
          <div className="hd">
            <img width="54" height="54" src="./icons/overlap-192.png" alt="" />
            <h2 id="install-title">Install Overlap</h2>
            <button
              type="button"
              className="install-close"
              aria-label="Close installation guide"
              onClick={close}
            >
              <X />
            </button>
          </div>
          <div className="inside">
            <p className="muted">
              Open Overlap with one tap. Load jobs once, then browse them offline.
            </p>
            {prompt && selected === device() && (
              <button type="button" className="btn install-native" onClick={install}>
                <Download /> Install Overlap
              </button>
            )}
            <fieldset className="device-picker" aria-label="Device">
              {Object.keys(instructions).map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={selected === name}
                  onClick={() => setSelected(name as keyof typeof instructions)}
                >
                  {name}
                </button>
              ))}
            </fieldset>
            {instructions[selected]}
            <small>
              Saved roles stay on this device. Some browsers keep a separate copy for the installed
              app.
            </small>
          </div>
        </dialog>
      )}
    </>
  );
}
