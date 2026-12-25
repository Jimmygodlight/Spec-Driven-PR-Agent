import { type Workspace, type Role, emptyWorkspace } from "./model";

export const sampleRoles: Role[] = [
  {
    id: "mica",
    company: "Mica Labs",
    title: "Data Analyst Intern",
    text: "Write SQL queries to investigate purchase patterns. Build reports in Excel.",
    skills: ["SQL", "Excel"],
  },
  {
    id: "tandem",
    company: "Tandem Bay",
    title: "Product Insights Intern",
    text: "Use SQL to measure conversion across the signup funnel. Automate reports with Python.",
    skills: ["SQL", "Python"],
  },
  {
    id: "atlas",
    company: "Pocket Atlas",
    title: "Data Engineering Intern",
    text: "Clean event streams in Python. Validate SQL joins against raw event totals.",
    skills: ["SQL", "Python"],
  },
  {
    id: "daymark",
    company: "Daymark Studio",
    title: "Frontend Intern",
    text: "Build accessible filters and forms in React.",
    skills: ["React"],
  },
];

export function sampleWorkspace(): Workspace {
  return {
    ...emptyWorkspace(),
    roles: sampleRoles.map((role) => ({ ...role, skills: [...role.skills] })),
  };
}
