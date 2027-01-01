import assert from "node:assert/strict";
import { test } from "node:test";
import { heroJobs, withoutHeroDuplicates } from "../scripts/au-extra.mjs";
import { isJobUrl, matchesPosting, parseFeed } from "../src/boards.ts";

const host = "https://employmenthero.com";
const slug = "example-junior-software-engineer-abc12";
const url = `${host}/jobs/position/${slug}/`;
const id = "1234abcd-4321-4321-8765-1234567890ab";
const now = new Date("2026-12-27T10:00:00Z");
const index = `<sitemapindex><loc>${host}/wp-sitemap-positions-1.xml</loc></sitemapindex>`;
const map = `<urlset><loc>${url}</loc></urlset>`;
const noDelay = async () => {};
function detail(changes = {}, level = "Entry Level") {
  const job = {
    "@type": "JobPosting",
    title: "Junior Software Engineer",
    description: "Build web experiences with React.",
    hiringOrganization: { name: "Example" },
    jobLocation: {
      address: {
        addressCountry: "AU",
        addressRegion: "New South Wales",
        addressLocality: "Chatswood",
      },
    },
    datePosted: "2026-12-15",
    ...changes,
  };
  return `<link rel="canonical" href="${url}">
    <button class="job-apply-button" data-friendly-id="${slug}" data-careerbeacon-demo-job="">Apply now</button>
    <button data-job-id="${id}">Report this job</button>
    <script type="application/ld+json">${JSON.stringify(job)}</script>
    <div class="role-type">Permanent • Full-time • ${level}</div>`;
}
function read(page, xml = map, root = index) {
  const calls = [];
  const promise = heroJobs(
    async (address, init) => {
      calls.push(address);
      assert.equal(init.redirect, "error");
      assert(init.signal instanceof AbortSignal);
      if (address === `${host}/wp-sitemap.xml`) return new Response(root);
      if (address === `${host}/wp-sitemap-positions-1.xml`) return new Response(xml);
      assert.equal(address, url);
      return page instanceof Response ? page : new Response(page);
    },
    now,
    noDelay,
  );
  return { calls, promise };
}

test("Employment Hero verifies a listing and preserves source facts and exact timestamps", async () => {
  const validThrough = "2026-12-31T23:00:00+11:00";
  const follow = read(
    detail({ validThrough }),
    `<urlset><loc>${url}</loc><loc>${url}</loc><loc>${url.replace("hero.com", "hero.com.example")}</loc><loc>${url}?apply=1</loc></urlset>`,
  );
  const [job] = await follow.promise;
  assert.equal(follow.calls.length, 3);
  assert.equal(job.id, id);
  assert.equal(job.company, "Example");
  assert.equal(job.careerType, "entry");
  assert.equal(job.location.name, "Chatswood, New South Wales, Australia");
  assert.equal(job.application_deadline, "2026-12-31T12:00:00.000Z");
  assert.equal(job.first_published, "2026-12-15T00:00:00.000Z");
  assert.equal(job.absolute_url, url);
  assert(isJobUrl(url));
  assert(!matchesPosting(url, "employmenthero", "abc"));
  const row = {
    id,
    board: "employmenthero",
    company: job.company,
    title: job.title,
    location: job.location.name,
    url,
    publishedAt: job.first_published,
    deadline: job.application_deadline,
    careerType: job.careerType,
    excerpt: job.content,
  };
  const feed = {
    version: 1,
    checkedAt: now.toISOString(),
    boards: ["employmenthero"],
    jobs: [row],
  };
  assert.equal(parseFeed(feed).jobs.length, 1);
  for (const bad of [
    url.replace("https", "http"),
    url.replace("employmenthero.com", "employmenthero.com.example"),
    `${url}?x`,
    `${url}#apply`,
    `${url}../`,
    url.replace(slug, "%2f"),
  ]) {
    assert(!isJobUrl(bad));
    assert.throws(() => parseFeed({ ...feed, jobs: [{ ...row, url: bad }] }));
  }
  assert.throws(() => parseFeed({ ...feed, jobs: [{ ...row, company: "" }] }));
});

test("distinguishes graduate, internship, one-year and entry without treating all support jobs as junior", async () => {
  for (const [fields, level, stage] of [
    [{ title: "Graduate AI Engineer" }, "Associate", "graduate"],
    [{ title: "Software Engineer Intern" }, "Internship", undefined],
    [
      { title: "Support Engineer", description: "At least 1–2 years of experience in IT." },
      "Entry Level",
      "oneYear",
    ],
    [
      { title: "Software Engineer", description: "0–2 years of experience." },
      "Entry Level",
      "entry",
    ],
    [{ title: "IT Support Trainee" }, "Associate", "entry"],
  ]) {
    const [role] = await read(detail(fields, level)).promise;
    assert(role);
    assert.equal(role.careerType, stage);
    assert.equal(role.application_deadline, null);
  }
});

