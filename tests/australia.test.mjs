import assert from "node:assert/strict";
import { test } from "node:test";
import { australianTechJobs } from "../scripts/australia.mjs";

const origin = "https://au.prosple.com";
const employer = "/graduate-employers/sample-technology";
const now = new Date("2026-12-25T00:00:00.000Z");
const created = String(Date.parse("2026-12-23T00:00:00Z") / 1000); // Detailed public pages encode Unix seconds as a string.
const deadline = "2026-12-25T11:00:01.000+11:00";
const sydney = { label: "Sydney, NSW, Australia", country: "Australia", targetingOnly: false };

function vacancy(id, changes = {}, slug = "graduate-software-developer", company = employer) {
  const url = `${company}/jobs-internships/${slug}-${id}`;
  const card = { id, url, feesApply: false, isPreRegister: false };
  const job = {
    id,
    title: "Graduate Software Developer",
    parentEmployer: { title: "Sample Technology", detailPageURL: company },
    applicationsOpen: true,
    expired: false,
    experienceRequired: false,
    applyByUrl: `https://apply.example.org/jobs/${id}`,
    applicationsOpenDate: now.toISOString(),
    applicationsCloseDate: deadline,
    applicationsCloseDateExpired: null,
    created,
    geoAddresses: [sydney],
    opportunityTypes: [{ id: "1" }],
    overview: { fullText: "<p>Build software in Java.</p>" },
    ...changes,
  };
  return { card, job };
}

// Mimic server-rendered card metadata and the public Next.js details only.
// All fixtures are in memory, including the pagination links and failure cases.
function read(rows, index, applications) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push(url);
    assert.equal(init.redirect, "error");
    assert(init.signal instanceof AbortSignal);
    const page = new URL(url);
    assert.equal(page.origin, origin);
    if (page.pathname.startsWith("/search-jobs/")) {
      const html = index ? index(page) : JSON.stringify(rows.map((r) => r.card));
      return html instanceof Response ? html : new Response(html);
    }
    const row = rows.find((r) => r.card.url === page.pathname);
    assert(row, "Unexpected detail request");
    if (row.response) return row.response;
    const data = JSON.stringify({ props: { pageProps: { opportunity: row.job } } });
    return new Response(`<script id="__NEXT_DATA__" type="application/json">${data}</script>`);
  };
  return { calls, promise: australianTechJobs(fetcher, now, async () => {}, applications) };
}

test("Australia directory accepts active local openings and keeps deadlines and source links", async () => {
  const role = vacancy("101", {
    geoAddresses: [
      sydney,
      sydney,
      { country: "Australia", label: "Perth", targetingOnly: true },
      { country: "Canada", label: "Toronto" },
    ],
  });
  const { promise, calls } = read([role]);
  assert.deepEqual(await promise, [
    {
      id: "101",
      company: "Sample Technology",
      title: role.job.title,
      careerType: "graduate",
      location: { name: sydney.label },
      absolute_url: origin + role.card.url,
      content: role.job.overview.fullText,
      first_published: new Date(Number(created) * 1000).toISOString(),
      application_deadline: deadline,
    },
  ]);
  assert.equal(calls.filter((url) => url.includes("/graduate-employers/")).length, 1);
  assert(calls.every((url) => url.startsWith(origin)));
});

test("does not fetch pre-registration, fee, senior, non-technical or direct employer postings", async () => {
  const rows = [
    vacancy("1"),
    vacancy("2"),
    vacancy("3", {}, "senior-data-engineer"),
    vacancy("4", {}, "retail-assistant"),
    vacancy("5", {}, "graduate-data-entry"),
  ];
  rows[0].card.feesApply = true;
  rows[1].card.isPreRegister = true;
  for (const company of [
    "tiktok-australia",
    "amazon-australia-new-zealand",
    "leidos-australia",
    "macquarie-technology-group",
    "maincode",
    "telstra",
    "robert-bosch-australia",
  ])
    rows.push(
      vacancy(String(rows.length + 1), {}, "software-developer", `/graduate-employers/${company}`),
    );
  const { promise, calls } = read(rows);
  assert.deepEqual(await promise, []);
  assert(calls.every((url) => url.includes("/search-jobs/")));
});

