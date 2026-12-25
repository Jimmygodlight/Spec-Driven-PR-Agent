// The collector and the browser accept the same employer, posting ID and URL together.
function greenhouse(company: string, host: string, path: string) {
  return { provider: "greenhouse" as const, company, host, path };
}

function ashby(company: string, slug: string) {
  return { provider: "ashby" as const, company, host: "jobs.ashbyhq.com", path: `/${slug}/:id` };
}

function smartRecruiters(company: string, slug: string) {
  return {
    provider: "smartrecruiters" as const,
    company,
    slug,
    host: "jobs.smartrecruiters.com",
    path: `/${slug}/:id`,
  };
}

function lever(company: string, slug: string) {
  return { provider: "lever" as const, company, host: "jobs.lever.co", path: `/${slug}/:id` };
}

function workday(company: string, host: string, site: string) {
  return { provider: "workday" as const, company, host, path: `/${site}/job/` };
}

type Employer =
  | ReturnType<
      typeof greenhouse | typeof ashby | typeof smartRecruiters | typeof lever | typeof workday
    >
  | { provider: "amazon" | "wtw"; company: string; host: string; path: string };
export const employers: Record<string, Employer> = {
  wtw: { provider: "wtw", company: "WTW", host: "careers.wtwco.com", path: "/jobs/" },
  amazon: { provider: "amazon", company: "Amazon", host: "www.amazon.jobs", path: "/en/jobs/:id/" },
  uq: workday("University of Queensland", "uq.wd3.myworkdayjobs.com", "uqcareers"),
  usyd: workday(
    "University of Sydney",
    "usyd.wd105.myworkdayjobs.com",
    "USYD_EXTERNAL_CAREER_SITE",
  ),
  cisco: workday("Cisco", "cisco.wd5.myworkdayjobs.com", "Cisco_Careers"),
  paypal: workday("PayPal", "wd1.myworkdaysite.com", "recruiting/paypal/jobs"),
  gevernova: workday("GE Vernova", "gevernova.wd5.myworkdayjobs.com", "Vernova_ExternalSite"),
  towerresearchcapital: greenhouse(
    "Tower Research Capital",
    "www.tower-research.com",
    "/open-positions/",
  ),
  seek: smartRecruiters("SEEK", "SEEK"),
  qantasgroup: smartRecruiters("Qantas Group", "QantasGroup"),
  asana: greenhouse("Asana", "www.asana.com", "/jobs/apply/:id"),
  affirm: greenhouse("Affirm", "job-boards.greenhouse.io", "/affirm/jobs/:id"),
  twitch: greenhouse("Twitch", "job-boards.greenhouse.io", "/twitch/jobs/:id"),
  databricks: greenhouse("Databricks", "databricks.com", "/company/careers/open-positions/job"),
  scaleai: greenhouse("Scale AI", "job-boards.greenhouse.io", "/scaleai/jobs/:id"),
  nuro: greenhouse("Nuro", "nuro.ai", "/careersitem"),
  neuralink: greenhouse("Neuralink", "boards.greenhouse.io", "/neuralink/jobs/:id"),
  purestorage: greenhouse("Pure Storage", "job-boards.greenhouse.io", "/purestorage/jobs/:id"),
  dropbox: greenhouse("Dropbox", "jobs.dropbox.com", "/listing/:id"),
  roblox: greenhouse("Roblox", "careers.roblox.com", "/jobs/:id"),
  mercor: ashby("Mercor", "mercor"),
  crusoe: ashby("Crusoe", "Crusoe"),
  snowflake: ashby("Snowflake", "snowflake"),
  modal: ashby("Modal", "modal"),
  palantir: lever("Palantir", "palantir"),
  waabi: lever("Waabi", "waabi"),
  zoox: lever("Zoox", "zoox"),
  matchgroup: lever("Match Group", "matchgroup"),
  imc: greenhouse("IMC Trading", "job-boards.eu.greenhouse.io", "/imc/jobs/:id"),
  psiquantum: greenhouse("PsiQuantum", "www.psiquantum.com", "/open-roles"),
  optiverus: greenhouse("Optiver", "www.optiver.com", "/join-us/jobs/:id/"),
  akunacapital: greenhouse("Akuna Capital", "www.akunacapital.com", "/careers/job/:id/"),
  vivcourt: greenhouse("VivCourt", "www.vivcourt.com", "/job-listings/"),
  quantium: greenhouse("Quantium", "job-boards.anz.greenhouse.io", "/quantium/jobs/:id"),
  stripe: greenhouse("Stripe", "stripe.com", "/jobs/search"),
  robinhood: greenhouse("Robinhood", "boards.greenhouse.io", "/robinhood/jobs/:id"),
  figma: greenhouse("Figma", "boards.greenhouse.io", "/figma/jobs/:id"),
  cloudflare: greenhouse("Cloudflare", "boards.greenhouse.io", "/cloudflare/jobs/:id"),
  pinterest: greenhouse("Pinterest", "www.pinterestcareers.com", "/jobs/"),
  datadog: greenhouse("Datadog", "careers.datadoghq.com", "/detail/:id/"),
  epicgames: greenhouse("Epic Games", "epicgames.com", "/careers/jobs/:id"),
  coinbase: greenhouse("Coinbase", "www.coinbase.com", "/careers/positions/:id"),
  duolingo: greenhouse("Duolingo", "careers.duolingo.com", "/jobs/:id"),
  doordashusa: greenhouse("DoorDash", "job-boards.greenhouse.io", "/doordashusa/jobs/:id"),
  mongodb: greenhouse("MongoDB", "www.mongodb.com", "/careers/job/"),
  lyft: greenhouse("Lyft", "app.careerpuck.com", "/job-board/lyft/job/:id"),
  waymo: greenhouse("Waymo", "careers.withwaymo.com", "/jobs"),
  samsara: greenhouse("Samsara", "www.samsara.com", "/company/careers/roles/:id"),
  spacex: greenhouse("SpaceX", "boards.greenhouse.io", "/spacex/jobs/:id"),
  notion: ashby("Notion", "notion"),
  ramp: ashby("Ramp", "ramp"),
  replit: ashby("Replit", "replit"),
  perplexity: ashby("Perplexity", "Perplexity"),
  boschgroup: smartRecruiters("Bosch Group", "BoschGroup"),
  colliers: smartRecruiters("Colliers", "Colliers"),
  canva: smartRecruiters("Canva", "Canva"),
};

