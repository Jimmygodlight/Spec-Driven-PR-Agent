import { workdayBoards } from "./workdayBoards.ts";

// The collector and the browser accept the same employer, posting ID and URL together.
function greenhouse(company: string, host: string, path: string) {
  return { provider: "greenhouse" as const, company, host, path };
}

function ashby(company: string, slug: string) {
  return {
    provider: "ashby" as const,
    company,
    host: "jobs.ashbyhq.com",
    path: `/${slug}/:id`,
  };
}

function smartRecruiters(company: string, slug: string, includeUS = false) {
  return {
    provider: "smartrecruiters" as const,
    company,
    slug,
    includeUS,
    host: "jobs.smartrecruiters.com",
    path: `/${slug}/:id`,
  };
}

function lever(company: string, slug: string) {
  return {
    provider: "lever" as const,
    company,
    host: "jobs.lever.co",
    path: `/${slug}/:id`,
  };
}

function workday(company: string, host: string, site: string) {
  return { provider: "workday" as const, company, host, path: `/${site}/job/` };
}

function workable(company: string, slug: string) {
  return {
    provider: "workable" as const,
    company,
    host: "apply.workable.com",
    path: `/${slug}/j/:id/`,
  };
}

type Employer =
  | ReturnType<
      | typeof greenhouse
      | typeof ashby
      | typeof smartRecruiters
      | typeof lever
      | typeof workday
      | typeof workable
    >
  | {
      provider: "jpmorgan" | "amazon" | "wtw" | "tiktok" | "prosple" | "employmenthero";
      company: string;
      host: string;
      path: string;
    };
