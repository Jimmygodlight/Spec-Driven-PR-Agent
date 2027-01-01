import assert from "node:assert/strict";
import { test } from "node:test";
import { collect, previousSnapshot } from "../scripts/refresh.mjs";
import { changesSince, employers, isJobUrl, parseFeed } from "../src/boards.ts";

const now = new Date("2026-12-21T15:00:00.000Z");

function stripe(id, overrides = {}) {
  return {
    id,
    title: "Finance &amp; Strategy Intern",
    location: { name: "Toronto" },
    absolute_url: `https://stripe.com/jobs/search?gh_jid=${id}`,
    first_published: "2026-12-15T16:00:00+01:00",
    updated_at: "2026-12-20T15:00:00Z",
    application_deadline: "2026-12-22T03:00:00-05:00",
    content: "&lt;p&gt;Use SQL to analyze purchases &amp;amp; refunds.&lt;/p&gt;",
    ...overrides,
  };
}

function notion(n, overrides = {}) {
  const id = `11111111-2222-4333-8444-${String(n).padStart(12, "0")}`;
  return {
    id,
    jobUrl: `https://jobs.ashbyhq.com/notion/${id}`,
    title: "Software Engineer",
    employmentType: "Intern",
    location: "San Francisco",
    descriptionPlain: "Use React to build real-time collaboration tools.",
    publishedAt: "2026-12-18T00:00:00.000Z",
    isListed: true,
    ...overrides,
  };
}

function emptyBoard({ hostname, pathname }) {
  if (hostname === "au.prosple.com" && pathname.startsWith("/search-jobs/"))
    return new Response("No jobs found");
  if (hostname === "au.prosple.com") {
    const queries = [
      {
        state: {
          data: { opportunitiesSearch: { resultCount: 0, opportunities: [] } },
        },
      },
    ];
    return new Response(
      `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { dehydratedState: { queries } } } })}</script>`,
    );
  }
  if (hostname === "employmenthero.com") {
    return new Response(
      pathname === "/wp-sitemap.xml"
        ? "<sitemapindex><sitemap><loc>https://employmenthero.com/wp-sitemap-positions-1.xml</loc></sitemap></sitemapindex>"
        : "<urlset></urlset>",
    );
  }
  if (hostname === "apply.workable.com")
    return Response.json({
      name: employers[pathname.split("/").at(-1)]?.company,
      jobs: [],
    });
  if (hostname === "careers.wtwco.com") return new Response("<urlset></urlset>");
  if (hostname === "jpmc.fa.oraclecloud.com")
    return Response.json({
      items: [{ TotalJobsCount: 0, requisitionList: [] }],
    });
  if (hostname === "www.amazon.jobs") return Response.json({ hits: 0, jobs: [] });
  if (hostname.endsWith(".myworkdayjobs.com"))
    return Response.json({ total: 0, jobPostings: [], facets: [] });
  if (hostname === "api.lever.co") return Response.json([]);
  if (hostname === "api.smartrecruiters.com") return Response.json({ content: [], totalFound: 0 });
  return Response.json({ jobs: [] });
}

// Mock every board. A successful board can legitimately have zero openings.
function refresh(records) {
  return collect(
    async (url) => {
      const endpoint = new URL(url);
      if (endpoint.hostname === "api.smartrecruiters.com") {
        const [, , , company, , id] = endpoint.pathname.split("/");
        const board = records[company.toLowerCase()];
        if (board instanceof Response) return board.clone();
        if (id) return Response.json(board.find((job) => job.id === id));
        const content = board ?? [];
        return Response.json({ content, totalFound: content.length });
      }
      const path = endpoint.pathname.replace(/\/jobs$/, "");
      const board = path.split("/").at(-1).toLowerCase();
      const jobs = records[board] ?? emptyBoard(endpoint);
      return jobs instanceof Response ? jobs.clone() : Response.json({ jobs });
    },
    now,
    async () => {},
  );
}