test("rechecks the location, experience, application status, date boundaries and title in the details", async () => {
  const changes = [
    { geoAddresses: [{ ...sydney, country: "Canada" }] },
    { geoAddresses: [{ ...sydney, targetingOnly: true }] },
    { experienceRequired: true },
    { applicationsOpen: false },
    { expired: true },
    { title: "Expression of Interest - Graduate Software Engineer" },
    { title: "Pre-register for graduate software engineering" },
    { applyByUrl: "http://apply.example.org/" },
    { applicationsCloseDateExpired: now.toISOString() },
    { applicationsCloseDate: "2026-12-25T11:00:00+11:00" },
    { applicationsCloseDate: "invalid" },
    { applicationsOpenDate: "2026-12-25T00:00:01Z" },
    { applicationsOpenDate: "2026-11-31T00:00:00+10:00" },
    { applicationsCloseDate: "2027-02-29T00:00:00+11:00" },
    { created: String(now.getTime() / 1000 + 1) },
    { created: "123xyz" },
    { created: null },
  ];
  assert.deepEqual(
    await read(changes.map((change, i) => vacancy(String(i + 1), change))).promise,
    [],
  );
});

test("follows public pagination once per category and distinguishes internships from junior roles", async () => {
  const junior = vacancy(
    "11",
    { title: "Junior IT Support", applicationsCloseDate: null },
    "junior-it-support",
  );
  const intern = vacancy(
    "12",
    { title: "Software Intern", opportunityTypes: [{ id: "2" }] },
    "software-intern",
  );
  const { promise, calls } = read([intern, junior], (page) => {
    if (page.searchParams.get("page") === "2") return JSON.stringify([intern.card]);
    return `${JSON.stringify([junior.card]).replaceAll('"', '\\"')}<a href="${page.pathname}?page=2">More</a>`;
  });
  const roles = await promise;
  assert.equal(roles.length, 2);
  assert.equal(roles.find((j) => j.id === "11").careerType, "entry");
  assert.equal(roles.find((j) => j.id === "11").application_deadline, null);
  assert.equal(roles.find((j) => j.id === "12").careerType, undefined);
  assert.equal(calls.filter((x) => x.includes("/graduate-employers/")).length, 2);
  assert(calls.some((x) => x.endsWith("?page=2")));
  assert.equal(new Set(calls).size, calls.length);
});

test("deduplicates relisted applications and location/title duplicates, preferring the newer post", async () => {
  const original = vacancy("21");
  const duplicate = vacancy("22", {
    created: String(Number(created) + 5),
    title: "Graduate Developer",
    applyByUrl: `${original.job.applyByUrl}?utm_medium=email#apply`,
  });
  const repost = vacancy("23", { title: "GRADUATE DEVELOPER" });
  const distinct = vacancy("24", {
    title: "Graduate Developer",
    geoAddresses: [{ ...sydney, label: "Brisbane, QLD, Australia" }],
  });
  const jobs = await read([original, duplicate, repost, distinct]).promise;
  assert.deepEqual(
    jobs.map((j) => j.id),
    ["22", "24"],
  );
  assert(jobs.every((j) => !("application" in j)));
});

test("distinguishes missing or invalid category metadata, vanished jobs and broken details", async () => {
  assert.deepEqual(await read([], () => "No jobs found").promise, []);
  for (const html of [
    "<main>Maintenance</main>",
    new Response("", { status: 500 }),
    new Response("", { status: 404 }),
  ]) {
    await assert.rejects(read([], () => html).promise);
  }
  for (const status of [404, 410]) {
    const row = vacancy("31");
    row.response = new Response("", { status });
    assert.deepEqual(await read([row]).promise, []);
  }
  for (const response of [new Response("no public metadata"), new Response("", { status: 503 })]) {
    const row = vacancy("32");
    row.response = response;
    await assert.rejects(read([row]).promise, /Incomplete/);
  }
  await assert.rejects(read([vacancy("33", { id: "99" })]).promise, /Incomplete/);
});

