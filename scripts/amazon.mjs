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

const intern = /\b(intern(ship)?s?|co[ -]?op)\b/i;

// Amazon sometimes keeps graduate ads searchable past their required start window.
// Read the last month in a quoted range, e.g. "from Mar to June 2026".
function pastIntake(text, now) {
  const start =
    /\b(?:commence|start) (?:a role )?(?:from|by|in) (?:[a-z]+ (?:to|-) )?(?:\d{1,2}(?:st|nd|rd|th)? )?([a-z]{3,9}) (20\d\d)\b/i.exec(
      text,
    );
  if (!start) return false;
  const date = new Date(`1 ${start[1]} ${start[2]} 00:00:00 GMT`);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) <= now;
}

function earlyCareer(title, job, now) {
  if (
    intern.test(title) ||
    !/\b(?:IT|software|systems? development|network|cloud|cybersecurity|data analyst|data cent(?:er|re) operations technician)\b/i.test(
      title,
    ) ||
    /\b(?:senior|sr|lead|manager|architect|principal|director|head|staff|II|III|IV|expressions? of interest|talent pool|recruiter|coordinator|supervisor)\b/i.test(
      title,
    )
  )
    return null;
  const basic = typeof job.basic_qualifications === "string" ? job.basic_qualifications : "";
  const criteria = [basic, job.preferred_qualifications, job.description]
    .join(" ")
    .replace(/<[^>]*>/g, " ");
  if (
    /\b(?:[2-9]|\d{2,}|two|three|four|five|several|multiple)\+?\s*[- ]?\s*(?:years?|yrs?)\b/i.test(
      criteria,
    ) ||
    pastIntake(criteria, now)
  )
    return null;
  if (/\bgraduate\b/i.test(title)) return "graduate";
  if (/\b(?:junior|trainee|apprentice|entry[- ]level)\b/i.test(title)) return "entry";
  // A low stated minimum in mandatory qualifications is evidence. A preferred
  // qualification or a reference to time on a project is insufficient.
  if (/\b0\s*[-–]\s*1\s*years?\b[^<>.\n]{0,110}\bexperience\b/i.test(basic)) return "entry";
  if (/\b(?:1|one)\+?\s*years?\b[^<>.\n]{0,110}\bexperience\b/i.test(basic)) return "oneYear";
  return /\b0\+?\s*years?\b[^<>.\n]{0,110}\bexperience\b/i.test(basic) ? "entry" : null;
}

function toPosting(job, country, { internshipOnly, now }) {
  if (!job || job.country_code !== country || typeof job.title !== "string") {
    throw new Error("Unexpected Amazon posting or country");
  }
  const title = job.title.trim().replace(/\s+/g, " ");
  const careerType = internshipOnly ? null : earlyCareer(title, job, now);
  // The internship feed also lists junior jobs and roles redirecting to Twitch.
  if (
    (internshipOnly ? !intern.test(title) : !careerType) ||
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
    throw new Error(internshipOnly ? "Incomplete Amazon internship" : "Incomplete Amazon posting");
  return {
    id,
    title,
    ...(careerType ? { careerType } : {}),
    absolute_url: origin + path,
    location: { name: location.trim().replace(/\bAUS$/, "Australia") },
    content,
    first_published: calendarDate(job.posted_date),
    application_deadline: null,
  };
}

export function amazonJobs(requestJson) {
  return search(requestJson, { countries: ["AUS", "USA"], internshipOnly: true });
}

export function amazonEarlyJobs(requestJson, now = new Date()) {
  return search(requestJson, { countries: ["AUS"], internshipOnly: false, now });
}

async function search(requestJson, options) {
  const results = new Map();
  const seen = new Set();
  for (const country of options.countries) {
    let total;
    for (let offset = 0; ; offset += pageSize) {
      const query = new URLSearchParams({
        "normalized_country_code[]": country,
        ...(options.internshipOnly ? { "is_intern[]": "1" } : {}),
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
        const posting = toPosting(job, country, options);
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
