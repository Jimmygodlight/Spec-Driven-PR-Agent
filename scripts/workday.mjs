// The public Workday location IDs differ by employer. Resolve them at each
// refresh and check the country again on the individual posting.
const sites = {
  hpe: { cluster: "wd5", site: "Jobsathpe" },
  dxctechnology: { cluster: "wd1", site: "DXCJobs" },
  hitachi: { cluster: "wd1", site: "hitachi" },
  leidos: { cluster: "wd5", site: "External" },
  jci: { cluster: "wd5", site: "JCI" },
  telstra: { cluster: "wd3", site: "Telstra_Careers" },
  accenture: { cluster: "wd103", site: "AccentureCareers" },
  uq: { cluster: "wd3", site: "uqcareers" },
  usyd: { cluster: "wd105", site: "USYD_EXTERNAL_CAREER_SITE" },
  cisco: { cluster: "wd5", site: "Cisco_Careers" },
  paypal: {
    cluster: "wd1",
    site: "jobs",
    careers: "https://wd1.myworkdaysite.com/recruiting/paypal/jobs",
  },
  gevernova: { cluster: "wd5", site: "Vernova_ExternalSite" },
};
const australian =
  /\b(?:Australia|AUS|Sydney|Adelaide|Canberra|Newcastle|Hobart|Perth|Melbourne|Brisbane|Darwin|Gold Coast)\b/i;
const placement =
  /\b(?:interns?|internships?|co[ -]?op|vacationer|vacation program|industrial placement)\b/i;

const possibleStarter =
  /\b(?:associate (?:telecoms|network|software|data) engineer|service desk support assistant)\b/i;

// A general "analyst" or "associate" title is insufficient. Require an
// explicit career stage and evidence of technology work or eligibility.
function careerStage(title) {
  if (
    typeof title !== "string" ||
    /\b(?:referrals?|expressions? of interest|EOI|talent (?:pool|community)|bootcamp|director|principal|manager|lead|senior|sr|supervisor|recruiter|coordinator)\b/i.test(
      title,
    )
  )
    return null;
  if (placement.test(title)) return "internship";
  if (possibleStarter.test(title)) return "entry";
  if (/\bgraduate\b/i.test(title)) return "graduate";
  if (/\b(?:junior|trainee|traineeship|cadet|entry[ -]level|student opportunity)\b/i.test(title))
    return "entry";
  return null;
}

function earlyTechRole(title, html) {
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
  if (
    /\b(?:internal (?:applicants|referrals) only|referrals internally|expressions? of interest)\b/i.test(
      text,
    )
  )
    return false;
  if (
    /\b(?:at least|minimum(?: of)?|must have|requires?)\s+[1-9]\d*\+?\s+years?\b.{0,42}\bexperience\b/i.test(
      text,
    ) ||
    /\b[1-9]\d*\+?\s+years?\b.{0,42}\bexperience (?:is )?(?:required|essential)\b|\bexperience as a senior\b/i.test(
      text,
    )
  )
    return false;
  if (
    possibleStarter.test(title) &&
    !/\b(?:recent (?:\w+ )?graduate|early[ -]career engineer|currently studying|experience is not required)\b/i.test(
      text,
    )
  )
    return false;
  if (
    /\b(?:build on your .{0,35}experience|hold (?:an? )?(?:active )?(?:NV-?[12]|TSPV) (?:level )?(?:security )?clearance)\b/i.test(
      text,
    )
  )
    return false;
  const tech =
    /\b(?:computer science|information technology|computer engineering|IP networking|technology consultant|software (?:engineer(?:ing)?|testing|development)|programming|cyber[ -]?security|data (?:analytics|science|engineering)|machine learning|cloud computing|network engineer(?:ing)?|IT support|IT team)\b/i;
  return tech.test(title) || tech.test(text);
}

// Multiple offices still represent one role. Keep the primary Workday label
// and only add Australian offices from the employer's additional locations.
function australianOffices(info) {
  const label = (place) => (/\bAustralia\b/i.test(place) ? place : `${place}, Australia`);
  const places = new Set([label(info.location)]);
  if (Array.isArray(info.additionalLocations)) {
    for (const name of info.additionalLocations) {
      if (
        typeof name !== "string" ||
        !australian.test(name) ||
        /\b(?:UK|United Kingdom|US|USA|United States|Florida|FL|Canada|Nova Scotia|Scotland|New Zealand)\b/i.test(
          name,
        )
      )
        continue;
      const place = label(name);
      if ([...places, place].join("; ").length <= 240) places.add(place);
    }
  }
  return [...places].join("; ");
}

function validDate(date) {
  return (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().startsWith(date)
  );
}

