// Prosple's public employer directory supplies candidate IDs and closing dates.
// Always confirm the job, city, title and Apply link with TikTok itself.
const directory = "https://au.prosple.com/graduate-employers/tiktok-australia/jobs-internships";
const employer = "https://lifeattiktok.com";
const cityPattern = /^(Sydney|Melbourne|Brisbane|Perth|Adelaide|Canberra)$/;

function readIndex(html) {
  const json = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(
    html,
  )?.[1];
  if (!json) throw new Error("Missing TikTok Australia directory");
  const queries = JSON.parse(json)?.props?.pageProps?.dehydratedState?.queries;
  const result = queries?.map((q) => q?.state?.data?.opportunitiesSearch).find(Boolean);
  if (
    !Array.isArray(result?.opportunities) ||
    !Number.isSafeInteger(result.resultCount) ||
    result.resultCount < 0 ||
    result.resultCount > 120
  ) {
    throw new Error("Invalid TikTok Australia directory");
  }
  return result;
}

function candidate(row, now) {
  if (
    row?.parentEmployer?.title !== "TikTok Australia" ||
    row.applicationsOpen !== true ||
    row.expired !== false
  )
    return null;
  if (typeof row.applicationProcess?.applyByUrl !== "string") return null;
  const id = /^https:\/\/lifeattiktok\.com\/search\/([1-9]\d{18})$/.exec(
    row.applicationProcess.applyByUrl,
  )?.[1];
  const city = row.geoAddresses?.find(
    (address) =>
      address?.country === "Australia" &&
      address.targetingOnly === false &&
      cityPattern.test(address.locality),
  )?.locality;
  if (!id || !city) return null;
  const deadline = row.applicationsCloseDate ?? null;
  for (const date of [row.applicationsOpenDate, deadline]) {
    if (
      date != null &&
      (typeof date !== "string" ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString() !== date)
    )
      return null;
  }
  if ((deadline && Date.parse(deadline) <= now) || Date.parse(row.applicationsOpenDate) > now)
    return null;
  return { id, city, deadline };
}

function details(html, { id, city, deadline }) {
  const page = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const heading = /<h1\b[^>]*>([^<]+)<\/h1>/i.exec(page);
  if (!heading) throw new Error("Unexpected TikTok job page");
  const title = heading[1].trim();
  if (title === "This role is no longer available") return null;
  const start = page.indexOf("Responsibilities</h4>", heading.index);
  const end = page.indexOf("Job Information</h4>", start);
  if (start < 0 || end < 0) throw new Error("Incomplete TikTok job page");
  const header = page.slice(heading.index + heading[0].length, start);
  const links = header.matchAll(/<a\b[^>]*?\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi);
  const open = Array.from(links).some(
    ([, url, label]) =>
      url === `${employer}/resume/${id}/apply` &&
      label.replace(/<[^>]*>/g, "").trim() === "Apply Now",
  );
  if (!open || !header.includes(`>${city}</span>`)) return null;
  const intern = /\bintern(ship)?\b/i.test(title) && header.includes(">Intern</span>");
  const graduate = /\bgraduate\b/i.test(title);
  const junior = /\b(junior|entry[- ]level|trainee)\b/i.test(title);
  if (
    /\b(senior|lead|principal|staff|director|recruiter|coordinator|talent pool|expression of interest)\b/i.test(
      title,
    )
  )
    return null;
  if (
    !intern &&
    (!(graduate || junior) ||
      !/\b(software|algorithm|engineer|developer|cybersecurity|data|IT|AI|security|machine learning)\b/i.test(
        title,
      ))
  )
    return null;
  const content = page.slice(start, end);
  if (!content.includes("Requirements</h4>")) throw new Error("Missing TikTok job requirements");
  return {
    id,
    title,
    location: { name: `${city}, Australia` },
    absolute_url: `${employer}/search/${id}`,
    content,
    first_published: null,
    application_deadline: deadline,
    ...(!intern && { careerType: graduate ? "graduate" : "entry" }),
  };
}

export async function tiktokJobs(fetcher = fetch, now = new Date()) {
  const timeout = AbortSignal.timeout(110_000);
  async function read(url, detail = false) {
    const response = await fetcher(url, {
      headers: { Accept: "text/html", "User-Agent": "Overlap/1.0 internship directory" },
      redirect: "error",
      signal: AbortSignal.any([timeout, AbortSignal.timeout(16_000)]),
    });
    if (detail && (response.status === 404 || response.status === 410)) return null;
    if (!response.ok) throw new Error(`TikTok directory or employer HTTP ${response.status}`);
    return response.text();
  }
  const ids = new Map();
  let total;
  // Positions with the same deadline can trade places across page boundaries.
  // Overlap the 12-row windows by six and confirm each ID only once.
  for (let offset = 0; ; offset += 6) {
    const { resultCount, opportunities } = readIndex(
      await read(offset ? `${directory}?start=${offset}` : directory),
    );
    total ??= resultCount;
    if (total !== resultCount || opportunities.length !== Math.min(total - offset, 12)) {
      throw new Error("Incomplete TikTok Australia directory");
    }
    for (const row of opportunities) {
      const job = candidate(row, now);
      if (job) ids.set(job.id, job);
    }
    if (offset + 12 >= total) break;
  }
  // Make at most two simultaneous requests. Reconstruct URLs from validated IDs.
  const jobs = [];
  if (ids.size > total) throw new Error("Inconsistent TikTok directory");
  const candidates = [...ids.values()].sort((a, b) => a.id.localeCompare(b.id));
  for (let i = 0; i < candidates.length; i += 2) {
    const pair = await Promise.all(
      candidates.slice(i, i + 2).map(async (job) => {
        const html = await read(`${employer}/search/${job.id}`, true);
        return html === null ? null : details(html, job);
      }),
    );
    jobs.push(...pair.filter(Boolean));
  }
  return jobs;
}
