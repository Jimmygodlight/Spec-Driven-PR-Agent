// Read only Employment Hero's public Australian job index and canonical
// posting pages. An index entry alone is insufficient evidence of an open job.
import { setTimeout as delay } from "node:timers/promises";
import { isHeroUrl, matchesPosting } from "../src/boards.ts";
import { sourceTimestamp } from "./sources.mjs";

const host = "https://employmenthero.com";
const early =
  /\b(?:junior|grad(?:uate)?s?|intern(?:ships?)?|trainee(?:ship)?|cadet|entry level|level 1|l1|associate)\b/i;
const tech =
  /\b(?:software|developer|programmer|it support|ict support|service desk|help ?desk|tech(?:nical)? support|desktop support|support engineer|systems administrator|ict officer|cyber ?security|data analyst|data analytics|data engineer|data science|business analyst|solutions engineer|reporting engineer|technology consultant|graduate ai|ai graduate|ai automation|m365 consultant|network engineer|product designer|test analyst|it technician)\b/i;
const sample =
  /\b(?:ict support|it support|help ?desk|service desk|tech support|desktop support|support engineer|ict officer|it technician|ai automation)\b/i;
const exclude =
  /\b(?:senior|sr|lead|manager|head of|principal|architect|test job|expressions? of interest|talent pool|talent community|register your interest|recruitment pool|level [23]|l[23]|product developer|technical sales|property developer|business development)\b/i;
const words = (name) => name.replace(/[^a-z0-9]+/gi, " ").trim();

function stage(title, text, level) {
  const name = words(title);
  if (!tech.test(name) || exclude.test(name)) return null;

  if (!/^(?:Entry Level|Internship|Associate|Graduate)$/i.test(level)) return null;
  const summary = text.replace(/<[^>]+>|&nbsp;/gi, " ").replace(/\s+/g, " ");
  if (
    /\b(?:expressions? of interest|applications? (?:have )?closed|placement fee)\b/i.test(summary)
  )
    return null;
  // A publisher's entry-level tag can conflict with a higher experience floor.
  // Look ahead so a company age cannot consume a separate candidate minimum.
  const years =
    /\b(\d+|one|two|three|four|five)(?:\s*[-–—]\s*\d+)?\+?\s*(?:years?|yrs?)\b(?=.{0,52}\bexperience\b)/gi;
  let one = false;
  for (const hit of summary.matchAll(years)) {
    const n = hit[1].toLowerCase();
    // "A company with over 20 years' experience" describes the employer.
    const before = summary.slice(Math.max(0, hit.index - 48), hit.index);
    if (
      n === "0" ||
      /up to\s*$/i.test(before) ||
      /\b(?:company|group of companies|organisation) with (?:over |more than )?$/i.test(before)
    )
      continue;
    if (n !== "1" && n !== "one") return null;
    one = true;
  }
  if (/\bintern(?:ships?)?\b/i.test(name)) return one ? null : "internship";
  if (one) return "oneYear";
  if (/\bgraduates?\b/i.test(name)) return "graduate";
  if (/^entry level$/i.test(level) || /\b(?:junior|cadet|trainee|traineeship)\b/i.test(name))
    return "entry";
  return null;
}