// Use only an explicit time zone. A Workday end date alone has no cutoff time.
function closingTime(html) {
  const match =
    /applications close\s+(?:\w+day\s+)?(\d\d?)\s+([a-z]+)\s+(\d{4})\s+(?:at\s+)?(\d\d?)[.:]([0-5]\d)\s*(am|pm)\s+(AEST|AEDT)\b/i.exec(
      html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " "),
    );
  if (!match) return null;
  const [, day, month, year, hour, minute, meridiem, zone] = match;
  const index =
    "january february march april may june july august september october november december"
      .split(" ")
      .indexOf(month.toLowerCase());
  if (index < 0 || +hour < 1 || +hour > 12) return null;
  const date = `${year}-${String(index + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
  if (!validDate(date)) return null;
  const h = (Number(hour) % 12) + (meridiem.toLowerCase() === "pm" ? 12 : 0);
  const offset = zone.toUpperCase() === "AEST" ? 10 : 11;
  return new Date(Date.UTC(+year, index, +day, h - offset, +minute)).toISOString();
}

export async function workdayJobs(board, fetcher = fetch, now = new Date()) {
  if (!Object.hasOwn(sites, board)) throw new Error("Unknown Workday board");
  const { cluster, site, careers } = sites[board];
  const host = `https://${board}.${cluster}.myworkdayjobs.com`;
  const base = `${host}/wday/cxs/${board}/${site}`;
  const timeLimit = AbortSignal.timeout(65_000);
  async function request(path, payload) {
    const response = await fetcher(base + path, {
      ...(payload ? { method: "POST", body: JSON.stringify(payload) } : {}),
      headers: {
        Accept: "application/json",
        "Accept-Language": "en-US",
        "Content-Type": "application/json",
        "User-Agent": "Overlap/1.0 internship directory",
      },
      redirect: "error",
      signal: AbortSignal.any([timeLimit, AbortSignal.timeout(15_000)]),
    });
    if (!response.ok) throw new Error(`Workday HTTP ${response.status}`);
    return response.json();
  }
  const page = (appliedFacets, offset = 0) =>
    request("/jobs", {
      appliedFacets,
      limit: 20,
      offset,
      searchText: "",
    });
  const initial = await page({});
  if (initial?.total === 0 && initial.jobPostings?.length === 0) return [];
  const facets = initial?.facets?.find((f) => f.facetParameter === "locationMainGroup")?.values;
  const country =
    facets?.find((f) => f.facetParameter === "locationCountry") ??
    initial?.facets?.find((f) => f.facetParameter === "Location_Country");
  const choices = (country ?? facets?.find((f) => f.facetParameter === "locations"))?.values;
  if (!Array.isArray(choices) || !choices.length) throw new Error("Missing Workday locations");
  const locations = choices
    .filter((v) => (country ? v.descriptor === "Australia" : australian.test(v.descriptor)))
    .map((v) => v.id);
  if (!locations.length) return [];
  if (
    locations.length > 100 ||
    locations.some((id) => typeof id !== "string" || !/^[a-f0-9]{32}$/i.test(id))
  )
    throw new Error("Invalid Workday location IDs");

  let offset = 0;
  let total;
  const paths = new Set();
  do {
    const result = await page({ [country?.facetParameter ?? "locations"]: locations }, offset);
    total ??= result.total;
    const rows = result.jobPostings;
    if (
      !Number.isInteger(total) ||
      total < 0 ||
      total > 500 ||
      !Array.isArray(rows) ||
      rows.length !== Math.min(20, total - offset)
    )
      throw new Error("Incomplete Workday results");
    for (const row of rows) {
      if (typeof row?.title !== "string") throw new Error("Invalid Workday title");
      if (!careerStage(row.title)) continue;
      if (
        typeof row.externalPath !== "string" ||
        !/^\/job\/[a-z0-9-]+\/[a-z0-9-]+_[a-z0-9-]{1,36}$/i.test(row.externalPath)
      )
        throw new Error("Invalid Workday posting path");
      paths.add(row.externalPath);
    }
    offset += rows.length;
  } while (offset < total);

  if (paths.size > 30) throw new Error("Unexpected Workday detail count");
  const jobs = [];
  for (const path of paths) {
    const { jobPostingInfo: info } = await request(path);
    if (
      !info ||
      info.jobPostingId !== path.split("/").at(-1) ||
      info.externalUrl !== (careers ?? `${host}/${site}`) + path
    )
      throw new Error("Mismatched Workday posting");
    const stage = careerStage(info.title);
    if (
      info.posted !== true ||
      info.canApply !== true ||
      info.country?.descriptor !== "Australia" ||
      !stage
    )
      continue;
    if (
      typeof info.location !== "string" ||
      !info.location.trim() ||
      typeof info.jobDescription !== "string" ||
      !info.jobDescription.trim()
    )
      throw new Error("Incomplete Workday detail");
    if (stage !== "internship" && !earlyTechRole(info.title, info.jobDescription)) continue;
    const deadline = closingTime(info.jobDescription);
    if (deadline && Date.parse(deadline) <= now.getTime()) continue;
    if (
      info.endDate != null &&
      (!validDate(info.endDate) || info.endDate < now.toISOString().slice(0, 10))
    )
      continue;
    if (info.startDate != null && !validDate(info.startDate)) continue;
    let location = stage === "internship" ? info.location : australianOffices(info);
    if (board === "uq" && location === "St Lucia Campus") location += ", Brisbane, QLD";
    if (board === "usyd" && location === "Camperdown Campus") location += ", Sydney, NSW";
    jobs.push({
      id: info.jobPostingId.split("_").at(-1),
      title: info.title,
      absolute_url: info.externalUrl,
      location: {
        name: /\bAustralia\b/i.test(location) ? location : `${location}, Australia`,
      },
      ...(stage === "internship" ? {} : { careerType: stage }),
      content: info.jobDescription,
      first_published: info.startDate ? new Date(info.startDate).toISOString() : null,
      application_deadline: deadline,
    });
  }
  return jobs;
}
