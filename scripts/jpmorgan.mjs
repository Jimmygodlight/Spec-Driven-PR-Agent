// Public JPMorgan Chase campus vacancies on Oracle Recruiting. Only fixed
// tenant and site paths are requested, even when a listing supplies a URL.
import { setTimeout as delay } from "node:timers/promises";
import { sourceTimestamp } from "./sources.mjs";

const host = "https://jpmc.fa.oraclecloud.com";
const api = `${host}/hcmRestApi/resources/latest/recruitingCEJobRequisition`;
const careers = `${host}/hcmUI/CandidateExperience/en/sites/CX_1001/job/`;
const placement = /\bintern(?:ship)?s?\b/i;
const summer = /\bsummer (?:analyst|associate)\b/i;
const excluded =
  /\b(?:vice president|directors?|manager|coordinator|supervisor|principal|lead|senior|recruiter|reentry|talent (?:pool|community))\b/i;

// A vacancy can stay posted after its stated application deadline. Ignore
// clearly elapsed dates without inferring a time or timezone for the UI.
function pastDeadline(text, now) {
  const dates = text.matchAll(
    /\b(?:application deadline|applications? close|apply by)\s*:?\s*(?:on )?([a-z]{3,9}) (\d{1,2})(?:st|nd|rd|th)?,? (20\d\d)\b/gi,
  );
  for (const [, month, day, year] of dates) {
    const start = Date.parse(`${day} ${month} ${year} 00:00:00 GMT`);
    if (start + 86_400_000 <= now) return true;
  }
  return false;
}

export async function jpmorganJobs(fetcher, now = new Date()) {
  const budget = AbortSignal.timeout(120_000);
  async function read(path) {
    const send = () =>
      fetcher(api + path, {
        headers: { Accept: "application/json", "User-Agent": "Overlap/1.0 internship directory" },
        redirect: "error",
        signal: AbortSignal.any([budget, AbortSignal.timeout(15_000)]),
      });
    let response;
    try {
      response = await send();
    } catch (error) {
      if (budget.aborted || (error?.name !== "TimeoutError" && !(error instanceof TypeError)))
        throw error;
    }
    if (!response || response.status >= 500) {
      await delay(300, undefined, { signal: budget });
      response = await send();
    }
    if (!response.ok) throw new Error(`JPMorgan HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data?.items) || data.items.length !== 1 || !data.items[0])
      throw new Error("Invalid public JPMorgan result");
    return data.items[0];
  }

  const targets = new Map();
  for (const keyword of ["internship", "summer"]) {
    let offset = 0;
    let total;
    const seen = new Set();
    do {
      const page = await read(
        `s?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=CX_1001,keyword=${keyword},offset=${offset},limit=100`,
      );
      total ??= page.TotalJobsCount;
      const rows = page.requisitionList;
      if (
        !Number.isSafeInteger(total) ||
        total < 0 ||
        total > 1000 ||
        page.TotalJobsCount !== total ||
        !Array.isArray(rows) ||
        rows.length !== Math.min(100, total - offset) ||
        (total &&
          (page.Offset !== offset || page.SiteNumber !== "CX_1001" || page.Keyword !== keyword))
      )
        throw new Error("Incomplete JPMorgan search");
      for (const row of rows) {
        const id = row?.Id;
        if (
          typeof id !== "string" ||
          !/^[1-9]\d{8}$/.test(id) ||
          seen.has(id) ||
          typeof row.Title !== "string"
        )
          throw new Error("Invalid JPMorgan listing");
        seen.add(id);
        const title = row.Title;
        if (
          title.length > 100 ||
          excluded.test(title) ||
          !(placement.test(title) || summer.test(title))
        )
          continue;
        if (targets.has(id) && targets.get(id).Title !== title)
          throw new Error("JPMorgan posting changed during search");
        targets.set(id, row);
      }
      offset += rows.length;
    } while (offset < total);
  }

  if (targets.size > 80) throw new Error("JPMorgan detail budget exceeded");
  const jobs = [];
  for (const [id, row] of targets) {
    const item = await read(`Details?onlyData=true&finder=ById;Id=${id},siteNumber=CX_1001`);
    if (
      item.Id !== id ||
      item.Title !== row.Title ||
      item.PrimaryLocationCountry !== row.PrimaryLocationCountry ||
      typeof item.PrimaryLocation !== "string" ||
      !item.PrimaryLocation.trim() ||
      typeof item.ExternalDescriptionStr !== "string"
    )
      throw new Error("Inconsistent JPMorgan detail");
    if (item.RequisitionType !== "Campus") continue;
    const first = sourceTimestamp(item.ExternalPostedStartDate);
    const end = sourceTimestamp(item.ExternalPostedEndDate);
    if (!first || end === undefined || Date.parse(first) > now || (end && Date.parse(end) <= now))
      continue;
    const content = [
      item.ExternalDescriptionStr,
      item.ExternalQualificationsStr,
      item.ExternalResponsibilitiesStr,
    ]
      .filter((s) => typeof s === "string")
      .join("\n");
    // A Summer Analyst title alone can describe a regular seasonal position.
    const text = content
      .replace(/<[^>]*>|&nbsp;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (pastDeadline(text, now)) continue;
    if (!text || (!placement.test(item.Title) && !placement.test(text))) continue;
    jobs.push({
      id,
      title: item.Title,
      absolute_url: careers + id,
      location: { name: item.PrimaryLocation },
      content,
      classified: true,
      first_published: first,
      application_deadline: end,
    });
  }
  return jobs;
}
