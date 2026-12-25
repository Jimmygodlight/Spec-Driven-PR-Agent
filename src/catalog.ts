import type { Skill } from "./model";

export const practiceCsv = `session,segment,event
G1,guest,started
G1,guest,completed
G1,guest,completed
G2,guest,started
G2,guest,started
M1,member,started
M1,member,completed
M2,member,started
M2,member,completed
`;

export const projects = {
  SQL: {
    title: "Find the checkout drop-off",
    minutes: 45,
    description: "Compare guest and member checkout rates and decide where to investigate first.",
    task: "Import the CSV into a table. Count each session with a start event exactly once, even after a retry. Compute the percentage that completed in each segment.",
    deliverable: "A SQL query, both completion rates and one limitation of your recommendation.",
    check:
      "Guests completed 1 of 2 sessions (50%) and members 2 of 2 (100%). Four completion events represent three sessions. The sample cannot tell us why.",
    question: "What if every completion were logged twice?",
  },
  Python: {
    title: "Clean a messy event log",
    minutes: 60,
    description: "Turn repeated checkout events into a reliable summary of each session.",
    task: "Read the CSV in arrival order. Group by session, flag completion and count each start after the first as a retry.",
    deliverable:
      "A Python script, one row per session, a repeated-start count and a test for a session that never completes.",
    check:
      "Expect four rows and one repeated start. G2 stays incomplete and G1 counts as a single completed session.",
    question: "How would you distinguish a retry from a second purchase?",
  },
  Excel: {
    title: "Compare two checkout segments",
    minutes: 45,
    description: "Build a small dashboard that makes the denominator behind each rate visible.",
    task: "Create a table with one row per session and a 1 or 0 for completion. Use a pivot table to count sessions and average the flag by segment.",
    deliverable: "A workbook with a pivot table and a chart showing each rate and its sample size.",
    check:
      "The segment counts should add up to four. Label guests 50% (1/2) and members 100% (2/2).",
    question: "How could a small sample mislead someone?",
  },
  React: {
    title: "Build a session explorer",
    minutes: 90,
    description: "Help a teammate find incomplete checkouts without reaching for a mouse.",
    task: "Group the CSV by session. Build labeled segment and outcome filters with a reset button and a clear message when nothing matches.",
    deliverable:
      "A keyboard-friendly React view and a short walkthrough of filtering and resetting the list.",
    check:
      "Guest and incomplete should show only G2. Member and incomplete should show no results. Reset should restore all four sessions.",
    question: "How did you check focus and empty results?",
  },
} satisfies Record<
  Skill,
  {
    title: string;
    minutes: number;
    description: string;
    task: string;
    deliverable: string;
    check: string;
    question: string;
  }
>;