export type Opening = {
  board: string;
  id: string;
  company: string;
  title: string;
  location: string;
  url: string;
  publishedAt: string | null;
  deadline: string | null;
  excerpt: string;
};

export type Feed = { version: 1; checkedAt: string; boards: string[]; jobs: Opening[] };

export function matchesPosting(url: string, board: string, id: string): boolean {
  if (!Object.hasOwn(employers, board)) return false;
  const { provider, host, path } = employers[board];
  const base = `https://${host}${path.replace(":id", id)}`;
  if (typeof url !== "string" || typeof id !== "string") return false;
  if (provider === "wtw") {
    return /^[a-f0-9]{32}$/.test(id) && isAustralianWtwLink(url);
  }
  if (provider === "workday") {
    return (
      url.startsWith(base) &&
      /^[A-Za-z0-9-]+\/[A-Za-z0-9-]+_[A-Za-z0-9-]{1,36}$/.test(url.slice(base.length)) &&
      url.endsWith(`_${id}`) &&
      /^[A-Za-z0-9-]{1,36}$/.test(id)
    );
  }
  if (provider === "ashby" || provider === "lever") {
    return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) && url === base;
  }
  if (!/^[1-9]\d{0,15}$/.test(id)) return false;
  if (provider === "amazon")
    return url.startsWith(base) && /^[a-z0-9-]+$/.test(url.slice(base.length));
  if (provider === "smartrecruiters") {
    return (
      typeof url === "string" &&
      url.startsWith(base) &&
      /^-[a-z0-9-]+$/.test(url.slice(base.length))
    );
  }
  return (
    (path.includes(":id") && url === base) ||
    url === `${base}?gh_jid=${id}` ||
    url === `${base}?t=gh_src=&gh_jid=${id}`
  );
}

function isAustralianWtwLink(url: string) {
  return /^https:\/\/careers\.wtwco\.com\/jobs\/(?=[a-z0-9-]*\bintern(?:ships?|s)?\b)(?=[a-z0-9-]*\baustralia\b)[a-z0-9-]{1,200}$/.test(
    url,
  );
}

export function isJobUrl(url: string): boolean {
  if (typeof url !== "string") return false;
  if (isAustralianWtwLink(url)) return true;
  const id =
    /\/en\/jobs\/(\d+)\/[a-z0-9-]+$/.exec(url)?.[1] ??
    /_([a-zA-Z0-9-]{1,36})$/.exec(url)?.[1] ??
    (url.startsWith("https://jobs.smartrecruiters.com/")
      ? /\/(\d+)-[a-z0-9-]+$/.exec(url)?.[1]
      : /[=/]([0-9a-f-]+)\/?$/i.exec(url)?.[1]);
  return !!id && Object.keys(employers).some((board) => matchesPosting(url, board, id));
}

function text(value: unknown, max: number): value is string {
  return typeof value === "string" && !!value.trim() && value.length <= max;
}

function date(value: unknown): value is string {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}

export function parseFeed(input: unknown): Feed {
  const feed = input as Partial<Feed> | null;
  if (
    feed?.version !== 1 ||
    !date(feed.checkedAt) ||
    !Array.isArray(feed.boards) ||
    feed.boards.length > Object.keys(employers).length ||
    !feed.boards.every((key) => typeof key === "string" && Object.hasOwn(employers, key)) ||
    new Set(feed.boards).size !== feed.boards.length ||
    !Array.isArray(feed.jobs) ||
    !feed.jobs.length ||
    feed.jobs.length > 5000
  )
    throw new Error("Invalid feed metadata");

  const seen = new Set<string>();
  for (const job of feed.jobs) {
    if (
      !job ||
      Object.keys(job).length !== 9 ||
      !feed.boards.includes(job.board) ||
      job.company !== employers[job.board].company ||
      !text(job.id, 36) ||
      !matchesPosting(job.url, job.board, job.id) ||
      !text(job.title, 100) ||
      !text(job.location, 240) ||
      !text(job.excerpt, 650) ||
      !(job.publishedAt === null || (date(job.publishedAt) && job.publishedAt <= feed.checkedAt)) ||
      !(job.deadline === null || date(job.deadline)) ||
      seen.has(`${job.board}:${job.id}`)
    )
      throw new Error("Invalid or duplicate internship");
    seen.add(`${job.board}:${job.id}`);
  }
  return { version: 1, checkedAt: feed.checkedAt, boards: feed.boards, jobs: feed.jobs };
}
