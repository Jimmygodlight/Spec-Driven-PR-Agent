import { au500 } from "./australia500";
import { employers, type Opening } from "./boards";
import { us500, global500, us500Rank } from "./fortune";

// An index ranks companies, not the individual countries in which they hire.
export const rankings = [au500, us500, global500];

// Explicit company associations only. Partial name matches (e.g. HP and HPE)
// must never transfer a job or a successful board check to another employer.
const aliases: Record<string, string[]> = {
  Alphabet: ["Google"],
  "Meta Platforms": ["Facebook", "Meta"],
  "International Business Machines": ["IBM"],
  "Cisco Systems": ["Cisco"],
  "Leidos Holdings": ["Leidos"],
  "PayPal Holdings": ["PayPal"],
  "JPMorgan Chase": ["J.P. Morgan", "JPMorganChase"],
  "Goldman Sachs Group": ["Goldman Sachs"],
  "Hewlett Packard Enterprise": ["HPE"],
  "Commonwealth Bank of Australia": ["CommBank", "CBA"],
  "National Australia Bank": ["NAB"],
  "Westpac Banking": ["Westpac", "Westpac Banking Corporation"],
  "Westpac Banking Corporation": ["Westpac", "Westpac Banking"],
  "ANZ Group Holdings": ["ANZ"],
  "BHP Group": ["BHP"],
  "RIO Tinto": ["Rio Tinto Group"],
  "Macquarie Group": ["Macquarie"],
  "Qantas Airways": ["Qantas Group", "Qantas"],
  "Telstra Group": ["Telstra"],
  "Woolworths Group": ["Woolworths"],
  Citigroup: ["Citi"],
  "Jones Lang LaSalle": ["JLL"],
  "Walt Disney": ["Disney"],
  "Exxon Mobil Holdings": ["ExxonMobil"],
  "Dell Technologies": ["Dell"],
  Apple: ["Apple Australia"],
  "General Motors": ["General Motors Australia"],
  "BMW Group": ["BMW Group Australia"],
  "Uber Technologies": ["Uber"],
  "Robert Bosch": ["Bosch Group"],
};

function key(name: string) {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^\p{L}\p{N}]/gu, "");
}
function baseName(name: string) {
  return name.replace(/ (?:Ltd|Limited)\.?$/i, "");
}
const boards = new Map(
  Object.entries(employers)
    .filter(([, v]) => !["employmenthero", "prosple"].includes(v.provider))
    .map(([board, v]) => [key(v.company), board]),
);

