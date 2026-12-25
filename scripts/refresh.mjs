import { mkdir, rename, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { employers, matchesPosting, parseFeed } from "../src/boards.ts";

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

// Prefer exact skill mentions and qualifications over company introductions.
// Keep selected sentences in source order, with line breaks to separate excerpts.
function excerpt(value) {
  const lines = plain(value)
    .split(/[\r\n]+|(?<=[.!?])(?<!\b[A-Z]\.[A-Z]\.)\s+/)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter((line) => line.length >= 6 && !/https?:|@|\bto excel\b|:$/.test(line));
  const useful = lines.filter((line) => /\b(SQL|Python|Excel|React)\b/i.test(line));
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
  const candidates = [...new Set([...useful, ...requirements, ...tasks, ...lines])];
  const chosen = new Set();
  let length = 0;
  for (const line of candidates) {
    if (chosen.size && length + line.length > 650) continue;
    chosen.add(line);
    length += line.length + 1;
    if (chosen.size === 3) break;
  }
  const result = [...chosen].sort((a, b) => lines.indexOf(a) - lines.indexOf(b)).join("\n");
  return result.length > 650 ? `${result.slice(0, 649)}…` : result;
}

function timestamp(value) {
  if (value == null) return null;
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  ) {
    return undefined;
  }
  return new Date(value).toISOString();
}

function internship(title, classified = false) {
  const intern = /\b(interns?|internships?|co[ -]?op)\b/i.test(title);
  const staff =
    /\b(intern(ship)?|co[ -]?op)\s+(program\s+)?(manager|coordinator|recruiter|director|supervisor)\b/i.test(
      title,
    );
  const speculative =
    /resume submission|expressions? of interest|talent pool|talent community/i.test(title);
  return title && title.length <= 100 && !staff && !speculative && (intern || classified);
}

function posting(board, job, now) {
  const { provider, company } = employers[board];
  const ashby = provider === "ashby";
  if (!job || (ashby && job.isListed !== true)) return null;
  const title = label(job.title);
  if (!internship(title, ashby && job.employmentType === "Intern")) return null;

  const url = ashby ? job.jobUrl : job.absolute_url;
  if (typeof job.id !== "string" && !Number.isSafeInteger(job.id)) return null;
  const id = String(job.id);
  const location = ashby ? label(job.location) : locationFor(job);
  const publishedAt = timestamp(ashby ? job.publishedAt : job.first_published);
  const deadline = timestamp(ashby ? job.applicationDeadline : job.application_deadline);
  if (
    !location ||
    location.length > 240 ||
    !matchesPosting(url, board, id) ||
    publishedAt === undefined ||
    (publishedAt && Date.parse(publishedAt) > now) ||
    deadline === undefined ||
    (deadline && Date.parse(deadline) <= now)
  )
    return null;
  const snippet = excerpt(ashby ? job.descriptionPlain : job.content);
  if (!snippet) return null;
  return { board, id, company, title, location, url, publishedAt, deadline, excerpt: snippet };
}

async function requestJson(fetcher, url) {
  const request = () =>
    fetcher(url, {
      headers: { Accept: "application/json", "User-Agent": "Overlap/1.0 internship directory" },
      signal: AbortSignal.timeout(25000),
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

async function australianJobs(fetcher, slug, now) {
  const endpoint = `https://api.smartrecruiters.com/v1/companies/${slug}/postings`;
  const jobs = [];
  let offset = 0;
  while (true) {
    const { content, totalFound } = await requestJson(
      fetcher,
      `${endpoint}?country=au&limit=100&offset=${offset}`,
    );
    if (
      !Array.isArray(content) ||
      !Number.isInteger(totalFound) ||
      totalFound < 0 ||
      totalFound > 500 ||
      (!content.length && totalFound > offset)
    )
      throw new Error("Incomplete AU board");
    for (const summary of content) {
      if (
        summary?.visibility !== "PUBLIC" ||
        summary.location?.country !== "au" ||
        !internship(label(summary.name))
      )
        continue;
      const { id } = summary;
      if (typeof id !== "string" || !/^[1-9]\d{0,15}$/.test(id)) continue;
      // Build detail requests ourselves. Never follow a URL supplied by a record.
      const detail = await requestJson(fetcher, `${endpoint}/${id}`);
      if (detail.id !== id || detail.company?.identifier !== slug)
        throw new Error("Unexpected AU posting");
      if (
        detail.active !== true ||
        detail.visibility !== "PUBLIC" ||
        detail.location?.country !== "au"
      )
        continue;
      const sections = detail.jobAd?.sections;
      const text = [
        sections?.qualifications?.text,
        sections?.jobDescription?.text,
        sections?.additionalInformation?.text,
      ].join("\n");
      if (pastClosingDate(text, now)) continue;
      const address = label(detail.location.fullLocation || detail.location.city);
      const name = /\bAustralia\b/i.test(address)
        ? address
        : [address, "Australia"].filter(Boolean).join(", ");
      jobs.push({
        id,
        title: detail.name,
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

async function readBoard(fetcher, board, now) {
  const employer = employers[board];
  let jobs;
  if (employer.provider === "smartrecruiters") {
    jobs = await australianJobs(fetcher, employer.slug, now);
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
  for (const job of jobs) {
    const role = posting(board, job, now);
    if (role) openings.set(role.id, role);
  }
  return [...openings.values()];
}

export async function collect(fetcher = fetch, now = new Date()) {
  const boards = Object.keys(employers);
  const remaining = boards.values();
  const results = new Map();
  async function worker() {
    for (const board of remaining) {
      try {
        results.set(board, await readBoard(fetcher, board, now));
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
  return parseFeed({ version: 1, checkedAt: now.toISOString(), boards: checked, jobs });
}

if (import.meta.main) {
  const feed = await collect();
  const destination = "public/internships.json";
  const temporary = `${destination}.${process.pid}.tmp`;
  await mkdir("public", { recursive: true });
  await writeFile(temporary, `${JSON.stringify(feed)}\n`, { flag: "wx" });
  await rename(temporary, destination);
  console.log(
    `${feed.checkedAt} — ${feed.jobs.length} internships from ${feed.boards.length}/${Object.keys(employers).length} boards checked.`,
  );
}