test("keeps a bounded search when an index keeps claiming more pages", async () => {
  const { promise, calls } = read([], (page) => {
    const next = Number(page.searchParams.get("page") ?? 1) + 1;
    return `No jobs found <a href="${page.pathname}?page=${next}">More</a>`;
  });
  assert.deepEqual(await promise, []);
  assert(calls.every((url) => Number(new URL(url).searchParams.get("page")) <= 6));
  assert(calls.some((url) => url.endsWith("?page=6")));
  const tooMany = read(Array.from({ length: 201 }, (_, i) => vacancy(String(i + 1))));
  await assert.rejects(tooMany.promise, /Unexpected volume/);
  assert(tooMany.calls.every((url) => url.includes("/search-jobs/")));
});

test("checks the Australian employer alias and expires old undated listings after 90 days", async () => {
  const parentEmployer = { title: "Sample Technology", detailPageURL: employer };
  const cutoff = now.getTime() / 1000 - 90 * 86400;
  const alias = vacancy(
    "41",
    { parentEmployer, created: String(cutoff), applicationsCloseDate: null },
    "software-programmer",
    `${employer}-australia`,
  );
  const foreign = vacancy(
    "42",
    { parentEmployer, title: "Junior Software Engineer" },
    "junior-software-engineer",
    `${employer}-hong-kong`,
  );
  const stale = vacancy("43", {
    title: "Junior Developer",
    created: String(cutoff - 1),
    applicationsCloseDate: null,
  });
  const live = vacancy("44", { title: "Graduate Data Analyst", created: String(cutoff - 1) });
  const roles = await read([alias, foreign, stale, live]).promise;
  assert.deepEqual(
    roles.map((j) => j.id),
    ["41", "44"],
  );
  assert.equal(roles[0].absolute_url, origin + alias.card.url);
});

test("supports hosted applications with stated eligibility and rejects missing application routes", async () => {
  const role = vacancy(
    "310",
    {
      title: "AI Intern",
      applyByUrl: null,
      applicationProcess: { processType: "Direct" },
      opportunityTypes: [{ id: "2" }],
      workingRights: [{ label: "Australia", children: [{ label: "Australian Citizen" }] }],
    },
    "ai-intern",
  );
  const jobs = await read([role, vacancy("311", { applyByUrl: null })]).promise;
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].absolute_url, origin + role.card.url);
  assert.match(jobs[0].content, /Listed work rights — Australian Citizen/);
});
test("collapses an employer and subsidiary advertising the same Workday requisition", async () => {
  const base = "https://sample.wd1.myworkdayjobs.com/";
  const first = vacancy("312", { applyByUrl: `${base}First/job/Sydney/Engineer_R12345` });
  const second = vacancy("313", {
    applyByUrl: `${base}Second/job/Sydney/Engineer_R12345-1`,
    parentEmployer: { title: "Another brand", detailPageURL: employer },
  });
  assert.equal((await read([first, second]).promise).length, 1);
});

test("keeps canonical shared Employment Hero destinations for deduplication only", async () => {
  const url = "https://employmenthero.com/jobs/position/sample-junior-software-engineer-ab123/";
  const refs = new Map();
  const [role] = await read(
    [vacancy("910", { applyByUrl: `${url}?source=prosple#apply` })],
    undefined,
    refs,
  ).promise;
  assert.equal(refs.get("910"), url);
  assert(!JSON.stringify(role).includes("employmenthero.com"));
});