// Official early career pages verified separately from feed links. These
// are destinations only. No client request is made until the visitor clicks.
const careerPages = new Map([
  ["3M", "https://careers.3m.com/en/early-careers"],
  ["AGL Energy Ltd", "https://www.agl.com.au/about-agl/careers"],
  ["AMP Ltd", "https://www.amp.com.au/about-amp/careers"],
  ["ANZ", "https://www.anz.com.au/careers/career-programs/summer-internship/"],
  ["APA Group", "https://www.apa.com.au/careers"],
  ["ASML Holding", "https://www.asml.com/en/careers/students-new-graduates"],
  ["ASX Ltd", "https://www.asx.com.au/about/careers/asx-graduate-program"],
  ["AT&T", "https://www.att.jobs/early-careers"],
  ["Accenture", "https://www.accenture.com/us-en/careers/life-at-accenture/internships-students"],
  ["Adobe", "https://www.adobe.com/careers.html"],
  ["Advanced Micro Devices", "https://www.amd.com/en/corporate/university-program.html"],
  ["Airbnb", "https://careers.airbnb.com/internship-programs/"],
  ["Airbus", "https://www.airbus.com/en/careers/students-and-graduates"],
  ["Allianz", "https://careers.allianz.com/global/en/students"],
  ["Allstate", "https://www.allstatecorporation.com/careers/entry-level-and-internships.aspx"],
  ["Alphabet", "https://www.google.com/about/careers/applications/students/"],
  ["Amazon", "https://atoz.amazon/en-us/jobs/career-programs/university/internships"],
  ["Amcor Plc", "https://www.amcor.com/careers/graduate-programs"],
  ["American Airlines Group", "https://destinationaa.com/campus/"],
  [
    "American Express",
    "https://www.americanexpress.com/en-us/careers/student-programs/global-students-page.html",
  ],
  ["Apollo Global Management", "https://www.apollo.com/careers/students"],
  ["Appen Ltd", "https://www.appen.com/careers"],
  ["Apple", "https://www.apple.com/careers/us/work-at-apple/students.html"],
  ["Aristocrat Leisure Ltd", "https://careers.aristocrat.com/en/"],
  ["Audinate Group Ltd", "https://www.audinate.com/careers/"],
  ["Aurizon Holdings Ltd", "https://www.aurizon.com.au/careers/working-at-aurizon/graduates"],
  ["BHP", "https://www.bhp.com/careers"],
  ["BNP Paribas", "https://group.bnpparibas/en/careers/explore-our-career-space"],
  ["BP", "https://careers.bp.com/early-careers"],
  ["Bank of America", "https://careers.bankofamerica.com/en-us/students"],
  [
    "Bank of New York (BNY)",
    "https://www.bny.com/corporate/global/en/about-us/careers/students.html",
  ],
  ["Bank of Queensland Ltd", "https://www.boq.com.au/about-us/careers/internship-program"],
  ["Barclays", "https://search.jobs.barclays/internships"],
  ["Betmakers Technology Group Ltd", "https://betmakers.com/careers"],
  ["BlackRock", "https://careers.blackrock.com/students-and-graduates"],
  ["Blackstone", "https://www.blackstone.com/careers/students/"],
  ["Block, Inc", "https://block.xyz/careers/jobs"],
  ["Bluescope Steel Ltd", "https://www.bluescope.com/careers"],
  ["Boeing", "https://jobs.boeing.com/internships"],
  ["Booking Holdings", "https://www.bookingholdings.com/careers/careers/"],
  ["Brainchip Holdings Ltd", "https://careers.brainchip.com/ax.do?refresh=true&portalGK=36155"],
  ["Brambles Ltd", "https://www.chep.com/careers/graduate-program"],
  ["Breville Group Ltd", "https://brevillegroup.com/careers/"],
  ["Broadcom", "https://www.broadcom.com/company/careers"],
  ["CSL Ltd", "https://www.csl.com/careers/early-careers-at-csl/internships"],
  ["Capital One Financial", "https://www.capitalonecareers.com/internship-programs"],
  ["Cardinal Health", "https://jobs.cardinalhealth.com/"],
  ["Charles Schwab", "https://www.schwabjobs.com/internship-academy"],
  ["Chevron", "https://careers.chevron.com/internship"],
  ["Cigna Group", "https://jobs.thecignagroup.com/us/en/summer-internship-program"],
  ["Cisco Systems", "https://careers.cisco.com/global/en"],
  ["Citigroup", "https://jobs.citi.com/students-and-graduates"],
  ["Cleanaway Waste Management Ltd", "https://www.cleanaway.com.au/careers"],
  ["Cochlear Ltd", "https://www.cochlear.com/au/en/corporate/careers"],
  ["Coles Group Ltd", "https://colescareers.com.au/au/en/home"],
  ["Colgate-Palmolive", "https://jobs.colgate.com/"],
  ["Comcast", "https://jobs.comcast.com/early-careers"],
  [
    "Commonwealth Bank of Australia",
    "https://www.commbank.com.au/about-us/careers/graduate-intern-programs.html",
  ],
  [
    "Computershare Ltd",
    "https://www.computershare.com/corporate/careers/build-your-career/early-careers",
  ],
  ["Costco Wholesale", "https://www.costco.com/f/-/careers"],
  ["DUG Technology Ltd", "https://dug.com/careers-at-dug/"],
  ["Data#3 Ltd", "https://www.data3.com/careers/"],
  ["Dell Technologies", "https://jobs.dell.com/"],
  ["Delta Air Lines", "https://www.delta.com/us/en/careers/students-and-early-careers"],
  ["Deutsche Bank", "https://careers.db.com/students-graduates/"],
  ["Dexus", "https://www.dexus.com/careers/graduate-program.html"],
  ["Dicker Data Ltd", "https://www.dickerdata.com.au/careers"],
  ["DoorDash", "https://careersatdoordash.com/university-careers/"],
  ["Endeavour Group Ltd", "https://www.endeavourgroup.com.au/careers"],
  ["Evolution Mining Ltd", "https://evolutionmining.com/careers/early-careers-program/"],
  ["Expedia Group", "https://careers.expediagroup.com/emerging-talent-and-careers/"],
  ["Exxon Mobil Holdings", "https://jobs.exxonmobil.com/"],
  ["FedEx", "https://careers.fedex.com/"],
  ["Fisher & Paykel Healthcare Corporation Ltd", "https://careers.fphcare.com/"],
  ["Flight Centre Travel Group Ltd", "https://www.fctgcareers.com/"],
  ["Ford Motor", "https://www.careers.ford.com/en/students-graduates"],
  ["Fortescue Ltd", "https://careers.fortescue.com/en/early-careers"],
  ["GE Vernova", "https://careers.gevernova.com/early-careers"],
  ["General Motors", "https://search-careers.gm.com/en/early-careers/"],
  ["Gentrack Group Ltd", "https://gentrack.com/careers/"],
  ["Goldman Sachs Group", "https://www.goldmansachs.com/careers/students"],
  ["Goodman Group", "https://au.goodman.com/about-goodman/careers"],
  ["HP", "https://jobs.hp.com/"],
  ["HSBC Holdings", "https://www.hsbc.com/careers/students-and-graduates"],
  ["Harvey Norman Holdings Ltd", "https://www.harveynormancareers.com.au/jobs/search"],
  ["Hewlett Packard Enterprise", "https://careers.hpe.com/us/en/students"],
  ["Hitachi", "https://careers.hitachi.com/"],
  ["Home Depot", "https://careers.homedepot.com/student-internships/"],
  ["Huawei Investment & Holding", "https://career.huawei.com/reccampportal/portal5/index.html"],
  ["IBM", "https://www.ibm.com/careers/internships"],
  ["Insurance Australia Group Ltd", "https://careers.iag.com.au/global/en/graduates"],
  ["Intel", "https://www.intel.com/content/www/us/en/jobs/life-at-intel.html"],
  ["Intercontinental Exchange", "https://www.ice.com/careers"],
  ["Intuit", "https://www.intuit.com/careers/programs/internships/"],
  ["JB Hi-Fi Ltd", "https://www.jbhifi.com.au/pages/jobs"],
  ["JPMorgan Chase", "https://www.jpmorganchase.com/careers/explore-opportunities/programs"],
  ["Jefferies Financial Group", "https://www.jefferies.com/careers/students-and-graduates/"],
  ["Johnson & Johnson", "https://www.careers.jnj.com/en/early-career-programs/"],
  ["KKR", "https://www.kkr.com/careers/student-careers"],
  ["LG Electronics", "https://globalcareers.lge.com/"],
  ["LIFE360 Inc", "https://www.life360.com/en-au/careers"],
  ["Latitude Group Holdings Ltd", "https://www.latitudefinancial.com.au/careers/"],
  ["Lendlease Group", "https://www.lendlease.com/careers/graduate-program/"],
  ["Lenovo Group", "https://jobs.lenovo.com/en_US/careers/Internship"],
  ["Lloyds Banking Group", "https://www.lloydsbankinggrouptalent.com/"],
  ["Lynas Rare EARTHS Ltd", "https://lynasrareearths.com/careers/"],
  ["Macquarie", "https://www.macquarie.com/au/en/careers/graduates-and-interns.html"],
  ["Macquarie Technology Group Ltd", "https://www.macquarietechnologygroup.com/careers/"],
  ["Marvell Technology", "https://www.marvell.com/company/careers/university-recruiting.html"],
  ["Mastercard", "https://careers.mastercard.com/us/en/early-careers/internships"],
  ["McKesson", "https://careers.mckesson.com/en/early-talent"],
  ["Medibank Private Ltd", "https://careers.medibank.com.au/"],
  ["Megaport Ltd", "https://www.megaport.com/careers/"],
  ["Meta Platforms", "https://www.metacareers.com/teams/programs/students/"],
  ["Micron Technology", "https://www.micron.com/about/careers/university-recruiting"],
  ["Microsoft", "https://careers.microsoft.com/v2/global/en/students"],
  ["Mineral Resources Ltd", "https://www.mineralresources.com.au/careers/early-career-pathways/"],
  ["Mirvac Group", "https://www.mirvac.com/careers/internship"],
  ["Morgan Stanley", "https://www.morganstanley.com/people-opportunities/students-graduates"],
  ["NAB", "https://www.nab.com.au/about-us/careers/early-careers/graduate-careers"],
  ["NEXTDC Ltd", "https://www.nextdc.com/careers"],
  ["NatWest Group", "https://jobs.natwestgroup.com/pages/early-talent"],
  ["Nestlé", "https://www.nestle.com/jobs/students-graduates"],
  ["Netflix", "https://jobs.netflix.com/"],
  ["Netwealth Group Ltd", "https://www.netwealth.com.au/web/about-netwealth/careers/"],
  ["Nib Holdings Ltd", "https://www.nib.com.au/careers"],
  ["Northern Star Resources Ltd", "https://www.nsrltd.com/join-our-team/early-career-pathways/"],
  ["Nvidia", "https://www.nvidia.com/en-us/about-nvidia/careers/university-recruiting/"],
  ["Oracle", "https://www.oracle.com/careers/students-grads/"],
  ["Orica Ltd", "https://www.orica.com/en/careers"],
  ["Origin Energy Ltd", "https://www.originenergy.com.au/about/careers/graduate-program/"],
  ["PLS Group Ltd", "https://www.pls.com/careers"],
  ["Palo Alto Networks", "https://jobs.paloaltonetworks.com/early-in-career"],
  [
    "PayPal Holdings",
    "https://careers.pypl.com/university-hiring/university-overview/default.aspx",
  ],
  ["Pexa Group Ltd", "https://www.pexa-group.com/careers/"],
  ["Pro Medicus Ltd", "https://visageimaging.com/about/careers/"],
  ["Procter & Gamble", "https://www.pgcareers.com/global/en"],
  ["QBE Insurance Group Ltd", "https://careers.qbe.com/gb/en"],
  ["Qualcomm", "https://www.qualcomm.com/company/careers"],
  ["REA Group Ltd", "https://www.rea-group.com/careers/graduate-programs/"],
  ["RIO Tinto", "https://www.riotinto.com/en/careers/graduates-interns"],
  ["Ramelius Resources Ltd", "https://www.rameliusresources.com.au/careers/early-career-pathways/"],
  ["Ramsay Health Care Ltd", "https://www.ramsayhealth.com/en/people-and-careers/"],
  ["Reece Ltd", "https://careers.reece.com/"],
  ["Resmed Inc", "https://careers.resmed.com/careers/early-careers/"],
  ["S&P Global", "https://www.spglobal.com/en/explore-s-p-global/careers"],
  ["SAP", "https://jobs.sap.com/en/students-and-graduates/"],
  ["SGH Ltd", "https://sghl.com.au/careers/"],
  ["Salesforce", "https://www.salesforce.com/company/careers/university/internships/"],
  ["Samsung Electronics", "https://www.samsung.com/us/careers/internships/"],
  ["Santos Ltd", "https://recruitment.santos.com/careers/GraduateCareers"],
  ["Saudi Aramco", "https://www.aramco.com/en/careers"],
  ["Scentre Group", "https://www.scentregroup.com/careers"],
  ["Seek Ltd", "https://au.seek.com/careers/graduate-programs"],
  ["ServiceNow", "https://careers.servicenow.com/early-careers/"],
  [
    "Shell",
    "https://www.shell.com/careers/about-careers-at-shell/early-careers/shell-graduate-programme.html",
  ],
  ["Siemens", "https://www.siemens.com/en-us/company/jobs/"],
  ["Sigma Healthcare Ltd", "https://sigmahealthcare.com.au/working-at-sigma/"],
  ["Société Générale", "https://careers.societegenerale.com/en/students-graduates"],
  ["Sony", "https://www.sonyjobs.com/internships.html"],
  ["Stockland", "https://www.stockland.com.au/careers/graduate-careers"],
  ["Super Retail Group Ltd", "https://superretailgroup.com.au/careers/"],
  ["TPG Telecom Ltd", "https://www.tpgtelecom.com.au/careers/future-you-programs"],
  ["Taiwan Semiconductor Manufacturing", "https://www.tsmc.com/static/english/careers/index.htm"],
  ["Target", "https://corporate.target.com/careers/career-areas/intern-entry-level"],
  [
    "Technology One Ltd",
    "https://www.technology1.com/company/life-at-techone/graduates-and-interns",
  ],
  ["Telstra", "https://www.telstra.com.au/careers/students-and-graduates"],
  ["Tencent Holdings", "https://careers.tencent.com/en-us/"],
  ["Tesla", "https://www.tesla.com/careers/internships"],
  ["Texas Instruments", "https://careers.ti.com/students/"],
  ["Toyota Motor", "https://www.toyota-europe.com/careers"],
  ["Transurban Group", "https://careers.transurban.com/graduates-and-students"],
  ["UBS Group", "https://www.ubs.com/global/en/careers/early-careers.html"],
  ["UPS", "https://www.jobs-ups.com/us/en/students"],
  ["UnitedHealth Group", "https://careers.unitedhealthgroup.com/early-careers-jobs"],
  ["Ventia Services Group Ltd", "https://jobs.ventia.com/global/en"],
  ["Verizon Communications", "https://mycareer.verizon.com/"],
  ["Visa", "https://corporate.visa.com/en/careers/early-careers.html"],
  [
    "Volkswagen",
    "https://www.volkswagen-karriere.de/en/entry-opportunities/students/classic-internship.html",
  ],
  ["Walmart", "https://careers.walmart.com/us/en/home/careers-areas/students"],
  ["Wells Fargo", "https://www.wellsfargojobs.com/en/early-careers/"],
  ["Wesfarmers Ltd", "https://www.wesfarmers.com.au/util/careers/current-opportunities"],
  ["Westpac", "https://www.westpac.com.au/about-westpac/careers/graduate-program/"],
  ["Wisetech Global Ltd", "https://www.wisetechglobal.com/careers/students-and-graduates/"],
  ["Woodside Energy Group Ltd", "https://www.woodside.com/careers/graduates-and-students"],
  ["Woolworths Group Ltd", "https://careers.woolworthsgroup.com.au/en_GB/apply"],
  ["Workday", "https://www.workday.com/en-us/company/careers/early-career.html"],
  ["Worley Ltd", "https://www.worley.com/en/careers"],
  ["Xero Ltd", "https://careers.xero.com/early-careers/"],
  ["ZIP Co Ltd", "https://zip.co/careers"],
]);

