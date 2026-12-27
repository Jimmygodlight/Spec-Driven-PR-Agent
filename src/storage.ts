import {
  calendarDay,
  emptyWorkspace,
  type Evidence,
  isProfile,
  isSavedSearches,
  mentions,
  type Role,
  roleError,
  roleKey,
  type Skill,
  skills,
  stages,
  trackingError,
  validUrl,
  type Workspace,
} from "./model";

const key = "overlap:v1";

function hasFields<Key extends string>(
  value: unknown,
  fields: Key[],
): value is Record<Key, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === fields.length &&
    fields.every((field) => Object.hasOwn(value, field))
  );
}

function isSkill(value: unknown): value is Skill {
  return skills.some((skill) => skill === value);
}

function isTracking(value: unknown, importing: boolean) {
  if (
    !hasFields(value, ["stage", "deadline", "eligibility", "notes", "history"]) ||
    trackingError(value) ||
    !Array.isArray(value.history) ||
    (importing && value.history.length > 1000)
  )
    return false;
  return (
    value.history.every(
      (event) =>
        hasFields(event, ["stage", "date"]) &&
        stages.some((stage) => event.stage === stage) &&
        calendarDay(event.date),
    ) && (value.history.at(-1)?.stage ?? "Saved") === value.stage
  );
}

function isRole(value: unknown, importing: boolean): value is Role {
  const fields = ["id", "company", "title", "text", "skills"];
  if (typeof value === "object" && value && "tracking" in value) {
    if (!isTracking(value.tracking, importing)) return false;
    fields.push("tracking");
  }
  if (hasFields(value, [...fields, "source"])) {
    const { source } = value;
    if (
      !hasFields(source, ["url", "location"]) ||
      typeof source.url !== "string" ||
      typeof source.location !== "string" ||
      (importing && (source.url.length > 2048 || source.location.length > 240)) ||
      !validUrl(source.url) ||
      !source.location.trim()
    )
      return false;
  } else if (!hasFields(value, fields)) return false;
  if (
    typeof value.id !== "string" ||
    typeof value.company !== "string" ||
    typeof value.title !== "string" ||
    typeof value.text !== "string" ||
    !Array.isArray(value.skills) ||
    (importing &&
      (value.id.length > 128 ||
        value.company.length > 100 ||
        value.title.length > 100 ||
        value.text.length > 12000)) ||
    !value.id.trim() ||
    value.skills.length > skills.length ||
    !value.skills.every(isSkill) ||
    new Set(value.skills).size !== value.skills.length
  ) {
    return false;
  }
  const found = mentions(value.text);
  return value.skills.every((skill) => Object.hasOwn(found, skill));
}

function isEvidence(value: unknown, importing: boolean): value is Evidence {
  return (
    hasFields(value, ["skill", "did", "check", "ai", "url"]) &&
    isSkill(value.skill) &&
    typeof value.did === "string" &&
    typeof value.check === "string" &&
    typeof value.ai === "string" &&
    typeof value.url === "string" &&
    (!importing ||
      (value.did.length <= 1800 &&
        value.check.length <= 1600 &&
        value.ai.length <= 1200 &&
        value.url.length <= 2000)) &&
    !!value.did.trim() &&
    !!value.check.trim() &&
    (value.url === "" || validUrl(value.url))
  );
}

function isWorkspace(value: unknown, importing = false): value is Workspace {
  const fields = ["version", "roles", "evidence"];
  if (hasFields(value, [...fields, "profile", "searches"])) {
    if (value.version !== 2 || !isProfile(value.profile) || !isSavedSearches(value.searches))
      return false;
  } else if (hasFields(value, [...fields, "profile"])) {
    if (value.version !== 2 || !isProfile(value.profile)) return false;
  } else if (!hasFields(value, fields) || value.version !== 1) return false;
  if (
    !Array.isArray(value.roles) ||
    !Array.isArray(value.evidence) ||
    (importing && value.roles.length > 5000) ||
    value.evidence.length > skills.length ||
    !value.roles.every((role) => isRole(role, importing)) ||
    (value.version === 1 && value.roles.some((role) => role.tracking)) ||
    !value.evidence.every((entry) => isEvidence(entry, importing))
  )
    return false;
  const { roles, evidence } = value;
  return (
    roles.every((role) => !roleError(role, [])) &&
    new Set(roles.map((role) => role.id)).size === roles.length &&
    new Set(roles.map(roleKey)).size === roles.length &&
    new Set(evidence.map((item) => item.skill)).size === evidence.length
  );
}

