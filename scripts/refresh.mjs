import { mkdir, rename, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { changesSince, employers, matchesPosting, parseFeed } from "../src/boards.ts";

import { eligibility } from "../src/eligibility.ts";
import { findSkills } from "../src/searchSkills.ts";
import { leverJobs, readWithinLimit, sourceTimestamp } from "./sources.mjs";
import { amazonJobs, amazonEarlyJobs } from "./amazon.mjs";
import { workdayJobs } from "./workday.mjs";
import { tiktokJobs } from "./tiktok.mjs";
import { workableJobs } from "./workable.mjs";
import { australianTechJobs } from "./australia.mjs";
import { heroJobs, withoutHeroDuplicates } from "./au-extra.mjs";
import { jpmorganJobs } from "./jpmorgan.mjs";
import { wtwJobs } from "./wtw.mjs";

const entities = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  bull: "•",
};

// Greenhouse sends entity-encoded markup. Normalize it as text only, never as DOM.
function decode(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (original, key) => {
    if (!key.startsWith("#")) return Object.hasOwn(entities, key) ? entities[key] : original;
    const cp =
      key[1].toLowerCase() === "x" ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1));
    return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : " ";
  });
}

function plain(value) {
  if (typeof value !== "string") return "";
  return decode(
    decode(value)
      .replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "\n")
      .replace(/<\/?(p|li|div|br|h[1-6])\b[^>]*>/gi, "\n")
      .replace(/<[^>]*>/g, ""),
  ).trim();
}

function label(value) {
  return plain(value).replace(/\s+/g, " ");
}

function locationFor(job) {
  const name = label(job.location?.name)
    .replace(/^(?:BLANK,\s*)+/, "")
    .replace(/,\s*/g, ", ");
  if (!/^(in-office|hybrid|remote)$/i.test(name) || !Array.isArray(job.offices)) return name;
  const offices = job.offices.map((office) => label(office?.name)).filter(Boolean);
  return offices.length ? `${name} · ${offices.join("; ")}` : name;
}

// Search the whole public description before budgeting space for the excerpt.
// Keep one piece of source text per skill, with context even on long lines.
function skillLines(lines, budget) {
  const source = lines.join("\n");
  const hits = findSkills(source).sort((a, b) => a.start - b.start);
  if (!hits.length) return [];
  const whole = [
    ...new Set(
      hits.map(({ start }) => {
        const end = source.indexOf("\n", start);
        return source.slice(source.lastIndexOf("\n", start) + 1, end === -1 ? undefined : end);
      }),
    ),
  ];
  if (whole.join("\n").length <= budget) return whole;

  // Adjacent hit windows overlap frequently in lists of tools. Merge them
  // before tightening the context to fit the 650-character public limit.
  for (const radius of [120, 80, 55, 35, 20, 10, 4, 0]) {
    const spans = [];
    for (const hit of hits) {
      const start = Math.max(source.lastIndexOf("\n", hit.start) + 1, hit.start - radius);
      const lineEnd = source.indexOf("\n", hit.end);
      const end = Math.min(lineEnd < 0 ? source.length : lineEnd, hit.end + radius);
      const last = spans.at(-1);
      if (last && start <= last.end) last.end = Math.max(last.end, end);
      else spans.push({ start, end });
    }
    const snippets = spans.map(({ start, end }) => {
      const left = start > 0 && source[start - 1] !== "\n";
      const right = end < source.length && source[end] !== "\n";
      const text = source.slice(start, end).trim();
      return (left ? "…" : "") + text + (right ? "…" : "");
    });
    if (snippets.join("\n").length <= budget) return snippets;
  }
  throw new Error("Skills exceed the excerpt limit");
}