export function companies(list: typeof us500, jobs: Opening[], checked: string[]) {
  const index = new Map<string, Opening[]>();
  for (const job of jobs) {
    const id = key(baseName(job.company));
    const group = index.get(id) ?? [];
    group.push(job);
    index.set(id, group);
  }
  return list.names.map((name, i) => {
    const base = baseName(name);
    const labels = [name, base, ...(Object.hasOwn(aliases, base) ? aliases[base] : [])];
    const keys = [...new Set(labels.map(key))];
    const posts = keys.flatMap((id) => index.get(id) ?? []);
    const board = keys.map((id) => boards.get(id)).find(Boolean);
    const career = labels.map((label) => careerPages.get(label)).find(Boolean);
    const status = board
      ? checked.includes(board)
        ? "Board checked"
        : "Board unavailable"
      : "Directory only";
    return {
      name,
      rank: list === us500 ? us500Rank(i + 1) : i + 1,
      keys,
      posts,
      status,
      career,
    };
  });
}

export function findCompany(row: ReturnType<typeof companies>[number], term: string) {
  const query = term.trim();
  if (!query) return true;
  if (/^#\d+$/.test(query)) return row.rank === Number(query.slice(1));
  const value = key(query);
  return Boolean(value) && row.keys.some((k) => k.includes(value));
}

// Never include user-entered keywords, location, saved roles or profile data.
export function externalSearch(name: string, australian: boolean) {
  const query = `"${name}" ${australian ? "Australia " : ""}careers internships graduate programs`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
