import { projects } from "./catalog";
import { localDate, trackingFor, type Role, type Skill, skills, type Workspace } from "./model";

export type Recommendation = { skill: Skill; roles: Role[] };
export type Plan = { roles: Role[]; recommendations: Recommendation[]; hasMentions: boolean };

export function planFor(data: Workspace, today = localDate()): Plan {
  // Keep the first occurrence in posting order, including roles with no confirmed skills.
  const byId = new Map<string, Role>();
  for (const role of data.roles) {
    if (!byId.has(role.id)) byId.set(role.id, role);
  }
  const roles = Array.from(byId.values()).filter((role) => {
    const { stage, deadline, eligibility } = trackingFor(role);
    return stage === "Saved" && eligibility === "Consider" && (!deadline || deadline >= today);
  });
  const hasMentions = roles.some((role) => role.skills.length > 0);
  const covered = new Set(data.evidence.map((item) => item.skill));
  const recommendations = skills
    .filter((skill) => !covered.has(skill))
    .map((skill) => ({ skill, roles: roles.filter((role) => role.skills.includes(skill)) }))
    .filter((item) => item.roles.length > 0)
    .sort(
      (a, b) =>
        b.roles.length - a.roles.length ||
        projects[a.skill].minutes - projects[b.skill].minutes ||
        a.skill.localeCompare(b.skill, "en"),
    );
  return { roles, recommendations, hasMentions };
}