export function excerpt(value, title = "") {
  const description = plain(value);
  if (!description) return "";
  const sentences = description
    .split(/[\r\n]+|(?<=[.!?])(?<!\b[A-Z]\.[A-Z]\.)\s+/)
    .map((line) =>
      line
        .trim()
        .replace(/\s+/g, " ")
        .replace(/https?:\/\/\S+|\S+@\S+/gi, "…"),
    )
    .filter(Boolean);
  // Keep an exact statement with its qualifiers. Never extract a positive
  // sentence if the larger posting contradicted or qualified that promise.
  const { quote } = eligibility(sentences.join("\n"));
  const lines = sentences.filter((line) => {
    if (line === quote) return true;
    const { kind } = eligibility(line);
    return kind !== "international" && kind !== "sponsorship";
  });
  const budget = quote ? 649 - quote.length : 650;
  const skillText = skillLines([...lines, title].filter(Boolean), budget);
  const conditions = lines.filter((line) =>
    /\b(Listed work rights|per hour plus superannuation|open to .+ only|candidates only|applicants only|eligible to apply only|Australian citizens? only|1[+] years? of .{0,80}experience|no experience (is )?required)\b/i.test(
      line,
    ),
  );
  const requirements = lines.filter((line) =>
    /\b(experience (with|in|using)|proficiency|proficient|technical skills|degree|pursuing|familiarity|enrolled|graduate|graduation|coursework)\b/i.test(
      line,
    ),
  );
  const tasks = lines.filter((line) =>
    /^(?:- )?(build|develop|contribute|design|create|collaborate|analy[sz]e|you will|you’ll|you'll)\b/i.test(
      line,
    ),
  );
  const chosen = new Set(quote ? [quote, ...skillText] : skillText);
  for (const line of [...conditions, ...requirements, ...tasks, ...lines]) {
    if (chosen.size >= 3) break;
    if (line.length < 6 || /:$/.test(line) || /\b(to|who|will) excel\b|\breact to\b/i.test(line))
      continue;
    if ([...chosen, line].join("\n").length <= 650) chosen.add(line);
  }
  const result = [...chosen].join("\n");
  if (result) return result;
  const fallback = lines.join("\n");
  return fallback.length > 650 ? `${fallback.slice(0, 649)}…` : fallback;
}

function supportedTitle(title, classified = false) {
  const intern =
    /\b(interns?|internships?|co[ -]?op|vacationer|vacation (?:program|student)|industrial placement)\b/i.test(
      title,
    );
  const staff =
    /\b(intern(ship)?|co[ -]?op)\s+(program\s+)?(manager|coordinator|recruiter|director|supervisor)\b/i.test(
      title,
    );
  const speculative =
    /resume submission|expressions? of interest|talent pool|talent community/i.test(title);
  return title && title.length <= 100 && !staff && !speculative && (intern || classified);
}

function posting(board, job, now) {
  const { provider, company: employer } = employers[board];
  const ashby = provider === "ashby";
  if (!job || (ashby && job.isListed !== true)) return null;
  const title = label(job.title);
  // Drop explicitly finished annual programs. Leave cross-year placements
  // and graduation windows alone rather than guessing a close date.
  const cohort = /^(20\d\d) (?:[a-z& -]+ )?(?:graduate program|summer internship)$/i.exec(title);
  if (cohort && Number(cohort[1]) < now.getUTCFullYear()) return null;
  const company =
    provider === "prosple" || provider === "employmenthero" ? label(job.company) : employer;
  if (!company || company.length > 100) return null;
  // Only curated adapters can add non-internship roles. Untrusted fields on
  // raw API records must never bypass the internship selection rules.
  const localGraduate =
    (board === "macquarietechnologygroup" || board === "maincode") &&
    /\bgraduate\b/i.test(title) &&
    /\b(software|cloud|cyber|networking|AI|data)\b/i.test(title) &&
    /\b(sydney|melbourne|brisbane|perth|canberra|australia)\b/i.test(
      ashby ? label(job.location) : locationFor(job),
    );
  const careerType = localGraduate
    ? "graduate"
    : [
          "workable",
          "workday",
          "tiktok",
          "amazon",
          "prosple",
          "employmenthero",
          "smartrecruiters",
        ].includes(provider)
      ? job.careerType
      : undefined;
  if (
    !supportedTitle(
      title,
      !!careerType ||
        (ashby && job.employmentType === "Intern") ||
        ((provider === "lever" || provider === "jpmorgan") && job.classified === true),
    )
  )
    return null;

  const url = ashby ? job.jobUrl : job.absolute_url;
  if (typeof job.id !== "string" && !Number.isSafeInteger(job.id)) return null;
  const id = String(job.id);
  const location = ashby ? label(job.location) : locationFor(job);
  const publishedAt = sourceTimestamp(ashby ? job.publishedAt : job.first_published);
  const deadline = sourceTimestamp(ashby ? job.applicationDeadline : job.application_deadline);
  if (
    !location ||
    location.length > 240 ||
    !matchesPosting(url, board, id) ||
    publishedAt === undefined ||
    (publishedAt && Date.parse(publishedAt) > now) ||
    (provider === "smartrecruiters" && publishedAt && now - Date.parse(publishedAt) > 365 * 86400000) ||
    deadline === undefined ||
    (deadline && Date.parse(deadline) <= now)
  )
    return null;
  const body = ashby ? job.descriptionPlain : job.content;
  if (pastClosingDate(body, now)) return null;
  const snippet = excerpt(body, title);
  if (!snippet) return null;
  return {
    board,
    id,
    company,
    title,
    location,
    url,
    publishedAt,
    deadline,
    excerpt: snippet,
    ...(careerType && { careerType }),
  };
}

