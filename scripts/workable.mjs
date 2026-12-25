const origin = "https://apply.workable.com";
const accounts = {
  datacom1: "Datacom",
  "centorrino-technologies": "Centorrino Technologies",
  "the-missing-link": "The Missing Link",
};

function suitable(job) {
  if (
    job.country !== "Australia" ||
    typeof job.title !== "string" ||
    !/\b(?:service desk|help[ -]?desk|desktop support|IT support|technical support|network engineer|software|developer|systems? analyst|data analyst|cyber ?security)\b/i.test(
      job.title,
    ) ||
    /\b(?:senior|sr|director|lead|manager|architect|principal|talent pool|expressions? of interest)\b/i.test(
      job.title,
    ) ||
    (job.experience !== "Entry level" &&
      !/\b(?:junior|trainee|L1|level[ -]?1|entry[ -]level)\b/i.test(job.title))
  )
    return false;
  if (typeof job.description !== "string" || !job.description.trim())
    throw new Error("Missing Workable description");
  // A service tier such as L1 does not rule out a higher experience minimum.
  const text = job.description.replace(/<[^>]+>|&nbsp;/gi, " ").replace(/\s+/g, " ");
  return !/\b(?:[2-9]|\d{2,}|two|three|four|five|several|multiple)\+?[- ]*(?:years?|yrs?)\b/i.test(
    text,
  );
}

function published(day) {
  if (day == null) return null;
  if (
    typeof day !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    !new Date(day).toISOString().startsWith(day)
  ) {
    throw new Error("Invalid Workable publication date");
  }
  return new Date(day).toISOString();
}

export async function workableJobs(slug, read) {
  if (!Object.hasOwn(accounts, slug)) throw new Error("Unknown Workable account");
  const data = await read(`${origin}/api/v1/widget/accounts/${slug}?details=true`);
  if (data?.name !== accounts[slug] || !Array.isArray(data.jobs))
    throw new Error("Invalid Workable account response");
  const jobs = new Map();
  // Workable emits a row per office. Use the employer's shortcode once while
  // preserving each listed Australian city on the same application link.
  for (const row of data.jobs) {
    if (!suitable(row)) continue;
    const id = row.shortcode;
    if (typeof id !== "string" || !/^[A-F0-9]{10}$/.test(id) || row.url !== `${origin}/j/${id}`)
      throw new Error("Invalid Workable posting");
    const location = [row.city, row.state, row.country].filter(Boolean).join(", ");
    const existing = jobs.get(id);
    if (existing) {
      if (existing.title !== row.title) throw new Error("Conflicting Workable titles");
      if (!existing.location.name.split("; ").includes(location))
        existing.location.name += `; ${location}`;
      continue;
    }
    jobs.set(id, {
      id,
      title: row.title,
      absolute_url: `${origin}/${slug}/j/${id}/`,
      location: { name: location },
      content: row.description,
      first_published: published(row.published_on),
      application_deadline: null,
      careerType: "entry",
    });
  }
  return [...jobs.values()];
}
