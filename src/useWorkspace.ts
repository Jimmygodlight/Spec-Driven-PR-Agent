import { useState } from "react";
import { planFor } from "./ranking";
import { sampleWorkspace } from "./sample";
import { clearPersonal, loadPersonal, savePersonal, type WriteResult } from "./storage";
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
  const [saved, setSaved] = useState(loadPersonal);
  const [personal, setPersonal] = useState(saved.data);
  const [sample, setSample] = useState(sampleWorkspace);
  const [scope, setScope] = useState<"sample" | "personal">(
    personal.roles.length || personal.evidence.length ? "personal" : "sample",
  );
  const [status, setStatus] = useState<WriteResult["status"]>(saved.status);
  const data = scope === "sample" ? sample : personal;

  function change(action: Change) {
    const target = action.type === "addRole" ? "personal" : scope;
    const result = applyChange(target === "sample" ? sample : personal, action);
    if (!result.ok) return result;

    if (target === "sample") {
      setSample(result.data);
      return { ok: true, message: `${result.message} · Example only` } as const;
    }

    const write = savePersonal(saved, result.data);
    setStatus(write.status);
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

  return {
    data,
    personalRoles: personal.roles,
    scope,
    setScope,
    change,
    clear,
    plan: planFor(data),
    warning: warnings[status],
    canResetInvalid: status === "invalid",
  };
}
