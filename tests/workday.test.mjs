import assert from "node:assert/strict";
import { test } from "node:test";
import { workdayJobs } from "../scripts/workday.mjs";

const site = "https://cisco.wd5.myworkdayjobs.com";
const api = `${site}/wday/cxs/cisco/Cisco_Careers`;
const id = "a".repeat(32);
const externalPath = "/job/North-Sydney-Australia/FY27-Technical-Sales-Intern--Australia-_2035434";
const summary = { title: "Technical Sales Intern", externalPath };
const detail = {
  posted: true,
  canApply: true,
  country: { descriptor: "Australia" },
  location: "North Sydney, Australia",
  title: summary.title,
  jobPostingId: externalPath.split("/").at(-1),
  externalUrl: `${site}/Cisco_Careers${externalPath}`,
  jobDescription: "<p>Build a dashboard using Python.</p>",
  startDate: "2026-12-20",
};
const metadata = {
  total: 30,
  facets: [
    {
      facetParameter: "locationMainGroup",
      values: [
        {
          facetParameter: "locations",
          values: [
            { descriptor: "North Sydney, Australia", id },
            { descriptor: "London, UK", id: "b".repeat(32) },
          ],
        },
      ],
    },
  ],
};
const jobs = { total: 1, jobPostings: [summary] };
const now = new Date("2026-12-25T03:00:00Z");

async function collect(responses, requests = []) {
  return workdayJobs(
    "cisco",
    async (url, init) => {
      assert.equal(init.redirect, "error");
      assert.ok(init.signal instanceof AbortSignal);
      requests.push([url, init.body ? JSON.parse(init.body) : null]);
      const value = responses.shift();
      assert.ok(value, "Unexpected request");
      return value instanceof Response ? value : Response.json(value);
    },
    now,
  );
}

test("resolves Australian Workday locations and paginates without repeating a detail request", async () => {
  const first = [summary, ...Array.from({ length: 19 }, () => ({ title: "Account Manager" }))];
  const requests = [];
  const data = await collect(
    [
      metadata,
      { total: 21, jobPostings: first },
      { total: 0, jobPostings: [summary] },
      { jobPostingInfo: detail },
    ],
    requests,
  );
  assert.equal(data.length, 1);
  assert.deepEqual(
    requests.map(([url]) => url),
    [`${api}/jobs`, `${api}/jobs`, `${api}/jobs`, api + externalPath],
  );
  assert.deepEqual(requests[1][1].appliedFacets, { locations: [id] });
  assert.equal(requests[2][1].offset, 20);
  assert.deepEqual(data[0], {
    id: "2035434",
    title: detail.title,
    absolute_url: detail.externalUrl,
    content: detail.jobDescription,
    location: { name: "North Sydney, Australia" },
    first_published: "2026-12-20T00:00:00.000Z",
    application_deadline: null,
  });
});

test("rejects untrusted Workday hosts and detail mismatches without following posting links", async () => {
  await assert.rejects(workdayJobs("unknown"), /Unknown Workday/);
  for (const path of [
    "https://example.org/",
    "/job/../title_123",
    "/job/City/title_12?query=3",
    "/job/City/title_123#x",
  ]) {
    await assert.rejects(
      collect([metadata, { total: 1, jobPostings: [{ ...summary, externalPath: path }] }]),
      /posting path/,
    );
  }
  for (const changed of [{ externalUrl: "https://example.org/foo" }, { jobPostingId: "wrong" }]) {
    await assert.rejects(
      collect([metadata, jobs, { jobPostingInfo: { ...detail, ...changed } }]),
      /Mismatched/,
    );
  }
});

test("drops foreign, closed, expired and unposted listings, and leaves unknown dates empty", async () => {
  for (const changed of [
    { country: { descriptor: "United States" } },
    { posted: false },
    { canApply: false },
    { endDate: "2026-12-24" },
    { endDate: "2026-11-31" },
    { title: "Software Engineer" },
  ]) {
    assert.deepEqual(
      await collect([metadata, jobs, { jobPostingInfo: { ...detail, ...changed } }]),
      [],
    );
  }
  const [undated] = await collect([
    metadata,
    jobs,
    { jobPostingInfo: { ...detail, startDate: null } },
  ]);
  assert.equal(undated.first_published, null);
});

