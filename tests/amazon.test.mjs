import assert from "node:assert/strict";
import { test } from "node:test";
import { amazonEarlyJobs } from "../scripts/amazon.mjs";

const now = new Date("2026-12-25T07:00:00Z");
function job(id, title, basic = "Basic knowledge of computer hardware.", overrides = {}) {
  return {
    id_icims: String(id),
    country_code: "AUS",
    title,
    job_path: `/en/jobs/${id}/tech-role`,
    normalized_location: "Sydney, New South Wales, AUS",
    basic_qualifications: basic,
    preferred_qualifications: "Python",
    description: "Build tools.",
    posted_date: "December 3, 2026",
    ...overrides,
  };
}

function collect(...jobs) {
  return amazonEarlyJobs(async () => ({ jobs, hits: jobs.length }), now);
}

test("Australian early-career search paginates separately from the internship board", async () => {
  const offsets = [];
  const results = await amazonEarlyJobs(async (url) => {
    const { searchParams } = new URL(url);
    assert.equal(searchParams.get("normalized_country_code[]"), "AUS");
    assert.equal(searchParams.has("is_intern[]"), false);
    const offset = Number(searchParams.get("offset"));
    offsets.push(offset);
    const first = job(1, "Datacenter IT Technician Trainee");
    const jobs = offset
      ? [job(2, "Software Development Graduate", "Able to commence a role from Jan - June 2027.")]
      : [...Array(99).fill(job(3, "Software Engineer Intern")), first];
    return { jobs, hits: 101 };
  }, now);
  assert.deepEqual(offsets, [0, 100]);
  assert.deepEqual(
    results.map((j) => [j.id, j.careerType]),
    [
      ["1", "entry"],
      ["2", "graduate"],
    ],
  );
  assert.equal(results[0].absolute_url, "https://www.amazon.jobs/en/jobs/1/tech-role");
  assert.equal(results[0].location.name, "Sydney, New South Wales, Australia");
  assert.equal(results[0].first_published, "2026-12-03T00:00:00.000Z");
});

test("IT roles need an explicit early-career signal and preserve mandatory experience", async () => {
  const low = "1+ years of computer hardware troubleshooting and repair experience";
  const results = await collect(
    job(1, "Data Center IT Operations Technician", low),
    job(2, "Software Engineer", "0-1 years of programming experience"),
    job(3, "Systems Development Engineer", `${low}<br/>2+ years of Linux experience`),
    job(4, "Graduate Area Manager", low),
    job(5, "Software Engineer II", low),
    job(6, "Senior IT Support Engineer", low),
    job(7, "Network Engineer", "Computer science degree required.", {
      preferred_qualifications: low,
    }),
    job(8, "Cloud Support Engineer", "Experience administering cloud services."),
    job(9, "Software Engineer", "1+ years of software experience", {
      description: "Minimum three years of Linux experience.",
    }),
    job(10, "Graduate Software Engineer - Talent Pool"),
    job(11, "Software Engineering Co-op"),
    job(12, "IT Support Engineer", low, { company_name: "Twitch" }),
    job(13, "Data Center IT Operations Technician", low),
  );
  assert.deepEqual(
    results.map((j) => j.id),
    ["1", "2"],
  );
  assert.deepEqual(
    results.map((job) => job.careerType),
    ["oneYear", "entry"],
  );
  assert.ok(results[0].content.startsWith(low));
});

test("past graduate intakes are omitted even if the employer still lists them", async () => {
  const title = "Software Development Graduate";
  const results = await collect(
    job(1, title, "Able to commence a role from Mar to June 2026."),
    job(2, title, "Able to commence a role by 1st March 2027."),
    job(3, title, "Able to start in July 2026."),
  );
  assert.deepEqual(
    results.map((j) => j.id),
    ["2"],
  );
});

test("rejects incomplete data or mismatched countries and posting URLs", async () => {
  const title = "Software Development Graduate";
  await assert.rejects(
    amazonEarlyJobs(async () => ({ jobs: [], hits: 1 }), now),
    /Incomplete Amazon search/,
  );
  await assert.rejects(collect(job(1, title, "Degree", { country_code: "USA" })), /country/);
  await assert.rejects(
    collect(job(1, title, "Degree", { job_path: "/en/jobs/2/wrong-id" })),
    /Incomplete Amazon posting/,
  );
});