test("checks AI automation, M365 and data analytics listings against the employer's stage", async () => {
  for (const [label, title, level, stage] of [
    ["ai-automation-coordinator", "AI Automation Coordinator", "Entry Level", "entry"],
    ["graduate-m365-consultant", "Graduate M365 Consultant", "Associate", "graduate"],
    ["graduate-data-analytics", "Graduate Data & Analytics", "Graduate", "graduate"],
    ["ai-automation-engineer", "AI Automation Engineer", "Associate", null],
  ]) {
    const path = map.replace("junior-software-engineer", label);
    const page = detail({ title }, level).replaceAll("junior-software-engineer", label);
    const jobs = await heroJobs(
      async (address) => {
        if (address === url.replace("junior-software-engineer", label)) return new Response(page);
        return new Response(address.endsWith("/wp-sitemap.xml") ? index : path);
      },
      now,
      noDelay,
    );
    assert.deepEqual(jobs.map((job) => job.careerType), stage ? [stage] : []);
  }
});

test("distinguishes an employer's trading history from candidate experience requirements", async () => {
  const history = "We are a group of companies with over 20 years’ experience.";
  for (const [requirement, stage] of [
    ["", "entry"],
    ["Requires 1 year of service desk experience.", "oneYear"],
    ["Requires two years of desktop experience.", null],
    ["Seeking a technician with over 3 years’ experience.", null],
  ]) {
    const description = `${history} ${requirement}`;
    const jobs = await read(detail({ title: "IT Service Desk Analyst", description })).promise;
    assert.deepEqual(jobs.map((job) => job.careerType), stage ? [stage] : []);
  }
});

test("omits closed, speculative, malformed, foreign and too-experienced roles", async () => {
  for (const fields of [
    { title: "Senior Developer" },
    { title: "IT Support Manager" },
    { title: "Junior Cashier" },
    { title: "Software Engineer Expression of Interest" },
    {
      jobLocation: {
        address: { addressCountry: "NZ", addressRegion: "Otago", addressLocality: "Dunedin" },
      },
    },
    { datePosted: "2026-09-28" },
    { datePosted: "2026-12-28" },
    { datePosted: "2026-11-31" },
    { validThrough: now.toISOString() },
    { validThrough: "2026-12-27" },
    { description: "<p>Applications close: </p>29 October 2026" },
    { description: "Applications closed." },
    { description: "Placement fee applies." },
    { description: "At least two years of experience." },
    { description: "3+ years of commercial software development experience." },
  ])
    assert.deepEqual(await read(detail(fields)).promise, [], JSON.stringify(fields));
  for (const page of [
    detail({}, "Senior"),
    detail({ title: "Support Engineer" }, "Associate"),
    detail().replace("job-apply-button", "closed"),
    detail().replace("<button", "<button disabled"),
    new Response(null, { status: 404 }),
    new Response(null, { status: 410 }),
  ]) {
    assert.deepEqual(await read(page).promise, []);
  }
});

test("fails closed on broken pagination, runaway volume, source outages and mismatched details", async () => {
  for (const input of [
    read(detail(), map, index.replace("-1.xml", "-2.xml")),
    read(detail(), map, "<html>Unavailable</html>"),
    read(detail(), "<urlset>"),
    read(
      detail(),
      `<urlset>${Array.from({ length: 61 }, (_, i) => `<loc>${url.replace("abc12", `post-${i}`)}</loc>`).join("")}</urlset>`,
    ),
    read(detail().replace(url, `${url}other`)),
    read(detail().replace(id, "not-an-id")),
    read(detail().replace('data-friendly-id="', 'data-friendly-id="another')),
    read(new Response(null, { status: 503 })),
  ])
    await assert.rejects(input.promise, /Employment Hero/);
});

test("keeps one copy of mirrored postings across sources and distinct regional openings", () => {
  const direct = {
    company: "Example Pty Ltd",
    title: "Junior Software Engineer",
    location: "Chatswood, New South Wales, Australia",
    url,
    board: "employmenthero",
  };
  const mirror = {
    company: "Other trading name",
    title: "Software developer",
    location: "Sydney, Australia",
    board: "prosple",
    id: "123",
  };
  const other = { ...direct, location: "Perth, WA, Australia", url: url.replace("abc12", "abc13") };
  const refs = new Map([["123", url]]);
  assert.deepEqual(withoutHeroDuplicates([direct, mirror, other], refs), [mirror, other]);
  assert.deepEqual(withoutHeroDuplicates([direct, other], refs), [direct, other]);
  const duplicate = {
    ...direct,
    company: "Example",
    title: "JUNIOR SOFTWARE ENGINEER",
    location: "Chatswood, NSW, Australia",
    board: "another",
  };
  assert.deepEqual(withoutHeroDuplicates([direct, duplicate, other], refs), [duplicate, other]);
});