test("distinguishes an empty Workday board from a failed or incomplete response", async () => {
  assert.deepEqual(await collect([{ total: 0, jobPostings: [] }]), []);
  await assert.rejects(collect([new Response("", { status: 502 })]), /502/);
  await assert.rejects(collect([{ total: 3, facets: [] }]), /locations/);
  await assert.rejects(collect([metadata, { total: 22, jobPostings: [summary] }]), /Incomplete/);
  await assert.rejects(collect([metadata, { total: 1000000, jobPostings: [] }]), /Incomplete/);
});

test("prefers Workday country facets for campus names and checks an explicit AEST closing time", async () => {
  const path = "/job/St-Lucia-Campus/Research-Intern_R-71756-1";
  const deadline = "2027-01-14T13:00:00.000Z";
  const externalUrl = `https://uq.wd3.myworkdayjobs.com/uqcareers${path}`;
  const data = {
    ...detail,
    jobPostingId: path.split("/").at(-1),
    title: "Research Intern",
    location: "St Lucia Campus",
    externalUrl,
    jobDescription: "Research. <b>Applications close Thursday 14 January 2027 at 11.00pm AEST</b>",
  };
  const fetcher = async (_, init) => {
    if (!init.body) return Response.json({ jobPostingInfo: data });
    const { appliedFacets } = JSON.parse(init.body);
    if (Object.keys(appliedFacets).length === 0)
      return Response.json({
        total: 1,
        facets: [
          {
            facetParameter: "locationMainGroup",
            values: [
              { facetParameter: "locations", values: [{ descriptor: "St Lucia Campus", id }] },
              { facetParameter: "locationCountry", values: [{ descriptor: "Australia", id }] },
            ],
          },
        ],
      });
    assert.deepEqual(appliedFacets, { locationCountry: [id] });
    return Response.json({ total: 1, jobPostings: [{ ...summary, externalPath: path }] });
  };
  const [role] = await workdayJobs("uq", fetcher, now);
  assert.equal(role.location.name, "St Lucia Campus, Brisbane, QLD, Australia");
  assert.equal(role.absolute_url, externalUrl);
  assert.equal(role.id, "R-71756-1");
  assert.equal(role.application_deadline, deadline);
  assert.deepEqual(await workdayJobs("uq", fetcher, new Date(deadline)), []);
});

test("keeps a Sydney campus label without guessing an application time zone", async () => {
  const path = "/job/Camperdown-Campus/Veterinary-Intern--Anaesthesia-_0159859-2";
  const externalUrl = `https://usyd.wd105.myworkdayjobs.com/USYD_EXTERNAL_CAREER_SITE${path}`;
  const data = {
    ...detail,
    jobPostingId: path.split("/").at(-1),
    title: "Veterinary Intern",
    location: "Camperdown Campus",
    externalUrl,
    jobDescription: "<b>Applications Close</b> Sunday 10 January 2027 11:59 PM",
  };
  const queue = [
    metadata,
    { total: 1, jobPostings: [{ ...summary, externalPath: path }] },
    { jobPostingInfo: data },
  ];
  const [role] = await workdayJobs("usyd", async () => Response.json(queue.shift()), now);
  assert.equal(role.location.name, "Camperdown Campus, Sydney, NSW, Australia");
  assert.equal(role.id, "0159859-2");
  assert.equal(role.application_deadline, null);
});

function collectEarly(title, text, overrides = {}) {
  const listing = { ...summary, title };
  const posting = { ...detail, title, jobDescription: text, ...overrides };
  return collect([metadata, { total: 1, jobPostings: [listing] }, { jobPostingInfo: posting }]);
}