export type Snapshot = {
  data: Workspace;
  status: "ok" | "unavailable" | "invalid";
  // A missing key is null. A failed read gives us no baseline for a later write.
  raw: string | null | undefined;
};

export type WriteResult =
  { status: "ok"; snapshot: Snapshot } | { status: "conflict" | "unavailable" | "invalid" };

export function loadPersonal(): Snapshot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { data: emptyWorkspace(), status: "unavailable", raw: undefined };
  }
  if (raw === null) return { data: emptyWorkspace(), status: "ok", raw };
  try {
    const data: unknown = JSON.parse(raw);
    if (isWorkspace(data)) return { data, status: "ok", raw };
  } catch {
    // Keep the original record until the user explicitly clears it.
  }
  return { data: emptyWorkspace(), status: "invalid", raw };
}

function write(snapshot: Snapshot, next: Workspace | null): WriteResult {
  if (snapshot.status === "unavailable" || snapshot.raw === undefined) {
    return { status: "unavailable" };
  }
  try {
    const raw = next === null ? null : JSON.stringify(next);
    // Compare the original bytes even when another tab wrote an unknown schema.
    if (localStorage.getItem(key) !== snapshot.raw) return { status: "conflict" };
    if (raw === null) {
      localStorage.removeItem(key);
    } else {
      if (snapshot.status === "invalid") return { status: "invalid" };
      localStorage.setItem(key, raw);
    }
    return { status: "ok", snapshot: { data: next ?? emptyWorkspace(), status: "ok", raw } };
  } catch {
    return { status: "unavailable" };
  }
}

export function savePersonal(snapshot: Snapshot, data: Workspace): WriteResult {
  if (!isWorkspace(data)) return { status: "invalid" };
  return write(snapshot, data);
}

export function clearPersonal(snapshot: Snapshot): WriteResult {
  return write(snapshot, null);
}

// Apply import bounds separately so a release never locks users out of an older local record.
export const backupLimit = 8 * 1024 * 1024;

export function hasRecords(data: Workspace) {
  return !!(
    data.roles.length ||
    data.evidence.length ||
    data.profile?.length ||
    data.searches?.length
  );
}

// Bound allocations before JSON.parse builds the graph and loses duplicate keys.
// The deepest v2 path is workspace → roles → role → tracking → history → event.
// JSON.parse still validates the syntax and isWorkspace checks the actual schema.
function boundedBackup(raw: string) {
  const stack: { keys: Set<string> | null; commas: number }[] = [];
  let containers = 0;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "{" || ch === "[") {
      // Even the smallest exported history event takes more than 32 bytes.
      if (stack.length >= 6 || ++containers > backupLimit / 32) return false;
      stack.push({ keys: ch === "{" ? new Set<string>() : null, commas: 0 });
    } else if (ch === "}" || ch === "]") {
      if (!stack.pop()) return false;
    } else if (ch === ",") {
      const current = stack.at(-1);
      if (!current || ++current.commas >= 5000) return false;
    } else if (ch === '"') {
      const start = i++;
      while (i < raw.length && raw[i] !== '"') {
        if (raw[i] === "\\") i++;
        i++;
      }
      const keys = stack.at(-1)?.keys;
      if (!keys) continue;
      let next = i + 1;
      while (next < raw.length && /\s/.test(raw[next])) next++;
      if (raw[next] !== ":") continue;
      // Even escaped filter keys fit in 128 characters. There are 14 filters.
      if (keys.size >= 16 || i - start > 128) return false;
      const name = raw.slice(start + 1, i);
      const field: string = name.includes("\\") ? JSON.parse(raw.slice(start, i + 1)) : name;
      if (keys.has(field)) return false;
      keys.add(field);
    }
  }
  return stack.length === 0;
}

export function decodeBackup(raw: string): Workspace | null {
  if (raw.length > backupLimit || new TextEncoder().encode(raw).length > backupLimit) return null;
  try {
    if (!boundedBackup(raw)) return null;
    const data: unknown = JSON.parse(raw);
    return isWorkspace(data, true) && hasRecords(data) ? data : null;
  } catch {
    return null;
  }
}

export function restorePersonal(snapshot: Snapshot, raw: string): WriteResult {
  if (snapshot.status !== "ok") return { status: snapshot.status };
  if (hasRecords(snapshot.data)) return { status: "conflict" };
  const next = decodeBackup(raw);
  // Recheck the actual storage bytes after the user has reviewed the preview.
  return next ? write(snapshot, next) : { status: "invalid" };
}
