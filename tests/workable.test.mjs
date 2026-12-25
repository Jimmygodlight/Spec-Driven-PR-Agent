import assert from "node:assert/strict";
import { test } from "node:test";
import { workableJobs } from "../scripts/workable.mjs";

const row = {
  shortcode: "C441703551",
  title: "Service Desk Agent",
  experience: "Entry level",
  country: "Australia",
  city: "Modbury",
  state: "South Australia",
  description: "Help customers troubleshoot hardware issues.",
  published_on: "2026-12-21",
  url: "https://apply.workable.com/j/C441703551",
};

function collect(...jobs) {
  return workableJobs("datacom1", async (url) => {
    assert.equal(url, "https://apply.workable.com/api/v1/widget/accounts/datacom1?details=true");
    return { name: "Datacom", jobs };
  });
}

test("Workable merges Australian office rows and generates a company-specific application link", async () => {
  const jobs = await collect(
    row,
    row,
    { ...row, city: "Tea Tree Gully" },
    { ...row, country: "New Zealand", city: "Auckland" },
  );
  assert.deepEqual(jobs, [
    {
      id: row.shortcode,
      title: row.title,
      absolute_url: "https://apply.workable.com/datacom1/j/C441703551/",
      location: {
        name: "Modbury, South Australia, Australia; Tea Tree Gully, South Australia, Australia",
      },
      content: row.description,
      first_published: "2026-12-21T00:00:00.000Z",
      application_deadline: null,
      careerType: "entry",
    },
  ]);
});

test("Workable requires a technical entry role and excludes higher minimums even for L1 support", async () => {
  const levelOne = { ...row, title: "L1 IT Support Engineer", experience: "Associate" };
  assert.equal((await collect(levelOne)).length, 1);
  assert.deepEqual(
    await collect(
      { ...levelOne, description: "Minimum of <b>5</b> years of experience in IT." },
      { ...row, description: "Required: 2+ years in an MSP." },
      { ...row, title: "Customer Service Representative" },
      { ...row, title: "Senior Service Desk Agent" },
      { ...row, title: "Project Coordinator" },
      { ...row, experience: "Associate" },
      { ...row, experience: "Mid-Senior level" },
      { ...row, country: "New Zealand" },
    ),
    [],
  );
});

test("Workable rejects invalid account identity, links and publication dates", async () => {
  await assert.rejects(
    workableJobs("other", async () => ({ jobs: [] })),
    /Unknown/,
  );
  await assert.rejects(
    workableJobs("datacom1", async () => ({ name: "Other", jobs: [] })),
    /account/,
  );
  await assert.rejects(collect({ ...row, url: `${row.url}?redirect=elsewhere` }), /posting/);
  await assert.rejects(collect({ ...row, shortcode: "../other" }), /posting/);
  await assert.rejects(collect({ ...row, published_on: "2026-02-30" }), /date/);
  await assert.rejects(collect(row, { ...row, title: "Desktop Support Engineer" }), /titles/);
  assert.equal((await collect({ ...row, published_on: null }))[0].first_published, null);
});
