// Australian student jobs that aren't on the direct employer boards. Only
// request fixed Prosple categories and canonical public posting pages. Never
// follow an application URL, and never evaluate page scripts.
import { setTimeout as delay } from "node:timers/promises";
import { sourceTimestamp } from "./sources.mjs";
import { isHeroUrl, isProspleUrl } from "../src/boards.ts";

const base = "https://au.prosple.com";
const categories = [
  "computer-science-graduate-jobs-programs-in-australia-317340",
  "technology-internships-in-australia-340349",
  "data-internships-in-australia-323003",
  "fintech-internships-in-australia-325644",
  "product-design-internships-in-australia-326706",
  "information-technology-it-graduate-jobs-programs-australia-174588",
  "information-technology-it-internships-australia-178432",
  "software-engineering-graduate-jobs-programs-australia-169306",
  "software-engineering-internships-in-australia-322408",
  "data-science-graduate-jobs-programs-australia-229149",
  "cyber-security-graduate-jobs-programs-australia-313235",
  "cyber-security-internships-australia-236681",
  "data-science-internships-in-australia-321942",
  "computer-engineering-internships-australia-177255",
  "data-engineering-internships-in-australia-323698",
  "business-analyst-graduate-jobs-programs-australia-238846",
  "data-analytics-graduate-jobs-programs-australia-229148",
  "data-analyst-internships-in-australia-322250",
  "mechatronic-engineering-internships-in-adelaide-australia-179447",
  "information-technology-it-internships-in-melbourne-australia-178441",
  "science-technology-graduate-jobs-programs-in-sydney-australia-175986",
  "entry-level-information-technology-it-jobs-programs-in-australia-327097",
  "ux-design-graduate-jobs-programs-in-australia-317031",
];
// Prefer existing direct sources, including the employer-confirmed TikTok feed.
const direct =
  /^(?:macquarie-technology-group|maincode|tiktok-australia|amazon-australia-new-zealand|wtw-australia|robert-bosch-australia|the-university-of-queensland|paypal-australia|cisco-australia|ge-vernova-australia|leidos-australia|accenture-australia-and-new-zealand|telstra|imc-trading|tower-research-capital)$/;
const tech =
  /(?:^|-)(?:it|ict|ai|data|hardware|analytics?|cyber(?:security)?|digital|network(?:ing)?|devops|devsecops|software|web|developer|programmer|test(?:er)?|robotics|automation|integration-engineer|cloud|it-support|information-systems|business-analyst|machine-learning|product-designer|ui|ux|service-desk|help-desk|support-engineer|technology|technical-support|m365|systems?-engineer(?:ing)?|linux|quantitative-research|computer|solutions?-engineer|telecom(?:munication)?s|firmware|kernel-engineer(?:ing)?|ediscovery)(?:-|$)/;
const exclude =
  /(?:^|-)(?:senior|manager|lead|principal|director|talent-pool|register|expressions?-of-interest|virtual-experience|bootcamp|course|digital-marketing|data-entry|product-developer|civil|mechanical|electrical|defence-weapons|student-marketeer|analytics-sales)(?:-|$)/;
const titleKey = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

