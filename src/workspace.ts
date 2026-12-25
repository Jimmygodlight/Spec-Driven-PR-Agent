import {
  type Evidence,
  type Role,
  type Workspace,
  type Skill,
  roleError,
  mentions,
  validUrl,
} from "./model";

// Keep the posting form's authority narrow. Future tracker fields are owned by
// their own actions, never replaced with defaults when a posting is edited.
export type Posting = Pick<Role, "company" | "title" | "text" | "skills">;
export type Change =
  | { type: "addRole"; id: string; fields: Posting; source?: Role["source"] }
  | { type: "editRole"; id: string; fields: Posting }
  | { type: "removeRole"; id: string }
  | { type: "saveEvidence"; entry: Evidence }
  | { type: "removeEvidence"; skill: Skill };

export type ChangeResult =
  { ok: true; data: Workspace; message: string } | { ok: false; error: string };

export function applyChange(data: Workspace, change: Change): ChangeResult {
  switch (change.type) {
    case "addRole":
    case "editRole": {
      const { id, fields } = change;
      const existing = data.roles.find((role) => role.id === id);
      const creating = change.type === "addRole";
      const invalidTarget = creating ? existing !== undefined : existing === undefined;
      if (!id.trim() || invalidTarget) {
        return {
          ok: false,
          error: "The internship list changed. Reopen the posting and try again.",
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
      const roles = creating
        ? [...data.roles, role]
        : data.roles.map((item) => (item.id === id ? role : item));
      return {
        ok: true,
        data: { ...data, roles },
        message: creating ? "Internship added to My search" : "Internship updated",
      };
    }
    case "removeRole":
      return {
        ok: true,
        data: { ...data, roles: data.roles.filter((role) => role.id !== change.id) },
        message: "Internship removed",
      };
    case "saveEvidence": {
      const { skill, did, check, url, ai } = change.entry;
      const entry = { skill, did: did.trim(), check: check.trim(), url: url.trim(), ai: ai.trim() };
      if (!entry.did || !entry.check) {
        return { ok: false, error: "Include your contribution and how you checked it." };
      }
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