test("checks the Adelaide mechatronics category and directly hosted robotics internship", async () => {
  const internship = vacancy(
    "991",
    {
      title: "Robotics Internship",
      applyByUrl: null,
      applicationProcess: { processType: "Direct" },
      opportunityTypes: [{ id: "2" }],
      geoAddresses: [{ ...sydney, label: "Adelaide, SA, Australia" }],
    },
    "robotics-internship",
  );
  const data = read([internship], (page) =>
    page.pathname.endsWith("/mechatronic-engineering-internships-in-adelaide-australia-179447")
      ? JSON.stringify([internship.card])
      : "No jobs found",
  );
  const jobs = await data.promise;
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].id, "991");
  assert.equal(jobs[0].careerType, undefined);
  assert.equal(jobs[0].location.name, "Adelaide, SA, Australia");
});

test("recovers internships from other categories when an index changes without counting twice", async () => {
  const role = vacancy("992", { title: "AI Intern", opportunityTypes: [{ id: "2" }] }, "ai-intern");
  const data = read([role], (page) => {
    if (!/(?:computer|data)-engineering-internships/.test(page.pathname)) return "No jobs found";
    if (page.searchParams.get("page") === "2") return JSON.stringify([role.card]);
    return `No jobs found <a href="${page.pathname}?page=2">More</a>`;
  });
  assert.deepEqual(
    (await data.promise).map((job) => job.id),
    ["992"],
  );
  assert.equal(data.calls.filter((url) => url.includes("/graduate-employers/")).length, 1);
});

test("uses public titles on generic paths but still requires a technical vacancy and a free open card", async () => {
  const title = "Graduates - Integration Engineer";
  const rows = ["201", "202", "203", "204", "205"].map((id) => {
    const role = vacancy(id, { title }, "graduates-young-professionals");
    role.card = { id, url: role.card.url, title, feesApply: false, isPreRegister: false };
    return role;
  });
  rows[1].job.title = "Graduate Retail Assistant";
  rows[2].card.feesApply = true;
  rows[3].card.isPreRegister = true;
  rows[4].card.title = "Senior Integration Engineer";
  const data = read(rows, (page) =>
    page.pathname.endsWith("/entry-level-information-technology-it-jobs-programs-in-australia-327097")
      ? JSON.stringify(rows.map((row) => row.card))
      : "No jobs found",
  );
  assert.deepEqual(
    (await data.promise).map((job) => [job.id, job.careerType]),
    [["201", "graduate"]],
  );
  assert.equal(data.calls.filter((url) => url.includes("/graduate-employers/")).length, 2);
});

test("additional city categories retain local internships and junior tech roles without marketing jobs", async () => {
  const intern = vacancy(
    "211",
    { title: "Digital Learning and Design Interns", opportunityTypes: [{ id: "2" }] },
    "digital-learning-and-design-interns",
  );
  const junior = vacancy("212", { title: "Junior Test Engineer" }, "junior-test-engineer");
  const marketing = vacancy(
    "213",
    { title: "Student Marketeer - University of Technology", opportunityTypes: [{ id: "2" }] },
    "student-marketeer-university-of-technology",
  );
  const designer = vacancy("214", { title: "Product Designer" }, "product-designer");
  const data = read([intern, junior, marketing, designer], (page) => {
    if (page.pathname.endsWith("/information-technology-it-internships-in-melbourne-australia-178441"))
      return JSON.stringify([intern.card, marketing.card]);
    if (page.pathname.endsWith("/science-technology-graduate-jobs-programs-in-sydney-australia-175986"))
      return JSON.stringify([junior.card]);
    if (page.pathname.endsWith("/ux-design-graduate-jobs-programs-in-australia-317031"))
      return JSON.stringify([designer.card]);
    return "No jobs found";
  });
  assert.deepEqual(
    (await data.promise).map((job) => [job.id, job.careerType]),
    [
      ["211", undefined],
      ["212", "entry"],
      ["214", "entry"],
    ],
  );
});