export const employers: Record<string, Employer> = {
  ...Object.fromEntries(
    Object.entries(workdayBoards).map(([key, { company, host, site }]) => [
      key,
      workday(company, host, site),
    ]),
  ),
  jumptrading: greenhouse("Jump Trading", "www.jumptrading.com", "/hr/job"),
  virtu: greenhouse("Virtu Financial", "job-boards.greenhouse.io", "/virtu/jobs/:id"),
  point72: greenhouse("Point72", "boards.greenhouse.io", "/point72/jobs/:id"),
  flowtraders: greenhouse("Flow Traders", "job-boards.greenhouse.io", "/flowtraders/jobs/:id"),
  upstart: greenhouse("Upstart", "careers.upstart.com", "/jobs"),
  brex: greenhouse("Brex", "www.brex.com", "/careers/:id"),
  lucidmotors: greenhouse("Lucid Motors", "lucidmotors.com", "/careers/search/:id"),
  rocketlab: greenhouse("Rocket Lab", "job-boards.greenhouse.io", "/rocketlab/jobs/:id"),
  astranis: greenhouse("Astranis", "job-boards.greenhouse.io", "/astranis/jobs/:id"),
  andurilindustries: greenhouse(
    "Anduril Industries",
    "boards.greenhouse.io",
    "/andurilindustries/jobs/:id",
  ),
  instacart: greenhouse("Instacart", "instacart.careers", "/job/"),
  airbnb: greenhouse("Airbnb", "careers.airbnb.com", "/positions/:id"),
  riotgames: greenhouse("Riot Games", "www.riotgames.com", "/en/work-with-us/job/:id"),
  applovin: greenhouse("AppLovin", "boards.greenhouse.io", "/applovin/jobs/:id"),
  benchling: ashby("Benchling", "benchling"),
  wayve: ashby("Wayve", "wayve"),
  thoughtworks: ashby("Thoughtworks", "thoughtworks"),
  jpmorgan: {
    provider: "jpmorgan",
    company: "JPMorgan Chase",
    host: "jpmc.fa.oraclecloud.com",
    path: "/hcmUI/CandidateExperience/en/sites/CX_1001/job/:id",
  },
  employmenthero: {
    provider: "employmenthero",
    company: "Employment Hero",
    host: "employmenthero.com",
    path: "/jobs/position/",
  },
  prosple: {
    provider: "prosple",
    company: "Prosple Australia",
    host: "au.prosple.com",
    path: "/graduate-employers/",
  },
  tiktok: {
    provider: "tiktok",
    company: "TikTok",
    host: "lifeattiktok.com",
    path: "/search/:id",
  },
  hpe: workday("Hewlett Packard Enterprise", "hpe.wd5.myworkdayjobs.com", "Jobsathpe"),
  jci: workday("Johnson Controls", "jci.wd5.myworkdayjobs.com", "JCI"),
  telstra: workday("Telstra", "telstra.wd3.myworkdayjobs.com", "Telstra_Careers"),
  accenture: workday("Accenture", "accenture.wd103.myworkdayjobs.com", "AccentureCareers"),
  dxctechnology: workday("DXC Technology", "dxctechnology.wd1.myworkdayjobs.com", "DXCJobs"),
  hitachi: workday("Hitachi", "hitachi.wd1.myworkdayjobs.com", "hitachi"),
  leidos: workday("Leidos", "leidos.wd5.myworkdayjobs.com", "External"),
  datacom1: workable("Datacom", "datacom1"),
  "centorrino-technologies": workable("Centorrino Technologies", "centorrino-technologies"),
  "the-missing-link": workable("The Missing Link", "the-missing-link"),
  maincode: ashby("Maincode", "maincode"),
  macquarietechnologygroup: lever("Macquarie Technology Group", "macquarietechnologygroup"),
  sgs: smartRecruiters("SGS", "SGS", true),
  wtw: {
    provider: "wtw",
    company: "WTW",
    host: "careers.wtwco.com",
    path: "/jobs/",
  },
  amazon: {
    provider: "amazon",
    company: "Amazon",
    host: "www.amazon.jobs",
    path: "/en/jobs/:id/",
  },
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
  vast: greenhouse("Vast", "boards.greenhouse.io", "/vast/jobs/:id"),
  vardaspace: greenhouse(
    "Varda Space Industries",
    "job-boards.greenhouse.io",
    "/vardaspace/jobs/:id",
  ),
  gofundme: greenhouse("GoFundMe", "job-boards.greenhouse.io", "/gofundme/jobs/:id"),
  esri: greenhouse("Esri", "www.esri.com", "/careers/:id"),
  braze: greenhouse("Braze", "job-boards.greenhouse.io", "/braze/jobs/:id"),
  agoda: greenhouse("Agoda", "job-boards.greenhouse.io", "/agoda/jobs/:id"),
  ixllearning: greenhouse("IXL Learning", "www.ixl.com", "/company/jobs"),
  eightsleep: ashby("Eight Sleep", "eightsleep"),
  exa: ashby("Exa", "exa"),
  veeva: lever("Veeva Systems", "veeva"),
  aristanetworks: smartRecruiters("Arista Networks", "AristaNetworks", true),
  westerndigital: smartRecruiters("Western Digital", "WesternDigital", true),
  abbvie: smartRecruiters("AbbVie", "AbbVie", true),
  averydennison: smartRecruiters("Avery Dennison", "AveryDennison", true),
  intuitive: smartRecruiters("Intuitive Surgical", "Intuitive", true),
  continental: smartRecruiters("Continental", "Continental", true),
  redbull: smartRecruiters("Red Bull", "RedBull", true),
  eurofins: smartRecruiters("Eurofins", "Eurofins", true),
  boschgroup: smartRecruiters("Bosch Group", "BoschGroup", true),
  colliers: smartRecruiters("Colliers", "Colliers"),
  canva: smartRecruiters("Canva", "Canva"),
};

