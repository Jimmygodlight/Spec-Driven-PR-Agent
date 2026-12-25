const origin = "https://www.amazon.jobs";
const pageSize = 100;
const posted = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

// Amazon supplies a calendar date without a time. Normalize that day for sorting.
function calendarDate(value) {
  if (typeof value !== "string") return null;
  const day = value.trim().replace(/\s+/g, " ");
  if (!/^[A-Za-z]+ \d{1,2}, \d{4}$/.test(day)) return null;
  const date = new Date(`${day} 00:00:00 GMT`);
  return Number.isFinite(date.getTime()) && posted.format(date) === day ? date.toISOString() : null;
}

function toPosting(job, country) {
  if (!job || job.country_code !== country || typeof job.title !== "string") {
    throw new Error("Unexpected Amazon posting or country");
  }
  const title = job.title.trim().replace(/\s+/g, " ");
  // The internship feed also lists junior jobs and roles redirecting to Twitch.
  if (
    !/\b(intern(ship)?s?|co[ -]?op)\b/i.test(title) ||
    /\bintern(ship)? (program )?(manager|coordinator|recruiter|director|supervisor)\b/i.test(
      title,
    ) ||
    /^Twitch\b/i.test(job.company_name) ||
    title.length > 100
  )
    return null;
  const { id_icims: id, job_path: path, normalized_location: location } = job;
  const content = [job.basic_qualifications, job.preferred_qualifications, job.description]
    .filter((part) => typeof part === "string" && part.trim())
    .join("\n");
  if (
    typeof id !== "string" ||
    !/^[1-9]\d{0,15}$/.test(id) ||
    typeof path !== "string" ||
    !path.startsWith(`/en/jobs/${id}/`) ||
    !/^\/en\/jobs\/\d+\/[a-z0-9-]+$/.test(path) ||
    typeof location !== "string" ||
    !location.trim() ||
    !content
  )
    throw new Error("Incomplete Amazon internship");
  return {
    id,
    title,
    absolute_url: origin + path,
    location: { name: location.trim().replace(/\bAUS$/, "Australia") },
    content,
    first_published: calendarDate(job.posted_date),
    application_deadline: null,
  };
}

export async function amazonJobs(requestJson) {
  const results = new Map();
  const seen = new Set();
  for (const country of ["AUS", "USA"]) {
    let total;
    for (let offset = 0; ; offset += pageSize) {
      const query = new URLSearchParams({
        "normalized_country_code[]": country,
        "is_intern[]": "1",
        result_limit: String(pageSize),
        offset: String(offset),
      });
      const { jobs, hits, error } = await requestJson(`${origin}/en/search.json?${query}`);
      total ??= hits;
      if (
        error ||
        !Number.isSafeInteger(hits) ||
        hits < 0 ||
        hits > 10 * pageSize ||
        hits !== total ||
        !Array.isArray(jobs) ||
        jobs.length !== Math.min(pageSize, hits - offset)
      )
        throw new Error("Incomplete Amazon search");
      for (const job of jobs) {
        const posting = toPosting(job, country);
        if (!posting || results.has(posting.id)) continue;
        const key = JSON.stringify([posting.title, posting.location.name, posting.content]);
        if (seen.has(key)) continue;
        seen.add(key);
        results.set(posting.id, posting);
      }
      if (offset + pageSize >= total) break;
    }
  }
  return [...results.values()];
}