test("publishes normalized, newest-first roles from both APIs with actual posting dates", async () => {
  const feed = await refresh({ stripe: [stripe(1)], notion: [notion(2)] });
  assert.equal(feed.version, 1);
  assert.equal(feed.checkedAt, now.toISOString());
  assert.deepEqual(feed.boards.toSorted(), Object.keys(employers).sort());
  assert.equal(feed.jobs.length, 2);
  const [first, second] = feed.jobs;
  assert.equal(first.company, "Notion");
  assert.equal(first.url, notion(2).jobUrl);
  assert.equal(first.deadline, null);
  assert.match(first.excerpt, /React/);
  assert.equal(second.company, "Stripe");
  assert.equal(second.title, "Finance & Strategy Intern");
  assert.equal(second.location, "Toronto");
  assert.equal(second.publishedAt, "2026-12-15T15:00:00.000Z");
  assert.equal(second.deadline, "2026-12-22T08:00:00.000Z");
  assert.match(second.excerpt, /SQL/);
  assert.doesNotMatch(second.excerpt, /<p>|&lt;|&amp;/);
  assert.deepEqual(parseFeed(JSON.parse(JSON.stringify(feed))), feed);
});

test("preserves real skill mentions across long employer introductions", async () => {
  const intro = Array.from(
    { length: 20 },
    (_, i) => `Employer fact ${i} about company culture. `,
  ).join("");
  const requirement = "Analyze checkout traffic with Python and SQL.";
  const feed = await refresh({
    stripe: [stripe(1, { content: intro + requirement })],
  });
  const [job] = feed.jobs;
  assert(job.excerpt.includes(requirement));
  assert(job.excerpt.length <= 650);
});

test("deduplicates IDs, retains distinct locations and drops disappeared openings", async () => {
  const first = stripe(1);
  const second = stripe(2, { location: { name: "Seattle" } });
  const oldFeed = await refresh({ stripe: [first, first, second] });
  const next = await refresh({ stripe: [second] });
  assert.deepEqual(oldFeed.jobs.map((job) => job.location).sort(), ["Seattle", "Toronto"]);
  assert.deepEqual(
    next.jobs.map((job) => job.url),
    [second.absolute_url],
  );
});

test("preserves different jobs with identical excerpts and drops identical copies", async () => {
  const common = "Use Python. Analyze metrics. Design charts. ";
  const feed = await refresh({
    stripe: [
      stripe(1, { content: `${common}Run experiments.` }),
      stripe(2, { content: `${common}Run experiments.` }),
      stripe(3, { content: `${common}Study payroll.` }),
      stripe(4, {
        content: `${common}Study payroll.`,
        application_deadline: null,
      }),
    ],
  });
  assert.deepEqual(
    feed.jobs.map((j) => j.id),
    ["1", "3", "4"],
  );
  assert.equal(new Set(feed.jobs.map((j) => j.excerpt)).size, 1);
});

test("keeps same numeric ID from two separate employers", async () => {
  const feed = await refresh({
    stripe: [stripe(1)],
    figma: [stripe(1, { absolute_url: "https://boards.greenhouse.io/figma/jobs/1" })],
  });
  assert.deepEqual(feed.jobs.map((job) => job.company).sort(), ["Figma", "Stripe"]);
});

test("respects deadline instants including UTC offsets and never fabricates a posting date", async () => {
  const feed = await refresh({
    stripe: [
      stripe(1, { application_deadline: "2026-12-21T09:59:59-05:00" }),
      stripe(2, { application_deadline: "2026-12-21T10:00:00-05:00" }),
      stripe(4, { application_deadline: "unknown" }),
      stripe(6, { application_deadline: "2026-12-22T10:00:00" }),
      stripe(5, { first_published: "2026-12-21T10:00:01-05:00" }),
      stripe(3, {
        application_deadline: "2026-12-21T10:00:01-05:00",
        first_published: null,
      }),
    ],
  });
  assert.deepEqual(
    feed.jobs.map((job) => job.url),
    [stripe(3).absolute_url],
  );
  assert.equal(feed.jobs[0].publishedAt, null);
});

test("keeps co-ops and rejects unrelated titles, private postings and unsafe links", async () => {
  const feed = await refresh({
    stripe: [
      stripe(1, { title: "Software Engineering Co-op" }),
      stripe(2, { title: "Intern Program Manager" }),
      stripe(3, { title: "Internal Communications Manager" }),
      stripe(4, {
        absolute_url: "https://stripe.com.example.org/jobs/search?gh_jid=4",
      }),
      stripe(5, { title: "" }),
      stripe(6, { id: [6] }),
      stripe(7, { title: "Internship Resume Submission" }),
      stripe(8, { title: "Expression of Interest – Intern" }),
      stripe(9, { title: "Student Intern Talent Pool" }),
    ],
    notion: [
      notion(1, { isListed: false, title: "Design Intern" }),
      notion(2, { employmentType: "FullTime", title: "Design Internship" }),
      notion(3, { employmentType: "FullTime", title: "Staff Developer" }),
    ],
  });
  assert.deepEqual(feed.jobs.map((job) => job.title).sort(), [
    "Design Internship",
    "Software Engineering Co-op",
  ]);
});