// Existing records without a career type are internships.
export type Opening = {
  careerType?: "graduate" | "entry" | "oneYear";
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

export type Feed = {
  version: 1;
  checkedAt: string;
  boards: string[];
  jobs: Opening[];
  // First shown in this check, independent of any date supplied by the employer.
  changes?: { since: string; added: string[] };
};

export function listingKey(job: Opening) {
  return `${job.board}:${job.id}`;
}

export function changesSince(previous: Feed, next: Feed) {
  const seen = new Set(previous.jobs.map(listingKey));
  return {
    since: previous.checkedAt,
    added: next.jobs.map(listingKey).filter((key) => !seen.has(key)),
  };
}

export function matchesPosting(url: string, board: string, id: string): boolean {
  if (!Object.hasOwn(employers, board)) return false;
  if (typeof url !== "string" || url.length > 2048 || typeof id !== "string" || id.length > 36)
    return false;
  const { provider, host, path } = employers[board];
  const base = `https://${host}${path.replace(":id", id)}`;
  if (provider === "jpmorgan") return /^[1-9]\d{8}$/.test(id) && url === base;
  if (provider === "tiktok") return /^[1-9]\d{18}$/.test(id) && url === base;
  if (provider === "workable") return /^[A-F0-9]{10}$/.test(id) && url === base;
  if (provider === "employmenthero") {
    return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) && isHeroUrl(url);
  }
  if (provider === "prosple") return /^[1-9]\d{0,12}$/.test(id) && isProspleUrl(url);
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

export function isProspleUrl(url: string) {
  return /^https:\/\/au\.prosple\.com\/graduate-employers\/[a-z0-9-]{1,110}\/jobs-internships\/[a-z0-9-]{1,175}$/.test(
    url,
  );
}

export function isHeroUrl(url: string) {
  return /^https:\/\/employmenthero\.com\/jobs\/position\/[a-z0-9][a-z0-9-]{2,199}\/$/.test(url);
}

// A saved role can outlive its board. Keep old metadata readable, but only
// offer a link when the same rules as the live feed accept this board and ID.
export function savedPostingUrl(role: { id: string; source?: { url: string } }) {
  if (!role.source) return;
  const match = /^posting:([a-zA-Z0-9_-]{1,70}):([a-zA-Z0-9_-]{1,36})$/.exec(role.id);
  if (match && matchesPosting(role.source.url, match[1], match[2])) return role.source.url;
}

export function isJobUrl(url: string): boolean {
  if (typeof url !== "string" || url.length > 2048) return false;
  if (isAustralianWtwLink(url) || isProspleUrl(url) || isHeroUrl(url)) return true;
  const id =
    /\/en\/jobs\/(\d+)\/[a-z0-9-]+$/.exec(url)?.[1] ??
    /_([a-zA-Z0-9-]{1,36})$/.exec(url)?.[1] ??
    (url.startsWith("https://jobs.smartrecruiters.com/")
      ? /\/(\d+)-[a-z0-9-]+$/.exec(url)?.[1]
      : /[=/]([0-9a-f-]+)\/?$/i.exec(url)?.[1]);
  return !!id && Object.keys(employers).some((board) => matchesPosting(url, board, id));
}

function text(value: unknown, max: number): value is string {
  // Preserve multilingual text and ordinary line breaks. Direction overrides
  // and hidden controls can make the visible wording differ from the source.
  return (
    typeof value === "string" &&
    value.length <= max &&
    !!value.trim() &&
    !/(?![\t\n\r])[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value)
  );
}

function date(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 24 &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}

export function parseFeed(input: unknown): Feed {
  const feed = input as Partial<Feed> | null;
  if (
    feed?.version !== 1 ||
    Object.keys(feed).length !== (Object.hasOwn(feed, "changes") ? 5 : 4) ||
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
      Object.keys(job).length !== (Object.hasOwn(job, "careerType") ? 10 : 9) ||
      (Object.hasOwn(job, "careerType") &&
        !["graduate", "entry", "oneYear"].includes(job.careerType ?? "")) ||
      !feed.boards.includes(job.board) ||
      (job.board === "prosple" || job.board === "employmenthero"
        ? !text(job.company, 100)
        : job.company !== employers[job.board].company) ||
      !text(job.id, 36) ||
      !matchesPosting(job.url, job.board, job.id) ||
      !text(job.title, 100) ||
      !text(job.location, 240) ||
      !text(job.excerpt, 650) ||
      !(job.publishedAt === null || (date(job.publishedAt) && job.publishedAt <= feed.checkedAt)) ||
      !(job.deadline === null || date(job.deadline)) ||
      seen.has(listingKey(job))
    )
      throw new Error("Invalid or duplicate role");
    seen.add(listingKey(job));
  }
  const { changes } = feed;
  if (Object.hasOwn(feed, "changes")) {
    if (
      !changes ||
      Object.keys(changes).length !== 2 ||
      !date(changes.since) ||
      changes.since >= feed.checkedAt ||
      !Array.isArray(changes.added) ||
      changes.added.length > seen.size ||
      !changes.added.every((key) => seen.has(key)) ||
      new Set(changes.added).size !== changes.added.length
    )
      throw new Error("Invalid weekly comparison");
  }
  return {
    version: 1,
    checkedAt: feed.checkedAt,
    boards: feed.boards,
    jobs: feed.jobs,
    ...(changes && { changes }),
  };
}