test("requires explicit early-career and technical evidence for non-intern Workday positions", async () => {
  const evidence = "<p>Recent graduates with a computer science degree are welcome.</p>";
  const [graduate] = await collectEarly("Sales Graduate", evidence);
  assert.equal(graduate.careerType, "graduate");
  assert.equal(graduate.content, evidence);
  assert.equal(graduate.absolute_url, detail.externalUrl);
  for (const title of [
    "Junior Software Engineer",
    "IT Support Trainee",
    "Entry-Level Developer",
    "Cybersecurity Cadet",
  ]) {
    const [role] = await collectEarly(title, "Help our team with software testing.");
    assert.equal(role.careerType, "entry");
    assert.equal(role.title, title);
  }
  for (const title of [
    "Senior Graduate Program Manager",
    "Graduate Program Referrals",
    "Graduate Talent Pool",
    "Expression of Interest – Graduate Cadet",
    "Data Scientist",
    "Undergraduate Advisor",
  ]) {
    assert.deepEqual(await collectEarly(title, evidence), []);
  }
  for (const description of [
    "We welcome graduates to the accounts team.",
    "Internal applicants only. Computer science degree.",
    "Work in data analytics. Requires 2 years of industry experience.",
    "Minimum of 3 years' experience in software testing.",
    "Computer science major. 3+ years of professional experience required.",
    "Software engineer. Demonstrated experience as a senior developer.",
  ])
    assert.deepEqual(await collectEarly("Graduate Engineer", description), []);
  assert.deepEqual(await collectEarly("Graduate Engineer", evidence, { canApply: false }), []);
  assert.deepEqual(
    await collectEarly("Graduate Engineer", evidence, { country: { descriptor: "Canada" } }),
    [],
  );
});

test("preserves one multi-office entry role and ignores unrelated international locations", async () => {
  const [role] = await collectEarly(
    "Junior Quality Engineer / Tester",
    "A student opportunity in software testing.",
    {
      location: "Canberra",
      additionalLocations: [
        "Brisbane",
        "Sydney, Canada",
        "Melbourne, FL",
        "Brisbane",
        "Melbourne",
        "Auckland",
        "London",
      ],
    },
  );
  assert.equal(
    role.location.name,
    "Canberra, Australia; Brisbane, Australia; Melbourne, Australia",
  );
  assert.equal(role.careerType, "entry");
});

test("uses Telstra's top-level country facet and validates the employer URL", async () => {
  const path = "/job/Newcastle/Field-Delivery-Telecommunications-Trainee_JR-10179851";
  const title = "Field Delivery Telecommunications Trainee";
  const url = `https://telstra.wd3.myworkdayjobs.com/Telstra_Careers${path}`;
  const run = async (externalUrl) => {
    const data = {
      ...detail,
      externalUrl,
      jobPostingId: path.split("/").at(-1),
      title,
      jobDescription: "Learn with an IT team.",
      location: "Newcastle",
    };
    const fetcher = async (_, init) => {
      if (!init.body) return Response.json({ jobPostingInfo: data });
      const { appliedFacets } = JSON.parse(init.body);
      if (!Object.keys(appliedFacets).length)
        return Response.json({
          total: 1,
          facets: [
            { facetParameter: "Location_Country", values: [{ descriptor: "Australia", id }] },
          ],
        });
      assert.deepEqual(appliedFacets, { Location_Country: [id] });
      return Response.json({ total: 1, jobPostings: [{ externalPath: path, title }] });
    };
    return workdayJobs("telstra", fetcher, now);
  };
  const [role] = await run(url);
  assert.equal(role.careerType, "entry");
  assert.equal(role.id, "JR-10179851");
  assert.equal(role.location.name, "Newcastle, Australia");
  await assert.rejects(run(url.replace("telstra.wd3", "other.wd3")), /Mismatched/);
});

test("requires explicit eligibility for graduates or students in otherwise ambiguous assistant and associate jobs", async () => {
  const telecoms = "Associate Telecoms Engineer";
  const support = "Service Desk Support Assistant";
  assert.deepEqual(await collectEarly(telecoms, "IP networking and programming."), []);
  assert.deepEqual(await collectEarly(support, "Provide IT support after hours."), []);
  assert.deepEqual(
    await collectEarly("Junior Security Analyst", "Build on your cyber security experience."),
    [],
  );
  assert.deepEqual(
    await collectEarly(
      "Junior SOC Analyst",
      "Cybersecurity applicants must hold an NV-1 level security clearance.",
    ),
    [],
  );
  assert.equal(
    (
      await collectEarly(
        telecoms,
        "This role suits a recent engineering graduate with 0–2 years’ experience in IP networking.",
      )
    )[0].careerType,
    "entry",
  );
  assert.equal(
    (
      await collectEarly(
        support,
        "Previous experience is not required. Candidates currently studying Information Technology are welcome.",
      )
    )[0].careerType,
    "entry",
  );
});
