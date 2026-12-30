import { useEffect, useState } from "react";
import { localDate } from "./model";
import { planFor } from "./ranking";
import { sampleWorkspace } from "./sample";
import {
  backupLimit,
  decodeBackup,
  hasRecords,
  restorePersonal,
  clearPersonal,
  loadPersonal,
  savePersonal,
  type WriteResult,
} from "./storage";
import { applyChange, type Change } from "./workspace";

const warnings = {
  ok: "",
  invalid:
    "We couldn’t read the saved list. The original is untouched. Changes are session-only until you reset.",
  unavailable: "Browser storage is unavailable. Changes are session-only. Keep a separate copy.",
  conflict:
    "Your list changed in another tab. Recent edits here are session-only. Copy them and reload to see the latest saved list.",
};

// Only this hook selects a destination. The saved snapshot is deliberately
// separate from the current draft so a failed write cannot advance the baseline.
export function useWorkspace() {
  const [today, setToday] = useState(localDate);
  useEffect(() => {
    let timer: number;
    const schedule = () => {
      window.clearTimeout(timer);
      const now = new Date();
      setToday(localDate(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(schedule, midnight.getTime() - now.getTime());
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);

  const [saved, setSaved] = useState(loadPersonal);
  const [personal, setPersonal] = useState(saved.data);
  const [sample, setSample] = useState(sampleWorkspace);
  const [scope, setScope] = useState<"sample" | "personal">(
    hasRecords(personal) ? "personal" : "sample",
  );
  const [status, setStatus] = useState<WriteResult["status"]>(saved.status);
  const data = scope === "sample" ? sample : personal;

  function change(action: Change) {
    const target =
      action.type === "addRole" || action.type === "saveProfile" || action.type === "updateSearches"
        ? "personal"
        : scope;
    const result = applyChange(target === "sample" ? sample : personal, action);
    if (!result.ok) return result;

    if (target === "sample") {
      setSample(result.data);
      return { ok: true, message: `${result.message} · Example only` } as const;
    }

    const write = savePersonal(saved, result.data);
    setStatus(write.status);
    if (action.type === "updateSearches" && write.status !== "ok")
      return {
        ok: false,
        error:
          write.status === "conflict"
            ? "Another tab changed your data. Reload before editing searches."
            : "Couldn’t save changes. Check browser storage and try again.",
      } as const;
    if (write.status === "ok") setSaved(write.snapshot);
    setPersonal(result.data);
    setScope("personal");
    return {
      ok: true,
      message: result.message + (write.status === "ok" ? "" : " · Session only"),
    } as const;
  }

  function clear() {
    const result = clearPersonal(saved);
    setStatus(result.status);
    if (result.status !== "ok") return false;
    setSaved(result.snapshot);
    setPersonal(result.snapshot.data);
    setScope("personal");
    return true;
  }

  const canRestore = scope === "personal" && status === "ok" && !hasRecords(personal);
  function restore(raw: string) {
    if (!canRestore) return "Restore requires an empty, writable personal workspace.";
    const result = restorePersonal(saved, raw);
    if (result.status === "invalid") return "This file is not a supported Overlap backup.";
    if (result.status !== "ok") {
      if (result.status === "conflict") setStatus("conflict");
      return result.status === "conflict"
        ? "Another tab changed your list. Reload before restoring. No records were replaced."
        : "Could not save this backup. Check available browser storage and try again.";
    }
    setSaved(result.snapshot);
    setPersonal(result.snapshot.data);
    return "";
  }

  return {
    backupLimit,
    decodeBackup,
    canRestore,
    restore,
    data,
    hasPersonalData: hasRecords(personal),
    personalRoles: personal.roles,
    personalSearches: personal.searches ?? [],
    personalSkills: personal.profile ?? [],
    today,
    scope,
    setScope,
    change,
    clear,
    plan: planFor(data, today),
    warning: warnings[status],
    canResetInvalid: status === "invalid",
  };
}
