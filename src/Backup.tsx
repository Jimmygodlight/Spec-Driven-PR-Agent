import { Download, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PrivacyLink } from "./Privacy";
import { savedPostingUrl } from "./boards";
import type { Workspace } from "./model";
import type { useWorkspace } from "./useWorkspace";
import "./backup.css";

type Props = { workspace: ReturnType<typeof useWorkspace> };

function summary(data: Workspace) {
  const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
  const disabled = data.roles.filter((role) => role.source && !savedPostingUrl(role)).length;
  return [
    count(data.roles.length, "role"),
    count(data.evidence.length, "example"),
    count(data.profile?.length ?? 0, "skill"),
    ...(data.searches?.length
      ? [data.searches.length + (data.searches.length === 1 ? " saved search" : " saved searches")]
      : []),
    ...(disabled
      ? [`${count(disabled, "posting link")} unavailable. Your roles and notes are kept.`]
      : []),
  ].join(" · ");
}

export function Backup({ workspace }: Props) {
  const [open, setOpen] = useState(false);
  if (workspace.scope !== "personal") return null;
  return (
    <>
      <button type="button" className="tlink" onClick={() => setOpen(true)}>
        Backup
      </button>
      {open && <BackupDialog workspace={workspace} dismiss={() => setOpen(false)} />}
    </>
  );
}

function BackupDialog({ workspace, dismiss }: Props & { dismiss: () => void }) {
  const { backupLimit, canRestore, decodeBackup, restore, data, today } = workspace;
  const dialog = useRef<HTMLDialogElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  const [preview, setPreview] = useState<{ raw: string; summary: string } | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  useEffect(() => {
    const cancel = () => dismiss();
    window.addEventListener("hashchange", cancel);
    return () => window.removeEventListener("hashchange", cancel);
  }, [dismiss]);
  function close() {
    dialog.current?.close();
    dismiss();
  }
  const hasData = !!(
    data.roles.length ||
    data.evidence.length ||
    data.profile?.length ||
    data.searches?.length
  );
  function download() {
    setError("");
    setMessage("");
    const raw = JSON.stringify(data);
    if (!decodeBackup(raw)) {
      setError("These records exceed backup limits. Keep a separate copy of your work.");
      return;
    }
    try {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
      link.download = `overlap-${today}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      setMessage("Download requested. Check your downloads and keep the file private.");
    } catch {
      setError("Could not start the download. Check your browser settings.");
    }
  }
  async function select(file: File | undefined) {
    setMessage("");
    setError("");
    setPreview(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json") || file.size > backupLimit) {
      setError("Choose an Overlap JSON file up to 8 MiB.");
      return;
    }
    setReading(true);
    try {
      const raw = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const candidate = decodeBackup(raw);
      if (!candidate)
        setError("Choose a nonempty, supported Overlap backup. Nothing was imported.");
      else setPreview({ raw, summary: summary(candidate) });
    } catch {
      setError("Could not read the file. Choose a local UTF-8 JSON backup.");
    } finally {
      setReading(false);
    }
  }
  function confirm() {
    if (!preview) return;
    const issue = restore(preview.raw);
    done.current?.focus();
    setError(issue);
    if (!issue) {
      setPreview(null);
      setMessage("Backup restored to My search. Your data is saved in this browser.");
    }
  }
  return (
    <dialog className="backup-dialog" ref={dialog} aria-labelledby="backup-title" onCancel={close}>
      <div className="hd">
        <h2 id="backup-title">Backup and restore</h2>
        <button type="button" aria-label="Close" className="iconbtn" onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">
        <p id="backup-privacy">
          <strong>Keep this file private.</strong> The unencrypted JSON includes roles, notes,
          application history, skills, saved searches, evidence and links. Overlap reads and writes
          backups on your device without uploading them. <PrivacyLink />
        </p>
        {hasData && (
          <>
            <p className="backup-count">{summary(data)}</p>
            <button
              className="btn"
              type="button"
              aria-describedby="backup-privacy"
              onClick={download}
            >
              <Download /> Download backup
            </button>
          </>
        )}
        <h3>Restore a backup</h3>
        {canRestore ? (
          <>
            <p>
              Choose your own Overlap JSON file up to 8 MiB. Review the counts before restoring.
            </p>
            <label htmlFor="backup-file">Backup file</label>
            <input
              id="backup-file"
              aria-describedby="backup-privacy"
              type="file"
              accept=".json,application/json"
              disabled={reading}
              onChange={(e) => void select(e.currentTarget.files?.[0])}
            />
          </>
        ) : (
          <p>
            Restore needs an empty personal workspace with browser storage available. Existing data
            stays untouched.
          </p>
        )}
        <p role="status">
          {reading ? "Checking file…" : preview && canRestore ? preview.summary : message}
        </p>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <div className="dialogactions">
          <button type="button" className="btn light" onClick={close} ref={done}>
            {preview && canRestore ? "Cancel" : "Done"}
          </button>
          {preview && canRestore && (
            <button className="btn" type="button" onClick={confirm}>
              Confirm restore
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
