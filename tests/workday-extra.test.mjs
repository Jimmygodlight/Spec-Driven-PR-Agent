import assert from "node:assert/strict";
import { test } from "node:test";
import { workdayJobs } from "../scripts/workday.mjs";
import { employers, matchesPosting } from "../src/boards.ts";
import { workdayBoards } from "../src/workdayBoards.ts";

const now = new Date("2026-12-30T00:00:00Z");
const au = { descriptor: "Australia", id: "a".repeat(32) };
const usa = { descriptor: "United States of America", id: "b".repeat(32) };
const abroad = { descriptor: "Canada", id: "c".repeat(32) };
const trainee = { descriptor: "Intern (Fixed Term)", id: "d".repeat(32) };
function search(locations = [au, usa, abroad], key = "locationCountry") {
  return {
    total: 7,
    facets: [
      {
        facetParameter: "locationMainGroup",
        values: [{ facetParameter: key, values: locations }],
      },
      {
        facetParameter: "workerSubType",
        values: [trainee, { descriptor: "Internal Audit", id: "e".repeat(32) }],
      },
    ],
  };
}

const path = "/job/Test-Office/Software-Intern_R-123";
const summary = { title: "2027 Software Intern", externalPath: path };
const listings = { total: 1, jobPostings: [summary] };
const metadata = (board, changes = {}) => ({
  jobPostingInfo: {
    title: summary.title,
    posted: true,
    canApply: true,
    jobPostingId: "Software-Intern_R-123",
    externalUrl: `https://${workdayBoards[board].host}/${workdayBoards[board].site}${path}`,
    location: "Austin",
    country: usa,
    startDate: "2026-12-20",
    endDate: "2027-01-11",
    jobDescription: "Build tests with Python.",
    ...changes,
  },
});
function run(board, data, calls = []) {
  return workdayJobs(
    board,
    async (url, init) => {
      assert.equal(init.redirect, "error");
      assert.ok(init.signal instanceof AbortSignal);
      calls.push({ url, payload: init.body ? JSON.parse(init.body) : null });
      const item = data.shift();
      assert.ok(item, "Unexpected Workday request");
      return item instanceof Response ? item : Response.json(item);
    },
    now,
  );
}

test("all expanded Workday sites share the browser's strict posting allowlist", async () => {
  for (const [board, { company }] of Object.entries(workdayBoards)) {
    const url = metadata(board).jobPostingInfo.externalUrl;
    assert.equal(employers[board].company, company);
    assert.equal(matchesPosting(url, board, "R-123"), true);
    assert.equal(matchesPosting(`${url}?redirect=elsewhere`, board, "R-123"), false);
    assert.equal(matchesPosting(url, board, "R-124"), false);
    assert.deepEqual(await run(board, [{ total: 0, jobPostings: [], facets: [] }]), []);
  }
});

test("resolves country and subtype IDs, paginates and deduplicates public details", async () => {
  const calls = [];
  const first = [summary, ...Array.from({ length: 19 }, () => ({ title: "Internal Audit" }))];
  const roles = await run(
    "nvidia",
    [
      search([au, usa, abroad], "locationHierarchy1"),
      { total: 21, jobPostings: first },
      { total: 0, jobPostings: [summary] },
      metadata("nvidia"),
    ],
    calls,
  );
  assert.equal(calls.length, 4);
  assert.equal(calls[0].payload.searchText, "intern");
  assert.deepEqual(calls[1].payload.appliedFacets, {
    locationHierarchy1: [au.id, usa.id],
    workerSubType: [trainee.id],
  });
  assert.equal(calls[2].payload.offset, 20);
  assert.equal(roles.length, 1);
  assert.equal(roles[0].location.name, "Austin, United States");
  assert.equal(roles[0].first_published, "2026-12-20T00:00:00.000Z");
  assert.equal(roles[0].application_deadline, null);
  assert.equal(roles[0].careerType, undefined);
});

