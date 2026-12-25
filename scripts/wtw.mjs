import { setTimeout as delay } from "node:timers/promises";

const base = "https://careers.wtwco.com";
const internship = /\bintern(?:ships?|s)?\b/i;

async function read(fetcher, url) {
  const response = await fetcher(url, {
    headers: { "User-Agent": "Overlap/1.0 internship directory" },
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`WTW returned HTTP ${response.status}`);
  return response.text();
}

function date(value) {
  if (value == null) return null;
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    throw new Error("Invalid WTW timestamp");
  return new Date(value).toISOString();
}

function listing(html, url) {
  // Read only employer-published JobPosting data. Ignore scripts, links and
  // other content outside these JSON records.
  const scripts = /<script\s+[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const [, data] of html.matchAll(scripts)) {
    const job = JSON.parse(data);
    if (job?.["@type"] !== "JobPosting") continue;
    const id = job.identifier?.value;
    if (
      job.hiringOrganization?.name !== "WTW" ||
      typeof id !== "string" ||
      !/^[a-f0-9]{32}$/.test(id) ||
      typeof job.description !== "string" ||
      !job.description.trim() ||
      typeof job.title !== "string" ||
      !internship.test(job.title)
    ) {
      throw new Error("Invalid WTW posting");
    }
    const places = Array.isArray(job.jobLocation) ? job.jobLocation : [job.jobLocation];
    const cities = new Set();
    for (const place of places) {
      const address = place?.address;
      if (address?.addressCountry !== "AU" || typeof address.addressLocality !== "string") continue;
      const city = address.addressLocality.trim();
      if (city) cities.add(`${city}, Australia`);
    }
    if (!cities.size) throw new Error("Missing Australian WTW location");
    return {
      id,
      title: job.title,
      absolute_url: url,
      location: { name: [...cities].join("; ") },
      content: job.description,
      first_published: date(job.datePosted),
      application_deadline: date(job.validThrough),
    };
  }
  throw new Error("Missing WTW JobPosting");
}

export async function wtwJobs(fetcher = fetch, wait = delay) {
  const sitemap = await read(fetcher, `${base}/sitemap.xml`);
  if (!/<urlset\b[^>]*>[\s\S]*<\/urlset>/.test(sitemap)) throw new Error("Invalid WTW sitemap");
  const urls = new Set();
  const postings = /<loc>\s*https:\/\/careers\.wtwco\.com\/jobs\/([a-z0-9-]{1,200})\s*<\/loc>/g;
  for (const [, slug] of sitemap.matchAll(postings)) {
    if (/\baustralia\b/.test(slug) && internship.test(slug)) urls.add(`${base}/jobs/${slug}`);
  }
  if (urls.size > 10) throw new Error("WTW request budget exceeded");
  const jobs = [];
  for (const url of urls) {
    await wait(5_000); // WTW's published crawl delay, including after the sitemap.
    jobs.push(listing(await read(fetcher, url), url));
  }
  return jobs;
}
