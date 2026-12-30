// Shared by the browser's posting allowlist and the public Workday collector.
// The key is the employer's Workday tenant. Keep literal external site casing.
function board(company: string, host: string, site: string) {
  return { company, host, site };
}

export const workdayBoards: Record<string, ReturnType<typeof board>> = {
  nvidia: board("NVIDIA", "nvidia.wd5.myworkdayjobs.com", "NVIDIAExternalCareerSite"),
  adobe: board("Adobe", "adobe.wd5.myworkdayjobs.com", "external_experienced"),
  salesforce: board("Salesforce", "salesforce.wd12.myworkdayjobs.com", "External_Career_Site"),
  intel: board("Intel", "intel.wd1.myworkdayjobs.com", "External"),
  hp: board("HP", "hp.wd5.myworkdayjobs.com", "ExternalCareerSite"),
  micron: board("Micron Technology", "micron.wd1.myworkdayjobs.com", "External"),
  motorolasolutions: board(
    "Motorola Solutions",
    "motorolasolutions.wd5.myworkdayjobs.com",
    "Careers",
  ),
  generalmotors: board("General Motors", "generalmotors.wd5.myworkdayjobs.com", "Careers_GM"),
  cba: board("Commonwealth Bank of Australia", "cba.wd3.myworkdayjobs.com", "CommBank_Careers"),
  resmed: board("ResMed", "resmed.wd3.myworkdayjobs.com", "ResMed_External_Careers"),
  thales: board("Thales", "thales.wd3.myworkdayjobs.com", "Careers"),
  abb: board("ABB", "abb.wd3.myworkdayjobs.com", "External_Career_Page"),
  analogdevices: board("Analog Devices", "analogdevices.wd1.myworkdayjobs.com", "External"),
  baxter: board("Baxter International", "baxter.wd1.myworkdayjobs.com", "baxter"),
  boeing: board("Boeing", "boeing.wd1.myworkdayjobs.com", "EXTERNAL_CAREERS"),
  cat: board("Caterpillar", "cat.wd5.myworkdayjobs.com", "CaterpillarCareers"),
  citi: board("Citigroup", "citi.wd5.myworkdayjobs.com", "2"),
  crowdstrike: board("CrowdStrike", "crowdstrike.wd5.myworkdayjobs.com", "crowdstrikecareers"),
  db: board("Deutsche Bank", "db.wd3.myworkdayjobs.com", "DBWebsite"),
  equifax: board("Equifax", "equifax.wd5.myworkdayjobs.com", "External"),
  gsk: board("GSK", "gsk.wd5.myworkdayjobs.com", "GSKCareers"),
  iqvia: board("IQVIA", "iqvia.wd1.myworkdayjobs.com", "IQVIA"),
  jll: board("Jones Lang LaSalle", "jll.wd1.myworkdayjobs.com", "jllcareers"),
  kla: board("KLA", "kla.wd1.myworkdayjobs.com", "Search"),
  marvell: board("Marvell Technology", "marvell.wd1.myworkdayjobs.com", "MarvellCareers"),
  mastercard: board("Mastercard", "mastercard.wd1.myworkdayjobs.com", "CorporateCareers"),
  medtronic: board("Medtronic", "medtronic.wd1.myworkdayjobs.com", "MedtronicCareers"),
  ms: board("Morgan Stanley", "ms.wd5.myworkdayjobs.com", "External"),
  msd: board("Merck", "msd.wd5.myworkdayjobs.com", "SearchJobs"),
  philips: board("Philips", "philips.wd3.myworkdayjobs.com", "jobs-and-careers"),
  pimco: board("PIMCO", "pimco.wd1.myworkdayjobs.com", "pimco-careers"),
  statestreet: board("State Street", "statestreet.wd1.myworkdayjobs.com", "Global"),
  unilever: board(
    "Unilever",
    "unilever.wd3.myworkdayjobs.com",
    "Unilever_Experienced_Professionals",
  ),
  wf: board("Wells Fargo", "wd1.myworkdaysite.com", "recruiting/wf/WellsFargoJobs"),
  workday: board("Workday", "workday.wd5.myworkdayjobs.com", "Workday"),
};