// Only take cards explicitly marked as open for applications and free of
// placement fees. Recheck status, country and dates on each detail page.
function cards(html) {
  const entries = new Map();
  const text = html.replaceAll('\\"', '"');
  const matches = text.split(/(?=\{"id":"\d+","url":"\/graduate-employers\/)/);
  let recognized = false;
  for (const part of matches) {
    const row =
      /^\{"id":"(\d+)","url":"(\/graduate-employers\/([a-z0-9-]+)\/jobs-internships\/([a-z0-9-]+))"/.exec(
        part,
      );
    if (!row) continue;
    const [, id, path, company, slug] = row;
    const meta = part.slice(0, 1800);
    if (!/"feesApply":(?:true|false),"isPreRegister":(?:true|false)/.test(meta)) continue;
    recognized = true;
    // The public title can be more specific than a generic or older URL.
    // Only the detail title can confirm that the vacancy is technical.
    const title = titleKey(
      /^,"title":"([^"]{1,160})"/.exec(meta.slice(row[0].length))?.[1] ?? "",
    );
    if (
      !meta.includes('"feesApply":false,"isPreRegister":false') ||
      direct.test(company) ||
      (!tech.test(slug) && !tech.test(title)) ||
      exclude.test(slug) ||
      exclude.test(title) ||
      !isProspleUrl(base + path)
    )
      continue;
    entries.set(id, base + path);
  }
  if (!recognized && !html.includes("No jobs found"))
    throw new Error("Unrecognized Australian vacancy index");
  return entries;
}

function posting(html, id, url, now) {
  const data = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(
    html,
  );
  if (!data) throw new Error("Missing public job details");
  const job = JSON.parse(data[1])?.props?.pageProps?.opportunity;
  if (job?.id !== id) throw new Error("Wrong public posting");
  const companyPath = new URL(url).pathname.split("/jobs-internships/")[0];
  const employer = job.parentEmployer?.detailPageURL;
  if (!employer || (employer !== companyPath && `${employer}-australia` !== companyPath))
    return null;
  const open = sourceTimestamp(job.applicationsOpenDate);
  const close = sourceTimestamp(job.applicationsCloseDate);
  const onsite = job.applicationProcess?.processType === "Direct" && !job.applyByUrl;
  if (
    job.applicationsOpen !== true ||
    job.expired !== false ||
    job.experienceRequired !== false ||
    (!onsite && !/^https:\/\//.test(job.applyByUrl)) ||
    typeof job.title !== "string" ||
    !tech.test(titleKey(job.title)) ||
    exclude.test(titleKey(job.title)) ||
    !job.parentEmployer.title ||
    !job.overview?.fullText ||
    !/^[1-9]\d{9}$/.test(job.created) ||
    !Number.isSafeInteger(Number(job.created)) ||
    Number(job.created) * 1000 > now ||
    (!job.applicationsCloseDate && now - Number(job.created) * 1000 > 90 * 86_400_000) ||
    open === undefined ||
    close === undefined ||
    (open && Date.parse(open) > now) ||
    (close && Date.parse(close) <= now) ||
    job.applicationsCloseDateExpired ||
    /expressions? of interest|talent (?:pool|community)|pre-?register|unpaid placement fee/i.test(
      job.title,
    )
  )
    return null;

  const locations = [
    ...new Set(
      (job.geoAddresses ?? [])
        .filter((place) => place.country === "Australia" && !place.targetingOnly && place.label)
        .map((place) => place.label),
    ),
  ];
  if (!locations.length || locations.join("; ").length > 240) return null;
  const types = job.opportunityTypes?.map((type) => type.id) ?? [];
  const internship =
    types.includes("2") && /intern|vacation|placement|student|undergraduate/i.test(job.title);
  if (!internship && !types.includes("1") && !/cadet|junior|trainee/i.test(job.title)) return null;
  // Some employers use Prosple's own application form.
  const application = new URL(onsite ? url : job.applyByUrl);
  if (application.username || application.password) return null;
  const rights = job.workingRights
    ?.find((row) => row.label === "Australia")
    ?.children?.map((row) => row.label)
    .filter(Boolean);
  const eligibility = rights?.length ? `Listed work rights — ${rights.join(", ")}.\n` : "";
  for (const key of [...application.searchParams.keys()])
    if (key.startsWith("utm_")) application.searchParams.delete(key);
  application.hash = "";
  // A parent company and a subsidiary can advertise a single Workday
  // requisition under two brands, with different suffixes on each site.
  const req =
    application.hostname.endsWith(".myworkdayjobs.com") &&
    /_(R\d+)(?:-\d+)?$/.exec(application.pathname);
  const applicationKey = req
    ? JSON.stringify([application.hostname, req[1], job.title, locations])
    : application.href;
  return {
    id,
    title: job.title,
    company: job.parentEmployer.title,
    ...(internship
      ? {}
      : {
          careerType: /\bgraduates?\b/i.test(job.title) ? "graduate" : "entry",
        }),
    location: { name: locations.join("; ") },
    absolute_url: url,
    content: eligibility + job.overview.fullText,
    first_published: new Date(Number(job.created) * 1000).toISOString(),
    application_deadline: job.applicationsCloseDate,
    application: applicationKey,
  };
}

export async function australianTechJobs(
  fetcher = fetch,
  now = new Date(),
  wait = delay,
  applications,
) {
  const timeout = AbortSignal.timeout(180_000);
  async function read(url) {
    await wait(220);
    const response = await fetcher(url, {
      redirect: "error",
      signal: AbortSignal.any([timeout, AbortSignal.timeout(14_000)]),
      headers: { "User-Agent": "Overlap/1.0 student role directory" },
    });
    if (response.status === 404 || response.status === 410) return null;
    if (!response.ok) throw new Error("Unavailable Australian jobs page");
    return response.text();
  }
  const links = new Map();
  for (const category of categories) {
    const route = `/search-jobs/${category}`;
    // Bound the work even if search returns a very large or cyclic index.
    for (let page = 1; page <= 6; page++) {
      const html = await read(base + route + (page === 1 ? "" : `?page=${page}`));
      if (!html) throw new Error("Missing Australian jobs category");
      for (const [id, url] of cards(html)) links.set(id, url);
      if (!html.includes(`href="${route}?page=${page + 1}"`)) break;
    }
  }
  if (links.size > 180) throw new Error("Unexpected volume on Australian jobs board");
  const queue = links.entries();
  const results = [];
  let failures = 0;
  async function details() {
    for (const [id, url] of queue) {
      try {
        const html = await read(url);
        const role = html && posting(html, id, url, now);
        if (role) results.push(role);
      } catch {
        failures++;
      }
    }
  }
  await Promise.all([details(), details()]);
  if (failures) throw new Error(`Incomplete Australian jobs board (${failures} details)`);
  // A vacancy may be re-listed under a new directory ID or for each target
  // city. Collapse shared applications and repeated title / location pairs.
  const seen = new Set();
  const jobs = [];
  for (const { application, ...job } of results.sort(
    (a, b) => b.first_published.localeCompare(a.first_published) || a.id.localeCompare(b.id),
  )) {
    const sameRole = JSON.stringify([job.company, job.location.name, job.title.toLowerCase()]);
    if (seen.has(application) || seen.has(sameRole)) continue;
    seen.add(application);
    seen.add(sameRole);
    // Different names or suburbs may point to the same application. Use the
    // direct canonical link to deduplicate without publishing referral data.
    const directUrl = application.split("?")[0];
    if (isHeroUrl(directUrl)) applications?.set(job.id, directUrl);
    jobs.push(job);
  }
  return jobs;
}
