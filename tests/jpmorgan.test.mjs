import assert from "node:assert/strict";
import { test } from "node:test";
import { jpmorganJobs } from "../scripts/jpmorgan.mjs";
import { isJobUrl, matchesPosting } from "../src/boards.ts";

const now = new Date("2026-12-30T12:00Z");
const listing = {
  Id: "210816694",
  Title: "2028 Summer Analyst Program",
  PrimaryLocationCountry: "US",
};
const detail = {
  ...listing,
  RequisitionType: "Campus",
  PrimaryLocation: "New York, NY, United States",
  ExternalPostedStartDate: "2026-12-28T05:00:00+00:00",
  ExternalPostedEndDate: "2027-01-03T23:59:00-05:00",
  ExternalDescriptionStr: "<p>Summer internship for students.</p>",
  ExternalQualificationsStr: "<p>Python experience</p>",
  InternalQualificationsStr: "internal only",
};
const endpoint =
  "https://jpmc.fa.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisition";
const url =
  "https://jpmc.fa.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/210816694";

function fixtures({ rows = [listing], item = detail, metadata = {} } = {}) {
  const calls = [];
  async function request(address, init) {
    calls.push(address);
    assert.equal(init.redirect, "error");
    assert.equal(init.method ?? "GET", "GET");
    assert.ok(init.signal instanceof AbortSignal);
    if (address === `${endpoint}Details?onlyData=true&finder=ById;Id=210816694,siteNumber=CX_1001`)
      return Response.json({ items: [item] });
    assert.ok(address.startsWith(`${endpoint}s?`));
    const [, Keyword, offset] = /,keyword=(internship|summer),offset=(\d+),limit=100$/.exec(
      address,
    );
    const page = {
      SiteNumber: "CX_1001",
      Keyword,
      Offset: +offset,
      TotalJobsCount: rows.length,
      requisitionList: rows.slice(+offset, +offset + 100),
      ...metadata,
    };
    return Response.json({ items: [page] });
  }
  return { calls, request };
}

test("checks one public detail across two paged searches and binds the URL to the tenant and ID", async () => {
  const staff = Array.from({ length: 100 }, (_, i) => ({
    Id: String(210100000 + i),
    Title: "Senior Intern Program Manager",
  }));
  const { calls, request } = fixtures({ rows: [...staff, listing] });
  const jobs = await jpmorganJobs(request, now);
  assert.equal(calls.length, 5);
  assert.equal(jobs.length, 1);
  const job = jobs[0];
  assert.equal(job.absolute_url, url);
  assert.equal(job.classified, true);
  assert.equal(job.first_published, "2026-12-28T05:00:00.000Z");
  assert.equal(job.application_deadline, "2027-01-04T04:59:00.000Z");
  assert.equal(job.location.name, detail.PrimaryLocation);
  assert.match(job.content, /Python/);
  assert.doesNotMatch(job.content, /internal only/);
  assert.ok(matchesPosting(url, "jpmorgan", job.id));
  assert.ok(isJobUrl(url));
  assert.equal(matchesPosting(url, "jpmorgan", "210816695"), false);
  assert.equal(isJobUrl(url.replace("CX_1001", "CX_1020")), false);
  assert.equal(isJobUrl(url.replace("jpmc.", "other.")), false);
});

test("excludes closed, future, non-campus and unsupported seasonal jobs", async () => {
  for (const patch of [
    { ExternalPostedEndDate: now.toISOString() },
    { ExternalPostedStartDate: "2027-01-02T00:00:00Z" },
    { ExternalPostedEndDate: "2027-02-30T00:00:00Z" },
    { RequisitionType: "Professional" },
    { ExternalDescriptionStr: "Summer work in internal audit" },
    { ExternalDescriptionStr: "Internship application deadline: <b>November 20, 2026</b>" },
    { ExternalDescriptionStr: "Summer internship. Apply by&nbsp;Dec 29th, 2026" },
  ]) {
    const { request } = fixtures({ item: { ...detail, ...patch } });
    assert.deepEqual(await jpmorganJobs(request, now), []);
  }
  const intern = { ...listing, Title: "Software Engineering Intern" };
  const { request } = fixtures({
    rows: [intern],
    item: {
      ...detail,
      ...intern,
      ExternalPostedEndDate: null,
      ExternalDescriptionStr: "Software program",
    },
  });
  const [role] = await jpmorganJobs(request, now);
  assert.equal(role.title, intern.Title);
  assert.equal(role.application_deadline, null);
});

test("rejects incomplete, repeated and inconsistent results before publication", async () => {
  for (const fixture of [
    { rows: [{ ...listing, Id: "12/3" }] },
    { rows: [listing, listing] },
    { metadata: { TotalJobsCount: 2 } },
    { metadata: { SiteNumber: "CX_other" } },
    { item: { ...detail, Id: "210816695" } },
    { item: { ...detail, PrimaryLocationCountry: "AU" } },
  ]) {
    const { request } = fixtures(fixture);
    await assert.rejects(jpmorganJobs(request, now), /JPMorgan/);
  }
  assert.deepEqual(await jpmorganJobs(fixtures({ rows: [] }).request, now), []);
});

test("an unavailable page fails the board without following redirects or hammering the service", async () => {
  let calls = 0;
  await assert.rejects(
    jpmorganJobs(async () => {
      calls++;
      return new Response(null, { status: 429 });
    }, now),
    /429/,
  );
  assert.equal(calls, 1);
});