test("excludes invalid boards from coverage but keeps valid and empty boards", async () => {
  const feed = await refresh({
    stripe: [stripe(1)],
    notion: Response.json({ jobs: "unavailable" }),
    figma: [{ malformed: true }],
  });
  assert(!feed.boards.includes("notion"));
  assert(!feed.boards.includes("figma"));
  assert.equal(feed.boards.length, Object.keys(employers).length - 2);
  assert.equal(feed.jobs[0].company, "Stripe");
});

test("recovers a board after a transient API error without duplicating it", async () => {
  let attempts = 0;
  const result = await collect(
    async (url) => {
      if (!url.includes("/stripe/")) return emptyBoard(new URL(url));
      if (++attempts === 1) return new Response(null, { status: 503 });
      return Response.json({ jobs: [stripe(1)] });
    },
    now,
    async () => {},
  );
  assert.equal(attempts, 2);
  assert.equal(result.jobs.length, 1);
  assert(result.boards.includes("stripe"));
});

test("refuses empty, mostly unavailable and fully unavailable refreshes", async () => {
  await assert.rejects(refresh({}));
  const offline = Object.fromEntries(
    Object.keys(employers).map((board) => [board, new Response(null, { status: 404 })]),
  );
  await assert.rejects(refresh({ ...offline, stripe: [stripe(1)] }));
  await assert.rejects(refresh(offline));
});

test("rejects tampered feed metadata and mismatched job identities before rendering", async () => {
  const feed = await refresh({ stripe: [stripe(1)] });
  const [job] = feed.jobs;
  for (const patch of [
    { version: 2 },
    { checkedAt: "not a date" },
    { boards: ["notion"] },
    { boards: ["stripe", "stripe"] },
    { boards: ["stripe", "invalid"] },
    { jobs: [{ ...job, excerpt: "a".repeat(651) }] },
    { jobs: [] },
    { jobs: [job, job] },
    { jobs: [{ ...job, deadline: "tomorrow" }] },
    { jobs: [{ ...job, company: "Different employer" }] },
    { jobs: [{ ...job, url: stripe(2).absolute_url }] },
    { jobs: [{ ...job, url: notion(2).jobUrl }] },
  ]) {
    assert.throws(() => parseFeed({ ...feed, ...patch }), JSON.stringify(patch));
  }
});

test("only accepts HTTPS employer posting links without user credentials", () => {
  const valid = stripe(1).absolute_url;
  assert(isJobUrl(valid));
  assert(isJobUrl(notion(1).jobUrl));
  assert(isJobUrl("https://boards.greenhouse.io/figma/jobs/123?gh_jid=123"));
  for (const url of [
    "javascript:alert(1)",
    valid.replace("https:", "http:"),
    valid.replace("stripe.com", "stripe.com.example.org"),
    valid.replace("stripe.com", "user:password@stripe.com"),
    "https://stripe.com/",
    "https://boards.greenhouse.io/figma/jobs/123?gh_jid=999",
    "https://boards.greenhouse.io/unknown/jobs/123",
    "https://jobs.ashbyhq.com/notion/unknown",
  ]) {
    assert.equal(isJobUrl(url), false, url);
  }
});

function bosch(id, patch = {}) {
  return {
    id,
    name: "Engineering Intern",
    company: { identifier: "BoschGroup" },
    visibility: "PUBLIC",
    active: true,
    releasedDate: "2026-12-12T12:00:00.000Z",
    postingUrl: `https://jobs.smartrecruiters.com/BoschGroup/${id}-engineering-intern`,
    location: { country: "au", city: "Kings Park" },
    jobAd: {
      sections: {
        qualifications: {
          text: "<p>Engineering student with Python skills.</p>",
        },
      },
    },
    ...patch,
  };
}

