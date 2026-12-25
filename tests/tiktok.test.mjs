import assert from "node:assert/strict";
import { test } from "node:test";
import { tiktokJobs } from "../scripts/tiktok.mjs";

const now = new Date("2026-12-23T12:00:00.000Z");
const deadline = "2027-03-02T08:00:00.000Z";
const origin = "https://lifeattiktok.com";
const index = "https://au.prosple.com/graduate-employers/tiktok-australia/jobs-internships";
const id = (n) => `12345678901234567${String(n).padStart(2, "0")}`;
function row(n, patch = {}) {
  return {
    parentEmployer: { title: "TikTok Australia" },
    expired: false,
    applicationsOpen: true,
    applicationsOpenDate: null,
    applicationsCloseDate: deadline,
    geoAddresses: [{ country: "Australia", locality: "Sydney", targetingOnly: false }],
    applicationProcess: { applyByUrl: `${origin}/search/${id(n)}` },
    ...patch,
  };
}
function directory(opportunities, resultCount = opportunities.length) {
  const queries = [{ state: { data: { opportunitiesSearch: { opportunities, resultCount } } } }];
  const json = JSON.stringify({ props: { pageProps: { dehydratedState: { queries } } } });
  return new Response(`<script id="__NEXT_DATA__" type="application/json">${json}</script>`);
}
function page(n, title = "Software Engineer Intern", city = "Sydney") {
  return `<h1 class="title">${title}</h1>
  <span>${city}</span><span>${title.includes("Intern") ? "Intern" : "Regular"}</span>
  <a href="${origin}/resume/${id(n)}/apply"><span>Apply Now</span></a>
  <h4>Responsibilities</h4><p>Build dashboards.</p>
  <h4>Requirements</h4><p>Familiarity with SQL.</p>
  <script>irrelevant script text</script><h4>Job Information</h4>`;
}
test("TikTok uses the verified title and direct posting URL, keeping different IDs for similar jobs", async () => {
  const titles = [
    "Software Engineer Intern",
    "Software Engineer Intern",
    "Data Engineer Graduate",
    "Junior IT Support",
  ];
  const jobs = await tiktokJobs(async (url, opts) => {
    assert.equal(opts.redirect, "error");
    assert(opts.signal instanceof AbortSignal);
    if (url === index) return directory(titles.map((_, i) => row(i)));
    const n = Number(url.slice(-2));
    return new Response(page(n, titles[n]));
  }, now);
  assert.deepEqual(
    jobs.map((j) => j.title),
    titles,
  );
  assert.deepEqual(
    jobs.map((j) => j.careerType),
    [undefined, undefined, "graduate", "entry"],
  );
  for (const [n, job] of jobs.entries()) {
    assert.equal(job.id, id(n));
    assert.equal(job.location.name, "Sydney, Australia");
    assert.equal(job.absolute_url, `${origin}/search/${id(n)}`);
    assert.equal(job.first_published, null);
    assert.equal(job.application_deadline, deadline);
    assert.match(job.content, /SQL/);
    assert.doesNotMatch(job.content, /irrelevant/);
  }
});
test("TikTok skips closed, not-yet-open, offsite and non-Australian records before requesting details", async () => {
  const rows = [
    row(0, { expired: true }),
    row(1, { applicationsOpen: false }),
    row(2, { applicationsOpenDate: deadline }),
    row(3, { applicationsCloseDate: now.toISOString() }),
    row(4, { applicationsCloseDate: "unknown" }),
    row(5, { parentEmployer: { title: "Other" } }),
    row(6, { geoAddresses: [{ country: "Canada", locality: "Sydney", targetingOnly: false }] }),
    row(7, { applicationProcess: { applyByUrl: `${origin}.example.org/search/${id(7)}` } }),
    row(8, { applicationProcess: { applyByUrl: `${origin}/search/${id(8)}?redirect=test` } }),
    row(9, { applicationProcess: { applyByUrl: `${origin}/search/123` } }),
  ];
  const jobs = await tiktokJobs(async (url) => {
    assert.equal(url, index);
    return directory(rows);
  }, now);
  assert.deepEqual(jobs, []);
});
test("TikTok employer availability, city and exact application ID override directory entries", async () => {
  const pages = [
    "<h1>This role is no longer available</h1>",
    page(2),
    page(2, "Data Engineer Graduate", "Toronto"),
    page(3, "Sales Graduate"),
    page(4, "Senior Software Engineer"),
    page(5, "Lead Engineer Graduate"),
    page(6).replace("Apply Now", "Closed"),
    new Response(null, { status: 410 }),
    page(8)
      .replace("Apply Now", "Closed")
      .replace("</a>", '</a><a href="https://example.org/">Apply Now</a>'),
  ];
  const jobs = await tiktokJobs(async (url) => {
    if (url === index) return directory(pages.map((_, n) => row(n)));
    const body = pages[Number(url.slice(-2))];
    return typeof body === "string" ? new Response(body) : body;
  }, now);
  assert.deepEqual(jobs, []);
});
test("TikTok checks overlapping directory pages once per posting ID", async () => {
  const ids = [];
  const jobs = await tiktokJobs(async (url) => {
    if (url === index)
      return directory(
        Array.from({ length: 12 }, (_, n) => row(n)),
        13,
      );
    if (url === `${index}?start=6`)
      return directory(
        Array.from({ length: 7 }, (_, n) => row(n + 6)),
        13,
      );
    const n = Number(url.slice(-2));
    ids.push(n);
    return new Response(page(n));
  }, now);
  assert.equal(jobs.length, 13);
  assert.equal(new Set(ids).size, 13);
  assert.equal(ids.length, 13);
});
test("TikTok rejects partial or oversized directories, invalid details and server failures", async () => {
  for (const response of [directory([], 121), directory([row(0)], 2), new Response("unexpected")]) {
    await assert.rejects(tiktokJobs(async () => response, now));
  }
  for (const response of [
    new Response("incomplete listing"),
    new Response(null, { status: 503 }),
  ]) {
    await assert.rejects(
      tiktokJobs(async (url) => (url === index ? directory([row(0)]) : response), now),
    );
  }
});
