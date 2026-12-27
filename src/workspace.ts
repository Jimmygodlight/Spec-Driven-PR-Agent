import {
  type Evidence,
  isProfile,
  isSavedSearches,
  type SavedSearch,
  localDate,
  mentions,
  type Role,
  roleError,
  type Skill,
  type Tracking,
  trackingError,
  trackingFor,
  validUrl,
  type Workspace,
} from "./model";

// Keep the posting form's authority narrow. Tracker fields are owned by
// their own actions, never replaced with defaults when a posting is edited.
export type Posting = Pick<Role, "company" | "title" | "text" | "skills">;
export type Change =
  | { type: "addRole"; id: string; fields: Posting; source?: Role["source"]; deadline?: string }
  | { type: "trackRole"; id: string; fields: Omit<Tracking, "history"> }
  | { type: "updateSearches"; searches: SavedSearch[] }
  | { type: "saveProfile"; skills: string[] }
  | { type: "editRole"; id: string; fields: Posting }
  | { type: "removeRole"; id: string }
  | { type: "saveEvidence"; entry: Evidence }
  | { type: "removeEvidence"; skill: Skill };

export type ChangeResult =
  { ok: true; data: Workspace; message: string } | { ok: false; error: string };

// Upgrade to v2 when a write first needs tracking data. Leave older roles intact.
function withTracking(data: Workspace, roles: Role[]): Workspace {
  return { ...data, version: 2, profile: data.profile ?? [], roles };
}

export function applyChange(data: Workspace, change: Change): ChangeResult {
  switch (change.type) {
    case "updateSearches": {
      if (!isSavedSearches(change.searches))
        return { ok: false, error: "Unable to save these filters. Try a shorter search." };
      return {
        ok: true,
        data: { ...data, version: 2, profile: data.profile ?? [], searches: change.searches },
        message: "Saved searches updated",
      };
    }
    case "saveProfile": {
      if (!isProfile(change.skills)) return { ok: false, error: "Choose skills from the list." };
      return {
        ok: true,
        data: { ...data, version: 2, profile: [...change.skills] },
        message: change.skills.length ? "Skills saved" : "Skills cleared",
      };
    }
    case "trackRole": {
      const role = data.roles.find((item) => item.id === change.id);
      if (!role) return { ok: false, error: "This role is no longer in your list." };
      const error = trackingError(change.fields);
      if (error) return { ok: false, error };
      const { stage, deadline, eligibility, notes } = change.fields;
      const previous = trackingFor(role);
      const history =
        stage === previous.stage
          ? previous.history
          : [...previous.history, { stage, date: localDate() }];
      const tracking = { stage, deadline, eligibility, notes: notes.trim(), history };
      const roles = data.roles.map((item) => (item === role ? { ...item, tracking } : item));
      return {
        ok: true,
        data: withTracking(data, roles),
        message: stage === previous.stage ? "Application updated" : `Moved to ${stage}`,
      };
    }
    case "addRole":
    case "editRole": {
      const { id, fields } = change;
      const existing = data.roles.find((role) => role.id === id);
      const creating = change.type === "addRole";
      const invalidTarget = creating ? existing !== undefined : existing === undefined;
      if (!id.trim() || invalidTarget) {
        return {
          ok: false,
          error: "The role list changed. Reopen the posting and try again.",
        };
      }
      const role: Role = {
        ...existing,
        ...(change.type === "addRole" && change.source ? { source: change.source } : {}),
        id,
        company: fields.company.trim(),
        title: fields.title.trim(),
        text: fields.text.trim(),
        skills: [...new Set(fields.skills)],
      };
      const issue = roleError(role, data.roles);
      if (issue) return { ok: false, error: issue };
      const confirmed = mentions(role.text);
      if (role.skills.some((skill) => !Object.hasOwn(confirmed, skill))) {
        return { ok: false, error: "Review the skills in this posting again." };
      }
      if (change.type === "addRole") {
        role.tracking = {
          ...trackingFor(role),
          deadline: change.deadline ?? "",
          history: [{ stage: "Saved", date: localDate() }],
        };
        const error = trackingError(role.tracking);
        if (error) return { ok: false, error };
      }
      const roles = creating
        ? [...data.roles, role]
        : data.roles.map((item) => (item.id === id ? role : item));
      return {
        ok: true,
        data: creating ? withTracking(data, roles) : { ...data, roles },
        message: creating ? "Role added to My search" : "Role updated",
      };
    }
    case "removeRole":
      return {
        ok: true,
        data: { ...data, roles: data.roles.filter((role) => role.id !== change.id) },
        message: "Role removed",
      };
    case "saveEvidence": {
      const { skill, did, check, url, ai } = change.entry;
      const entry = { skill, did: did.trim(), check: check.trim(), url: url.trim(), ai: ai.trim() };
      if (!entry.did || !entry.check) {
        return { ok: false, error: "Include your contribution and how you checked it." };
      }
      if (
        entry.did.length > 1800 ||
        entry.check.length > 1600 ||
        entry.ai.length > 1200 ||
        entry.url.length > 2000
      )
        return { ok: false, error: "Shorten your example to fit the field limits." };
      if (entry.url && !validUrl(entry.url)) {
        return { ok: false, error: "Use a valid HTTPS link without login details." };
      }
      const others = data.evidence.filter((item) => item.skill !== skill);
      return {
        ok: true,
        data: { ...data, evidence: [...others, entry] },
        message: `${skill} example saved`,
      };
    }
    case "removeEvidence":
      return {
        ok: true,
        data: { ...data, evidence: data.evidence.filter((item) => item.skill !== change.skill) },
        message: `${change.skill} example removed`,
      };
  }
}