test("keeps only active Australian SmartRecruiters internships with exact posting links", async () => {
  const feed = await refresh({
    boschgroup: [
      bosch("101"),
      bosch("102", { active: false }),
      bosch("103", { visibility: "PRIVATE" }),
      bosch("104", { location: { country: "us" } }),
      bosch("105", { postingUrl: bosch("101").postingUrl }),
      bosch("106", {
        jobAd: {
          sections: {
            jobDescription: { text: "Applications Close 24th July 2026" },
          },
        },
      }),
      bosch("107", {
        postingUrl: "https://jobs.smartrecruiters.com/BoschGroup/107-intern?goto=external",
      }),
    ],
  });
  assert.deepEqual(
    feed.jobs.map((j) => j.id),
    ["101"],
  );
  const [role] = feed.jobs;
  assert.equal(role.location, "Kings Park, Australia");
  assert.equal(role.excerpt, "Engineering student with Python skills.");
  assert.equal(role.deadline, null);
  assert(isJobUrl(role.url));
  assert(!isJobUrl(role.url.replace("/BoschGroup/", "/Unknown/")));
  assert(!isJobUrl(`${role.url}?redirect=elsewhere`));
});

test("a failed AU board does not silently count as checked", async () => {
  const feed = await refresh({
    stripe: [stripe(1)],
    boschgroup: new Response(null, { status: 404 }),
  });
  assert(!feed.boards.includes("boschgroup"));
  assert(feed.boards.includes("canva"));
});

test("rejects impossible source dates before offset conversion instead of rolling over", async () => {
  const feed = await refresh({
    stripe: [
      stripe(1, { application_deadline: "2027-02-29T14:00:00+11:00" }),
      stripe(2, { first_published: "2026-11-31T15:00:00-05:00" }),
      stripe(3, { application_deadline: "2026-12-31T24:00:00Z" }),
      stripe(4, { application_deadline: "2028-02-29T00:15:00+11:00" }),
    ],
  });
  assert.deepEqual(
    feed.jobs.map((job) => job.id),
    ["4"],
  );
  assert.equal(feed.jobs[0].deadline, "2028-02-28T13:15:00.000Z");
});

test("drops inconsistent SmartRecruiters pagination from successful board coverage", async () => {
  for (const pages of [
    [{ totalFound: 0, content: [bosch("1")] }],
    [{ totalFound: 2, content: [bosch("1"), bosch("1")] }],
    [
      { totalFound: 2, content: [bosch("1")] },
      { totalFound: 1, content: [bosch("2")] },
    ],
    [
      {
        totalFound: 101,
        content: Array.from({ length: 101 }, (_, i) => bosch(String(i + 1))),
      },
    ],
  ]) {
    const feed = await collect(
      async (url) => {
        const endpoint = new URL(url);
        if (endpoint.pathname.includes("/stripe/")) return Response.json({ jobs: [stripe(10)] });
        if (!endpoint.pathname.includes("/BoschGroup/")) return emptyBoard(endpoint);
        if (endpoint.pathname.endsWith("/postings")) return Response.json(pages.shift());
        return Response.json(bosch(endpoint.pathname.split("/").at(-1)));
      },
      now,
      async () => {},
    );
    assert(!feed.boards.includes("boschgroup"));
    assert.deepEqual(
      feed.jobs.map((job) => job.id),
      ["10"],
    );
  }
});

test("the shared reader rejects unbounded URLs and extended years that break date ordering", async () => {
  const feed = await refresh({ stripe: [stripe(1)] });
  const long = `https://www.amazon.jobs/en/jobs/345/${"slug-".repeat(500)}`;
  assert.equal(isJobUrl(long), false);
  assert.throws(() => parseFeed({ ...feed, checkedAt: "+010000-01-01T00:00:00.000Z" }));
});

test("preserves work rights and skill evidence even at opposite ends of a long posting", async () => {
  const rights = "Visa sponsorship is not available for this position.";
  const filler = "Contribute as part of our team, working in a modern project environment ".repeat(
    35,
  );
  const content = `<p>${filler}Python and SQL ${filler}</p><p>React and Azure</p><p>C++</p><p>${rights}</p>`;
  const feed = await refresh({ stripe: [stripe(1, { content })] });
  const excerpt = feed.jobs[0].excerpt;
  assert(excerpt.length <= 650);
  assert(excerpt.includes(rights));
  for (const term of ["Python", "SQL", "React", "Azure", "C++"]) assert(excerpt.includes(term));
});