async function requestJson(fetcher, url, boardSignal) {
  const request = () =>
    fetcher(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Overlap/1.0 internship directory",
      },
      signal: boardSignal
        ? AbortSignal.any([boardSignal, AbortSignal.timeout(25_000)])
        : AbortSignal.timeout(25_000),
      redirect: "error",
    });
  let res = await request().catch(() => null);
  if (!res || res.status >= 500) {
    await delay(300);
    res = await request();
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Some Australian listings remain active after a deadline stated only in prose.
// Suppress an unambiguously past date without inventing a closing time.
function pastClosingDate(content, now) {
  const closing =
    /applications?\s+clos(?:e|ing)(?:\s+date)?[:\s]+(?:on\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\s+(20\d\d)/i.exec(
      label(content),
    );
  if (!closing) return false;
  const instant = Date.parse(`${closing[1]} ${closing[2]} ${closing[3]} 00:00:00 GMT`);
  return instant + 86_400_000 <= now;
}

async function smartJobs(fetcher, slug, now, country, wait) {
  const endpoint = `https://api.smartrecruiters.com/v1/companies/${slug}/postings`;
  const jobs = [];
  const boardSignal = AbortSignal.timeout(120_000);
  const us = country === "us";
  let details = 0;
  const ids = new Set();
  let total;
  let offset = 0;
  while (true) {
    const { content, totalFound } = await requestJson(
      fetcher,
      `${endpoint}?country=${country}&limit=100&offset=${offset}${us ? "&q=intern" : ""}`,
      boardSignal,
    );
    total ??= totalFound;
    if (
      !Array.isArray(content) ||
      !Number.isInteger(totalFound) ||
      totalFound < 0 ||
      totalFound > (us ? 800 : 500) ||
      totalFound !== total ||
      content.length > Math.min(100, total - offset) ||
      (!content.length && totalFound > offset)
    )
      throw new Error("Incomplete SmartRecruiters board");
    for (const summary of content) {
      if (!summary?.id || ids.has(summary.id))
        throw new Error("Missing or repeated SmartRecruiters ID");
      ids.add(summary.id);
      const graduate =
        !us &&
        /\bgraduate\b/i.test(label(summary?.name)) &&
        /\b(?:mechatronics|robotics|software|cybersecurity|data|IT|technology|digital)\b/i.test(
          label(summary?.name),
        ) &&
        !/\b(senior|manager|test posting|lead)\b/i.test(label(summary?.name));
      if (
        summary?.visibility !== "PUBLIC" ||
        summary.location?.country !== country ||
        !supportedTitle(label(summary.name), graduate)
      )
        continue;
      const { id } = summary;
      if (typeof id !== "string" || !/^[1-9]\d{0,15}$/.test(id)) continue;
      if (++details > 80) throw new Error("Too many SmartRecruiters detail requests");
      await wait(180);
      // Build detail requests ourselves. Never follow a URL supplied by a record.
      const detail = await requestJson(fetcher, `${endpoint}/${id}`, boardSignal);
      if (detail.id !== id || detail.company?.identifier !== slug)
        throw new Error("Unexpected SmartRecruiters posting");
      if (
        detail.active !== true ||
        detail.visibility !== "PUBLIC" ||
        detail.location?.country !== country ||
        summary.name !== detail.name ||
        (us && !detail.location.city && !detail.location.fullLocation)
      )
        continue;
      const sections = detail.jobAd?.sections;
      const text = [
        sections?.qualifications?.text,
        sections?.jobDescription?.text,
        sections?.additionalInformation?.text,
      ].join("\n");
      if (pastClosingDate(text, now)) continue;
      if (
        graduate &&
        !/\b(?:programming|automation|data analytics|software|IT|computer science)\b/i.test(text)
      )
        continue;
      const address = label(detail.location.fullLocation || detail.location.city);
      const region = us ? "United States" : "Australia";
      const name = address.includes(region) ? address : [address, region].filter(Boolean).join(", ");
      jobs.push({
        id,
        title: detail.name,
        ...(graduate && { careerType: "graduate" }),
        location: { name },
        absolute_url: detail.postingUrl,
        first_published: detail.releasedDate,
        content: text,
      });
    }
    offset += content.length;
    if (offset >= totalFound) return jobs;
  }
}

// The largest Greenhouse boards exceed the per-response cap. Fetch only details
// for relevant titles, always under the fixed employer endpoint.
export function spaceXJobs(fetcher, wait = delay) {
  return indexedJobs("spacex", fetcher, wait);
}

async function indexedJobs(board, fetcher, wait) {
  const base = `https://boards-api.greenhouse.io/v1/boards/${board}/jobs`;
  const budget = AbortSignal.timeout(90_000);
  const { jobs, meta } = await requestJson(fetcher, base, budget);
  if (
    !Array.isArray(jobs) ||
    jobs.length > 15000 ||
    ((jobs.length || meta) && meta?.total !== jobs.length)
  )
    throw new Error("Incomplete Greenhouse index");
  const targets = jobs.filter((job) => supportedTitle(label(job?.title)));
  if (targets.length > 80 || (jobs.length && !jobs.some((job) => job?.title && job?.id)))
    throw new Error("Unexpected Greenhouse index");
  const details = [];
  for (const job of targets) {
    if (!Number.isSafeInteger(job.id) || !matchesPosting(job.absolute_url, board, String(job.id)))
      throw new Error("Unexpected Greenhouse posting");
    await wait(150);
    const item = await requestJson(fetcher, `${base}/${job.id}`, budget);
    if (
      item.id !== job.id ||
      item.title !== job.title ||
      item.absolute_url !== job.absolute_url ||
      !label(item.content)
    )
      throw new Error("Mismatched Greenhouse detail");
    details.push(item);
  }
  return details;
}

async function readBoard(fetcher, board, now, wait, applications) {
  const employer = employers[board];
  let jobs;
  const read = (url) => requestJson(fetcher, url);
  if (board === "spacex" || board === "andurilindustries") {
    jobs = await indexedJobs(board, fetcher, wait);
  } else if (employer.provider === "workday") {
    jobs = await workdayJobs(board, fetcher, now);
  } else if (employer.provider === "jpmorgan") {
    jobs = await jpmorganJobs(fetcher, now);
  } else if (employer.provider === "amazon") {
    jobs = [...(await amazonJobs(read)), ...(await amazonEarlyJobs(read, now))];
  } else if (employer.provider === "employmenthero") {
    jobs = await heroJobs(fetcher, now, wait);
  } else if (employer.provider === "prosple") {
    jobs = await australianTechJobs(fetcher, now, wait, applications);
  } else if (employer.provider === "tiktok") {
    jobs = await tiktokJobs(fetcher, now);
  } else if (employer.provider === "workable") {
    jobs = await workableJobs(board, read);
  } else if (employer.provider === "wtw") {
    jobs = await wtwJobs(fetcher);
  } else if (employer.provider === "lever") {
    jobs = await leverJobs(board, read);
  } else if (employer.provider === "smartrecruiters") {
    jobs = await smartJobs(fetcher, employer.slug, now, "au", wait);
    // The US search also matches descriptions. Confirm internship status by title
    // and check country and availability on each employer's own posting.
    if (employer.includeUS) jobs.push(...await smartJobs(fetcher, employer.slug, now, "us", wait));
  } else {
    const url =
      employer.provider === "ashby"
        ? `https://api.ashbyhq.com/posting-api/job-board/${board}`
        : `https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`;
    jobs = (await requestJson(fetcher, url)).jobs;
  }
  if (!Array.isArray(jobs) || (jobs.length && !jobs.some((job) => job?.id && label(job.title)))) {
    throw new Error("Expected a jobs array with posting IDs and titles");
  }
  const openings = new Map();
  const seen = new Set();
  for (const job of jobs) {
    const role = posting(board, job, now);
    if (!role || openings.has(role.id)) continue;
    // Equal snippets can hide very different responsibilities. Compare the full
    // supplied text and dates before collapsing duplicate advertisements.
    const key = JSON.stringify([
      role.company,
      role.title,
      role.location,
      role.publishedAt,
      role.deadline,
      job.descriptionPlain ?? job.content,
    ]);
    if (seen.has(key)) continue;
    seen.add(key);
    openings.set(role.id, role);
  }
  return [...openings.values()];
}

export async function collect(fetcher = fetch, now = new Date(), wait = delay) {
  const read = async (url, init) => readWithinLimit(await fetcher(url, init));
  const boards = Object.keys(employers);
  const remaining = boards.values();
  const results = new Map();
  const applications = new Map();
  async function worker() {
    for (const board of remaining) {
      try {
        results.set(board, await readBoard(read, board, now, wait, applications));
      } catch {
        // Never include response bodies or untrusted job content in logs.
        if (import.meta.main) console.warn(`Unavailable board: ${board}`);
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (results.size < boards.length * 0.7) throw new Error("Too few healthy job boards");
  const checked = boards.filter((board) => results.has(board));
  const jobs = checked
    .flatMap((board) => results.get(board))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  return parseFeed({
    version: 1,
    checkedAt: now.toISOString(),
    boards: checked,
    jobs: withoutHeroDuplicates(jobs, applications),
  });
}

// Only the collector reads this public baseline. No second browser request,
// private history or guesses from posting dates are needed. Preflight checks
// the result again against the actual Pages branch before publication.
export async function previousSnapshot(fetcher = fetch) {
  const url = "https://jimmygodlight.github.io/Spec-Driven-PR-Agent/internships.json";
  const read = async (address, init) => readWithinLimit(await fetcher(address, {
    ...init,
    cache: "no-store",
    credentials: "omit",
  }));
  try {
    return parseFeed(await requestJson(read, url));
  } catch {
    throw new Error("Could not validate the previous Pages snapshot.");
  }
}

if (import.meta.main) {
  const previous = await previousSnapshot();
  const current = await collect();
  const feed = parseFeed({ ...current, changes: changesSince(previous, current) });
  const destination = "public/internships.json";
  const temporary = `${destination}.${process.pid}.tmp`;
  await mkdir("public", { recursive: true });
  await writeFile(temporary, `${JSON.stringify(feed)}\n`, { flag: "wx" });
  await rename(temporary, destination);
  console.log(
    `${feed.checkedAt} — ${feed.jobs.length} roles from ${feed.boards.length}/${Object.keys(employers).length} boards checked.`,
  );
}
