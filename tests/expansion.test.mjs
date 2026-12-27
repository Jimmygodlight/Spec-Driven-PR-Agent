import assert from "node:assert/strict";
import { test } from "node:test";
import { amazonJobs } from "../scripts/amazon.mjs";
import { excerpt } from "../scripts/refresh.mjs";
import { leverJobs } from "../scripts/sources.mjs";
import { isJobUrl, matchesPosting } from "../src/boards.ts";
import { findSkills } from "../src/searchSkills.ts";

const leverId = "11111111-2222-4333-8444-555555555555";
const leverUrl = `https://jobs.lever.co/waabi/${leverId}`;

test("Lever keeps remote locations, commitment and qualification lists without inventing dates", async () => {
  const [job] = await leverJobs("waabi", async (url) => {
    assert.equal(url, "https://api.lever.co/v0/postings/waabi?mode=json");
    return [
      {
        id: leverId,
        hostedUrl: leverUrl,
        text: "Software Engineer",
        createdAt: 1700000000000,
        categories: {
          location: "Toronto",
          allLocations: ["Toronto", "Seattle"],
          commitment: "Internship",
        },
        workplaceType: "remote",
        descriptionPlain: "Build tools.",
        lists: [{ content: "<li>Experience with C++</li>" }],
        additionalPlain: "Linux preferred.",
      },
    ];
  });
  assert.equal(job.id, leverId);
  assert.equal(job.absolute_url, leverUrl);
  assert.equal(job.classified, true);
  assert.equal(job.location.name, "Remote · Toronto; Seattle");
  assert.equal(job.first_published, null);
  assert.deepEqual(skillNames(excerpt(job.content)), ["C++", "Linux"]);
});

test("Lever distinguishes empty boards from invalid or incomplete responses", async () => {
  assert.deepEqual(await leverJobs("waabi", async () => []), []);
  await assert.rejects(
    leverJobs("waabi", async () => ({ jobs: [] })),
    /Invalid Lever/,
  );
  await assert.rejects(
    leverJobs("waabi", async () => [{ id: leverId }]),
    /Missing Lever/,
  );
});

const internship = {
  id_icims: "12345678",
  country_code: "AUS",
  title: "Business Analyst Intern",
  normalized_location: "Sydney, New South Wales, AUS",
  job_path: "/en/jobs/12345678/business-analyst-intern",
  posted_date: "December 15, 2026",
  description: "Analyze sales.",
  basic_qualifications: "Excel",
  preferred_qualifications: "SQL",
};
const amazonUrl = `https://www.amazon.jobs${internship.job_path}`;

test("Amazon checks Australia and the US, paginates, drops staff roles and deduplicates listings", async () => {
  const calls = [];
  const jobs = await amazonJobs(async (url) => {
    const { origin, pathname, searchParams: query } = new URL(url);
    assert.equal(origin + pathname, "https://www.amazon.jobs/en/search.json");
    assert.equal(query.get("is_intern[]"), "1");
    assert.equal(query.get("result_limit"), "100");
    const country = query.get("normalized_country_code[]");
    const offset = Number(query.get("offset"));
    calls.push([country, offset]);
    if (country === "AUS") return { hits: 1, jobs: [internship] };
    const us = {
      ...internship,
      country_code: "USA",
      id_icims: "12345679",
      job_path: "/en/jobs/12345679/business-analyst-intern",
      normalized_location: "Seattle, Washington, USA",
      posted_date: "Yesterday",
    };
    const staff = { ...us, title: "Internship Program Manager" };
    if (!offset) return { hits: 101, jobs: [us, ...Array(99).fill(staff)] };
    return {
      hits: 101,
      jobs: [
        { ...us, id_icims: "12345680", job_path: "/en/jobs/12345680/business-analyst-intern" },
      ],
    };
  });
  assert.deepEqual(calls, [
    ["AUS", 0],
    ["USA", 0],
    ["USA", 100],
  ]);
  assert.deepEqual(
    jobs.map((job) => job.id),
    ["12345678", "12345679"],
  );
  assert.equal(jobs[0].absolute_url, amazonUrl);
  assert.equal(jobs[0].location.name, "Sydney, New South Wales, Australia");
  assert.equal(jobs[0].first_published, "2026-12-15T00:00:00.000Z");
  assert.equal(jobs[1].first_published, null);
  assert.deepEqual(skillNames(jobs[0].content), ["SQL", "Excel"]);
});

test("Amazon refuses partial coverage, incorrect countries and mismatched job IDs", async () => {
  assert.deepEqual(await amazonJobs(async () => ({ hits: 0, jobs: [] })), []);
  await assert.rejects(
    amazonJobs(async () => ({ hits: 2, jobs: [internship] })),
    /Incomplete Amazon search/,
  );
  await assert.rejects(
    amazonJobs(async () => ({ hits: 1, jobs: [internship] })),
    /country/,
  );
  await assert.rejects(
    amazonJobs(async () => ({ hits: 1, jobs: [{ ...internship, id_icims: "999" }] })),
    /Incomplete Amazon internship/,
  );
});

test("Only canonical employer links with matching board and posting IDs pass validation", () => {
  for (const [url, board, id, otherId] of [
    [leverUrl, "waabi", leverId, leverId.replace("1111", "4444")],
    [amazonUrl, "amazon", internship.id_icims, "12345679"],
  ]) {
    assert.ok(matchesPosting(url, board, id));
    assert.ok(isJobUrl(url));
    assert.equal(matchesPosting(url, board, otherId), false);
    for (const unsafe of [
      url.replace("https:", "http:"),
      url.replace(new URL(url).hostname, "example.org"),
      `${url}?redirect=elsewhere`,
      url.replace(id, "bad-id"),
    ]) {
      assert.equal(matchesPosting(unsafe, board, id), false);
      assert.equal(isJobUrl(unsafe), false);
    }
  }
  assert.equal(matchesPosting(leverUrl, "zoox", leverId), false);
});

function skillNames(text) {
  return findSkills(text).map((hit) => hit.name);
}

test("Short excerpts retain evidence even for skills at the end of long paragraphs and in titles", () => {
  const filler = "Learn from your teammates and contribute to project delivery ".repeat(40);
  const body = `<p>Use SQL.</p><p>${filler}Advanced Excel, Power BI and K8s ${filler} C# and C++</p>`;
  const result = excerpt(body, "Python Intern");
  assert.ok(result.length <= 650);
  assert.match(result, /Advanced Excel, Power BI and K8s/);
  assert.deepEqual(skillNames(result).sort(), [
    "C#",
    "C++",
    "Excel",
    "Kubernetes",
    "Power BI",
    "Python",
    "SQL",
  ]);
});

test("General office experience, verbs and partial names do not imply additional skills", () => {
  const text =
    "Use Microsoft Office. You will excel in teams and react to change. Build JavaScript tools for GitHub.";
  assert.deepEqual(skillNames(text), ["JavaScript"]);
  assert.deepEqual(skillNames(excerpt(text)), ["JavaScript"]);
});

test("ignores hidden scripts, comments and styles when building skill evidence", () => {
  const text = [
    "&lt;script&gt;const stack = 'Python';&lt;/script&gt;",
    "<!-- SQL is not on the page -->",
    "<style>.react { display: none; }</style>",
    "<p>Develop software using Java.</p>",
  ].join("\n");
  assert.equal(excerpt(text), "Develop software using Java.");
});
