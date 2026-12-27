import assert from "node:assert/strict";
import { test } from "node:test";
import { wtwJobs } from "../scripts/wtw.mjs";

const base = "https://careers.wtwco.com";
const posting = `${base}/jobs/risk-analytics-intern-sydney-australia`;
const job = {
  "@type": "JobPosting",
  identifier: { value: "a".repeat(32) },
  hiringOrganization: { name: "WTW" },
  title: "Risk & Analytics Intern",
  description: "<p>Analyse the results.</p>",
  datePosted: "2026-12-15T14:30:42+11:00",
  validThrough: "2027-03-24T12:29:00Z",
  jobLocation: ["Sydney", "Melbourne", "Sydney"].map((addressLocality) => ({
    address: { addressCountry: "AU", addressLocality },
  })),
};

function collect(urls, data = job) {
  const calls = [];
  const map = `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${url}</loc></url>`).join("")}</urlset>`;
  const fetcher = async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, "error");
    if (url === `${base}/sitemap.xml`) return new Response(map);
    return new Response(`<script type="application/ld+json">{"@type":"Organization"}</script>
      <script type="application/ld+json">${JSON.stringify(data)}</script>`);
  };
  return { calls, promise: wtwJobs(fetcher, async (ms) => calls.push(ms)) };
}

test("reads WTW's public metadata with its crawl delay and exact application deadline", async () => {
  const { calls, promise } = collect([posting, posting]);
  assert.deepEqual(await promise, [
    {
      id: job.identifier.value,
      title: job.title,
      absolute_url: posting,
      content: job.description,
      location: { name: "Sydney, Australia; Melbourne, Australia" },
      first_published: "2026-12-15T03:30:42.000Z",
      application_deadline: "2027-03-24T12:29:00.000Z",
    },
  ]);
  assert.deepEqual(calls, [`${base}/sitemap.xml`, 5000, posting]);
});

test("skips unrelated, non-AU and third-party sitemap links and caps requests", async () => {
  const { calls, promise } = collect([
    `${base}/jobs/internal-australia`,
    `${base}/jobs/intern-uk`,
    `${base}/api/intern-australia`,
    "https://foreign.example/jobs/intern-australia",
    `${posting}?x=1`,
    `${posting}/../`,
  ]);
  assert.deepEqual(await promise, []);
  assert.equal(calls.length, 1);
  const excess = collect(Array.from({ length: 11 }, (_, i) => `${posting}-${i}`));
  await assert.rejects(excess.promise, /budget/);
  assert.equal(excess.calls.length, 1);
});

test("untrusted or incomplete WTW responses cannot count as a healthy board", async () => {
  await assert.rejects(
    wtwJobs(async () => new Response("oops")),
    /sitemap/,
  );
  await assert.rejects(
    wtwJobs(async () => new Response("", { status: 503 })),
    /HTTP 503/,
  );
  for (const fields of [
    { identifier: { value: "not-an-id" } },
    { hiringOrganization: { name: "Other" } },
    { jobLocation: { address: { addressCountry: "US", addressLocality: "Sydney" } } },
    { validThrough: "2027-03-24T12:29:00" },
    { validThrough: "2027-02-29T12:29:00Z" },
    { "@type": "WebPage" },
    { title: "Internal Auditor" },
  ]) {
    await assert.rejects(collect([posting], { ...job, ...fields }).promise);
  }
});