test("does not surface an isolated promise of visa support contradicted by the full description", async () => {
  const content = [
    "<p>We provide visa sponsorship.</p>",
    "<p>Use Python.</p><p>Work with SQL.</p><p>Use AWS.</p>",
    "<p>However, this internship is excluded.</p>",
  ].join("");
  const feed = await refresh({ stripe: [stripe(1, { content })] });
  assert.doesNotMatch(feed.jobs[0].excerpt, /We provide visa sponsorship/);
  assert.match(feed.jobs[0].excerpt, /Python/);
});

test("keeps the complete structured student visa list rather than an isolated citizenship label", async () => {
  const rights =
    "Listed work rights — Australian Citizen, Australian Permanent Resident, Australia International Student/Graduate Visa.";
  const content = `<p>${rights}</p><p>Python</p><p>SQL</p><p>React</p><p>Excel</p>`;
  const feed = await refresh({ stripe: [stripe(1, { content })] });
  assert(feed.jobs[0].excerpt.includes(rights));
});

test("only compare fixed public data and bind additions to current, unique board IDs", async () => {
  const current = await refresh({ stripe: [stripe(1), stripe(2, { title: "Data intern" })] });
  const old = { ...current, checkedAt: "2026-12-19T12:00:00.000Z", jobs: current.jobs.slice(0, 1) };
  const baseline = await previousSnapshot(async (url, options) => {
    assert.equal(url, "https://jimmygodlight.github.io/Spec-Driven-PR-Agent/internships.json");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    return Response.json(old);
  });
  assert.deepEqual(baseline, old);
  const changes = changesSince(baseline, current);
  assert.deepEqual(changes, { since: old.checkedAt, added: ["stripe:2"] });
  assert.deepEqual(parseFeed({ ...current, changes }).changes, changes);
  for (const invalid of [
    null,
    { ...changes, since: "invalid" },
    { ...changes, since: current.checkedAt },
    { ...changes, added: ["stripe:2", "stripe:2"] },
    { ...changes, added: ["figma:2"] },
    { ...changes, extra: true },
    { ...changes, added: null },
  ])
    assert.throws(() => parseFeed({ ...current, changes: invalid }), /comparison/);
  await assert.rejects(
    previousSnapshot(async () => Response.json({})),
    /previous Pages/,
  );
});

test("US SmartRecruiters needs a matching public detail and a current internship title", async () => {
  const role = (id, patch = {}) =>
    bosch(id, {
      name: "Software Engineer Intern",
      location: { country: "us", city: "Sunnyvale" },
      ...patch,
    });
  const data = [
    role("421"),
    role("422", { active: false }),
    role("423", { visibility: "PRIVATE" }),
    role("424", { name: "Senior Software Engineer" }),
    role("425", { releasedDate: "2021-03-04T10:10:00.000Z" }),
    role("426"),
    role("427"),
  ];
  const current = await collect(
    async (url) => {
      const endpoint = new URL(url);
      if (!endpoint.pathname.includes("/BoschGroup/")) return emptyBoard(endpoint);
      if (endpoint.pathname.endsWith("/postings")) {
        if (endpoint.searchParams.get("country") === "au") return emptyBoard(endpoint);
        assert.equal(endpoint.searchParams.get("country"), "us");
        assert.equal(endpoint.searchParams.get("q"), "intern");
        return Response.json({ content: data, totalFound: data.length });
      }
      const id = endpoint.pathname.split("/").at(-1);
      if (id === "426")
        return Response.json(role(id, { location: { country: "ca", city: "Toronto" } }));
      if (id === "427") return Response.json(role(id, { name: "Finance Intern" }));
      return Response.json(data.find((j) => j.id === id));
    },
    now,
    async () => {},
  );
  assert.deepEqual(
    current.jobs.map((j) => [j.id, j.location]),
    [["421", "Sunnyvale, United States"]],
  );
  assert.ok(isJobUrl(current.jobs[0].url));
  assert.ok(!isJobUrl(current.jobs[0].url.replace("BoschGroup", "boschgroup")));
});

test("retire past annual internship programs without removing cross-year placements", async () => {
  const current = await refresh({
    stripe: [
      stripe(41, { title: "2025 Summer Internship" }),
      stripe(42, { title: "2025/26 Summer Internship" }),
      stripe(43, { title: "2027 Summer Internship" }),
    ],
  });
  assert.deepEqual(
    current.jobs.map((j) => j.id),
    ["42", "43"],
  );
});