test("rechecks country and current availability and drops past intakes and unrelated staff jobs", async () => {
  for (const changes of [
    { country: abroad },
    { country: undefined },
    { posted: false },
    { canApply: false },
    { startDate: "2027-01-02" },
    { endDate: "2026-12-29" },
    { title: "Summer Intern 2025" },
    { title: "2026 Summer Intern" },
    { title: "Internship Program Manager" },
    { title: "Intern Talent Pool" },
    { title: "EOI – Intern" },
    { title: "Internship pre-registration" },
    { title: "Summer Intern Networking Event" },
    { title: "Internal Auditor" },
  ])
    assert.deepEqual(await run("adobe", [search(), listings, metadata("adobe", changes)]), []);
  const [role] = await run("generalmotors", [
    search(),
    listings,
    metadata("generalmotors", {
      country: au,
      title: "Planning Co-op",
      location: "Port Melbourne, Victoria",
      startDate: null,
    }),
  ]);
  assert.equal(role.location.name, "Port Melbourne, Victoria, Australia");
  assert.equal(role.first_published, null);
  const [global] = await run("salesforce", [
    search(),
    listings,
    metadata("salesforce", { country: abroad, location: "Toronto" }),
  ]);
  assert.equal(global.location.name, "Toronto, Canada");
});

test("office-only searches, unclassified boards and alternate public site URLs stay on approved origins", async () => {
  const calls = [];
  const office = { descriptor: "US, Oregon, Hillsboro", id: usa.id };
  await run("intel", [search([office, abroad], "locations"), listings, metadata("intel")], calls);
  assert.deepEqual(calls[1].payload.appliedFacets.locations, [office.id]);
  const broad = search();
  broad.facets.pop();
  const [role] = await run("wf", [broad, listings, metadata("wf")], calls);
  assert.equal(calls[4].payload.searchText, "internship");
  assert.equal(calls[5].url, `https://wf.wd1.myworkdayjobs.com/wday/cxs/wf/WellsFargoJobs${path}`);
  assert.equal(
    role.absolute_url,
    `https://wd1.myworkdaysite.com/recruiting/wf/WellsFargoJobs${path}`,
  );
});

test("rejects malformed categories, missing coverage, incomplete pages and mismatched details", async () => {
  await assert.rejects(run("adobe", [search([{ ...usa, id: "bad" }])]), /facet IDs/);
  await assert.rejects(run("adobe", [{ total: 1, facets: [] }]), /countries/);
  await assert.rejects(
    run("adobe", [search(), { total: 5, jobPostings: [summary] }]),
    /Incomplete/,
  );
  await assert.rejects(run("adobe", [search(), listings, metadata("nvidia")]), /Mismatched/);
  await assert.rejects(
    run("adobe", [
      search(),
      {
        total: 1,
        jobPostings: [{ ...summary, externalPath: "/job/../bad_R-123" }],
      },
    ]),
    /posting path/,
  );
  assert.deepEqual(await run("adobe", [search([abroad])]), []);
});

test("a transient service error retries once, while denial is final", async () => {
  const calls = [];
  assert.deepEqual(
    await run("intel", [new Response(null, { status: 503 }), { total: 0, jobPostings: [] }], calls),
    [],
  );
  assert.equal(calls.length, 2);
  await assert.rejects(run("intel", [new Response(null, { status: 403 })], calls), /403/);
  assert.equal(calls.length, 3);
});

test("rejects an excessive intake before opening any details", async () => {
  const jobs = Array.from({ length: 126 }, (_, index) => ({
    title: "Software Intern",
    externalPath: `/job/Office/Intern_R-${index}`,
  }));
  const pages = [];
  for (let offset = 0; offset < jobs.length; offset += 20)
    pages.push({ total: offset ? 0 : jobs.length, jobPostings: jobs.slice(offset, offset + 20) });
  const calls = [];
  await assert.rejects(run("adobe", [search(), ...pages], calls), /detail count/);
  assert.equal(calls.length, pages.length + 1);
  assert.ok(calls.every(({ url }) => url.endsWith("/jobs")));
});