function posting(url, html, now) {
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
  const apply = /<button\b[^>]*class="[^"]*\bjob-apply-button\b[^"]*"[^>]*>/.exec(html)?.[0];
  if (canonical !== url) throw new Error("Mismatched Employment Hero URL");
  if (!apply || /\bdisabled\b|aria-disabled="true"/i.test(apply)) return null;
  const slug = url.split("/").at(-2);
  if (
    !apply.includes(`data-friendly-id="${slug}"`) ||
    !apply.includes('data-careerbeacon-demo-job=""')
  )
    throw new Error("Mismatched Employment Hero application");
  const id = /\bdata-job-id="([a-f0-9-]{36})"/.exec(html)?.[1];
  const schema = [
    ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ].find(([, text]) => text.includes('"JobPosting"'));
  if (!schema || !matchesPosting(url, "employmenthero", id))
    throw new Error("Missing Employment Hero details");
  const job = JSON.parse(schema[1]);
  if (job["@type"] !== "JobPosting") throw new Error("Invalid Employment Hero details");
  const address = job.jobLocation?.address;
  if (address?.addressCountry !== "AU" || !address.addressLocality || !address.addressRegion)
    return null;
  const company = job.hiringOrganization?.name;
  if (
    ![job.title, job.description, company, address.addressLocality, address.addressRegion].every(
      (x) => typeof x === "string" && x.trim(),
    )
  )
    throw new Error("Missing Employment Hero fields");
  const level = /<div class="role-type">[^<]*•\s*([^<•]+)<\/div>/.exec(html)?.[1].trim();
  const type = stage(job.title, job.description, level);
  if (!type) return null;
  // Some indexed graduate programmes keep their Apply button after the
  // closing date in the description. Never invent a time for a date-only close.
  const closeText = job.description.replace(/<[^>]+>|&nbsp;/gi, " ").replace(/\s+/g, " ");
  const proseClose =
    /applications? clos(?:e|ing)(?: date)?[ :]+(?:on )?(?:[a-z]+day,? )?(\d\d?)(?:st|nd|rd|th)? ([a-z]{3,9}) (20\d\d)/i.exec(
      closeText,
    );
  if (proseClose) {
    const boundary = Date.parse(`${proseClose[1]} ${proseClose[2]} ${proseClose[3]} 00:00 UTC`);
    if (!Number.isFinite(boundary) || boundary <= now.getTime()) return null;
  } else if (/applications? clos(?:e|ing)\b/i.test(closeText)) return null;
  const publication = sourceTimestamp(`${job.datePosted}T00:00:00Z`);
  const close = sourceTimestamp(job.validThrough);
  if (
    !publication ||
    Date.parse(publication) > now ||
    now - Date.parse(publication) > 90 * 86400000 ||
    close === undefined ||
    (close && Date.parse(close) <= now)
  )
    return null;
  return {
    id,
    title: job.title,
    company,
    absolute_url: url,
    location: { name: `${address.addressLocality}, ${address.addressRegion}, Australia` },
    content: job.description,
    first_published: publication,
    application_deadline: close,
    ...(type !== "internship" && { careerType: type }),
  };
}

export async function heroJobs(fetcher = fetch, now = new Date(), wait = delay) {
  const timeout = AbortSignal.timeout(160_000);
  async function read(url, detail = false) {
    await wait(550);
    const response = await fetcher(url, {
      redirect: "error",
      signal: AbortSignal.any([timeout, AbortSignal.timeout(14000)]),
      headers: { "User-Agent": "Overlap/1.0 student role directory" },
    });
    if (detail && [404, 410].includes(response.status)) return null;
    if (!response.ok) throw new Error("Unavailable Employment Hero source");
    return response.text();
  }
  const index = await read(`${host}/wp-sitemap.xml`);
  const maps = new Set(
    [
      ...index.matchAll(
        /<loc>https:\/\/employmenthero\.com\/wp-sitemap-positions-([1-9]\d?)\.xml<\/loc>/g,
      ),
    ].map((m) => +m[1]),
  );
  if (
    !index.includes("</sitemapindex>") ||
    !maps.size ||
    maps.size > 6 ||
    Math.max(...maps) !== maps.size
  )
    throw new Error("Incomplete Employment Hero index");
  const priority = new Set();
  const others = new Set();
  for (const n of maps) {
    const xml = await read(`${host}/wp-sitemap-positions-${n}.xml`);
    if (!xml.includes("<urlset") || !xml.includes("</urlset>"))
      throw new Error("Incomplete Employment Hero positions");
    for (const [, url] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      if (!isHeroUrl(url)) continue;
      const label = words(url.split("/").at(-2));
      if (!tech.test(label) || exclude.test(label)) continue;
      if (early.test(label)) priority.add(url);
      else if (sample.test(label)) others.add(url);
    }
  }
  // Prefer explicit junior titles, then check a bounded sample for employer
  // entry-level tags. Never crawl the entire listings catalogue.
  if (priority.size > 60) throw new Error("Unexpected Employment Hero volume");
  const jobs = [];
  for (const url of [...priority, ...[...others].slice(0, 28)]) {
    const html = await read(url, true);
    const job = html && posting(url, html, now);
    if (job) jobs.push(job);
  }
  return jobs;
}

export function withoutHeroDuplicates(jobs, applications) {
  // Prefer existing sources when the same employer advertises a role on
  // both sites. Keep separately advertised offices in different cities.
  const key = (job) =>
    JSON.stringify([
      words(job.company)
        .toLowerCase()
        .replace(/ (?:pty (?:ltd|limited)|australia|au)$/, ""),
      words(job.title).toLowerCase(),
      job.location.split(",")[0].trim().toLowerCase(),
    ]);
  const originals = jobs.filter((job) => job.board !== "employmenthero");
  const seen = new Set(originals.map(key));
  const mirrored = new Set(
    originals.filter((job) => job.board === "prosple").map((job) => applications.get(job.id)),
  );
  return jobs.filter((job) => {
    if (job.board !== "employmenthero") return true;
    const role = key(job);
    if (seen.has(role) || mirrored.has(job.url)) return false;
    seen.add(role);
    return true;
  });
}