test("mixed boards query Australia even without intern matches and keep the local stage", async () => {
  const calls = [];
  const title = "Graduate Software Engineer";
  const local = { total: 1, jobPostings: [{ ...summary, title }] };
  const details = metadata("riotinto", { title, country: au, location: "Perth" });
  const empty = { total: 0, jobPostings: [] };
  const [job] = await run("riotinto", [search(), local, empty, details], calls);
  assert.equal(calls[0].payload.searchText, "");
  assert.deepEqual(calls[1].payload.appliedFacets, { locationCountry: [au.id] });
  assert.deepEqual(calls[2].payload.appliedFacets.locationCountry, [au.id, usa.id]);
  assert.equal(
    calls[3].url,
    `https://riotinto.wd3.myworkdayjobs.com/wday/cxs/riotinto/RioTinto_Careers${path}`,
  );
  assert.equal(job.location.name, "Perth, Australia");
  assert.equal(job.careerType, "graduate");
  assert.equal(job.absolute_url, details.jobPostingInfo.externalUrl);
  assert.equal(matchesPosting(job.absolute_url, "riotinto", job.id), true);
  for (const changes of [{ country: usa }, { title: "IT Support Trainee" }, { canApply: false }]) {
    const changed = metadata("riotinto", { ...details.jobPostingInfo, ...changes });
    assert.deepEqual(await run("riotinto", [search(), local, empty, changed]), []);
  }
});

test("mixed boards deduplicate placement details and reject unrelated traineeships", async () => {
  const calls = [];
  const [job] = await run(
    "cba",
    [search(), listings, listings, metadata("cba", { country: au, location: "Sydney" })],
    calls,
  );
  assert.equal(job.location.name, "Sydney, Australia");
  assert.equal(calls.length, 4);
  const title = "NDT Technician Trainee";
  assert.deepEqual(
    await run("thales", [
      search(),
      { total: 1, jobPostings: [{ title, externalPath: path }] },
      { total: 0, jobPostings: [] },
      metadata("thales", {
        title,
        country: au,
        location: "Benalla",
        jobDescription: "Our group works in cybersecurity. This technician works in radiography.",
      }),
    ]),
    [],
  );
});

test("without country facets the employer's individual posting must still be in Australia or the US", async () => {
  const facets = search();
  facets.facets.shift();
  for (const country of [au, usa, abroad, null]) {
    const calls = [];
    const roles = await run(
      "capitalone",
      [facets, listings, metadata("capitalone", { country })],
      calls,
    );
    assert.deepEqual(calls[1].payload.appliedFacets, { workerSubType: [trainee.id] });
    assert.equal(roles.length, Number(country === au || country === usa));
  }
});

test("active application flags cannot override a past printed deadline or a closed intake", async () => {
  for (const [board, jobDescription] of [
    ["amat", "Please apply by October 31, 202</span><span>6</span>."],
    ["bmo", "<p>Application Deadline:</p><p>12/27/2026</p>"],
    ["bmo", "Application Deadline: 02/30/2027"],
    ["takeda", "Applications will be accepted between November 7th - November 30th"],
    ["united", "Applications have closed."],
    ["3m", "We are no longer accepting applications."],
  ])
    assert.deepEqual(await run(board, [search(), listings, metadata(board, { jobDescription })]), []);
  const [open] = await run("bmo", [
    search(),
    listings,
    metadata("bmo", { jobDescription: "Application Deadline: 01/14/2027" }),
  ]);
  assert.equal(open.application_deadline, null);
});

test("Australian and US searches share one board budget before requesting details", async () => {
  const calls = [];
  await assert.rejects(
    run("cba", [search(), listings, { total: 500, jobPostings: Array(20).fill(summary) }], calls),
    /Incomplete Workday/,
  );
  assert.equal(calls.length, 3);
  assert.ok(calls.every(({ url }) => url.endsWith("/jobs")));
});

test("dual searches keep the Australian detail cap before the US query", async () => {
  const calls = [];
  const graduates = Array.from({ length: 31 }, (_, index) => ({
    title: "Graduate Software Engineer",
    externalPath: `/job/Sydney/Graduate_R-${index}`,
  }));
  await assert.rejects(
    run(
      "resmed",
      [
        search(),
        { total: 31, jobPostings: graduates.slice(0, 20) },
        { total: 0, jobPostings: graduates.slice(20) },
      ],
      calls,
    ),
    /detail count/,
  );
  assert.equal(calls.length, 3);
  assert.ok(calls.every(({ url }) => url.endsWith("/jobs")));
});
