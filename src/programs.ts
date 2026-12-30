// This calendar is editorial, separate from the weekly job snapshot. Retire
// entries conservatively. The internal review cutoff is not a closing date.
export type Program = {
  company: string;
  title: string;
  years: number[];
  region: string;
  timing: string;
  stage: "Announced" | "Interest only" | "Application dates";
  url: string;
  retire: string;
};

export const programs: Program[] = [
  {
    company: "Goldman Sachs",
    title: "Summer Analyst Program",
    years: [2028],
    region: "Americas",
    timing: "Applications for select business areas open 1 January 2027.",
    stage: "Announced",
    url: "https://www.goldmansachs.com/careers/students/programs-and-internships/americas/2028-summer-analyst-program",
    retire: "2027-02-01",
  },
  {
    company: "BlackRock",
    title: "Full-Time Analyst Program",
    years: [2028],
    region: "Sydney, Australia",
    timing: "Sydney applications open in January 2027. See the APAC location schedule.",
    stage: "Announced",
    url: "https://careers.blackrock.com/job/tokyo/2028-full-time-analyst-program-apac/45831/90599501008",
    retire: "2027-02-01",
  },
  {
    company: "Insurance Australia Group",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing: "Program details are expected in early 2027. Application dates are unconfirmed.",
    stage: "Announced",
    url: "https://careers.iag.com.au/global/en/graduates",
    retire: "2027-04-01",
  },
  {
    company: "Telstra",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing: "Applications open in early 2027 for a February 2028 start.",
    stage: "Announced",
    url: "https://www.telstra.com.au/careers/students-and-graduates/telstra-graduate-program",
    retire: "2027-04-01",
  },
  {
    company: "Deloitte",
    title: "Summer Vacationer Program",
    years: [2027, 2028],
    region: "Australia",
    timing:
      "Applications open in February 2027 for the 2027–28 summer break. Paid placements run for 4–8 weeks.",
    stage: "Announced",
    url: "https://www.deloitte.com/au/en/careers/students/summer-vacation-program-careers.html",
    retire: "2027-03-01",
  },
  {
    company: "Deloitte",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing: "The main application round opens in February 2027.",
    stage: "Announced",
    url: "https://www.deloitte.com/au/en/careers/students/graduate-program-careers.html",
    retire: "2027-03-01",
  },
  {
    company: "EY",
    title: "Vacationer Program",
    years: [2027, 2028],
    region: "Australia",
    timing: "Register interest in the 2027–28 intake. Applications open in February 2027.",
    stage: "Announced",
    url: "https://www.ey.com/en_au/careers/students-apply-here",
    retire: "2027-03-01",
  },
  {
    company: "EY",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing: "Applications open in February 2027.",
    stage: "Announced",
    url: "https://www.ey.com/en_au/careers/students-apply-here",
    retire: "2027-03-01",
  },
  {
    company: "University of Queensland",
    title: "Winter Research Program",
    years: [2027],
    region: "Queensland, Australia",
    timing: "UQ students can apply 22 March–11 April 2027. Research runs 28 June–23 July 2027.",
    stage: "Application dates",
    url: "https://employability.uq.edu.au/summer-winter-research",
    retire: "2027-04-12",
  },
  {
    company: "BlackRock",
    title: "Summer Internship Program",
    years: [2028],
    region: "Hong Kong and Singapore",
    timing: "The APAC schedule lists June 2027 for the next application round in both cities.",
    stage: "Announced",
    url: "https://careers.blackrock.com/job/hong-kong-sar/2027-summer-internship-program-apac/45831/90599500992",
    retire: "2027-07-01",
  },
  {
    company: "NAB",
    title: "Markets Summer Intern Program",
    years: [2027],
    region: "Australia",
    timing: "Applications run from July to August 2027. The program starts in November.",
    stage: "Announced",
    url: "https://www.nab.com.au/about-us/careers/early-careers/summer-intern-program-markets",
    retire: "2027-09-01",
  },
  {
    company: "NAB",
    title: "StarCamp Technology Intern Program",
    years: [2027],
    region: "Australia",
    timing: "Expressions of interest close 30 April 2027 at 11:59 pm AEST.",
    stage: "Interest only",
    url: "https://www.nab.com.au/about-us/careers/early-careers/technology-talent-program",
    retire: "2027-05-01",
  },
  {
    company: "KPMG",
    title: "Vacationer Program",
    years: [2027, 2028],
    region: "Australia",
    timing: "Register for updates on the 2027–28 paid program. Application dates are unconfirmed.",
    stage: "Interest only",
    url: "https://kpmg.com/au/en/careers/graduates/vacation-program.html",
    retire: "2027-04-01",
  },
  {
    company: "Optiver",
    title: "Quantitative Research Internship",
    years: [2028],
    region: "Shanghai, China",
    timing: "Bachelor’s and master’s students can register interest for summer 2028.",
    stage: "Interest only",
    url: "https://www.optiver.com/join-us/jobs/quantitative-research-and-machine-learning/shanghai/expressions-of-interest-quantitative-research-internship-bachelor-or-master-summer-2028-shanghai/",
    retire: "2027-08-01",
  },
  {
    company: "Google",
    title: "Student Researcher, BS/MS, Winter-Summer 2027",
    years: [2027],
    region: "United States",
    timing: "January–August starts. Rolling applications through 16 July 2027, may close early.",
    stage: "Application dates",
    url: "https://www.google.com/about/careers/applications/jobs/results/131518356678156998-student-researcher-bsms-wintersummer-2027",
    retire: "2027-07-16",
  },
  {
    company: "Google",
    title: "Software Engineering Intern, PhD, Summer 2027",
    years: [2027],
    region: "United States",
    timing: "Rolling applications through 26 February 2027, may close early.",
    stage: "Application dates",
    url: "https://www.google.com/about/careers/applications/jobs/results/91436104816698054-software-engineering-intern-phd-summer-2027",
    retire: "2027-02-26",
  },
  {
    company: "Google",
    title: "Business Data Scientist Intern, PhD, Summer 2027",
    years: [2027],
    region: "United States",
    timing: "Apply before 26 February 2027, rolling review.",
    stage: "Application dates",
    url: "https://www.google.com/about/careers/applications/jobs/results/134577198026629830-business-data-scientist-intern-phd-summer-2027",
    retire: "2027-02-26",
  },
  {
    company: "NASA",
    title: "OSTEM Internships, Summer 2027",
    years: [2027],
    region: "United States",
    timing: "Applications due 1 March 2027. US citizenship required.",
    stage: "Application dates",
    url: "https://www.nasa.gov/learning-resources/internship-programs/",
    retire: "2027-03-02",
  },
  {
    company: "NASA",
    title: "OSTEM Internships, Fall 2027",
    years: [2027],
    region: "United States",
    timing: "Applications due 24 May 2027. US citizenship required.",
    stage: "Application dates",
    url: "https://www.nasa.gov/learning-resources/internship-programs/",
    retire: "2027-05-25",
  },
  {
    company: "NIST",
    title: "Summer Undergraduate Research Fellowship (SURF)",
    years: [2027],
    region: "United States",
    timing: "Applications due 26 January 2027. Main session 2 June – 13 August.",
    stage: "Application dates",
    url: "https://www.nist.gov/surf",
    retire: "2027-01-27",
  },
  {
    company: "US Department of Energy",
    title: "Science Undergraduate Laboratory Internships (SULI)",
    years: [2027],
    region: "United States",
    timing: "Summer 2027 applications due 6 Jan 2027, 5 pm ET. Dates subject to change.",
    stage: "Application dates",
    url: "https://science.osti.gov/wdts/suli/Key-Dates",
    retire: "2027-01-07",
  },
  {
    company: "US Department of Energy",
    title: "Community College Internships (CCI)",
    years: [2027],
    region: "United States",
    timing: "Summer 2027 applications due 6 Jan 2027, 5 pm ET. Dates subject to change.",
    stage: "Application dates",
    url: "https://science.osti.gov/wdts/cci/Key-Dates",
    retire: "2027-01-07",
  },
];

export function announcements(now: number) {
  const date = new Date(now).toISOString().slice(0, 10);
  return programs.filter((p) => p.retire > date);
}

// Titles only. Never treat a copyright year, posting date, degree class,
// or application deadline in the description as an announced intake.
export function intakeYears(title: string, now: number): number[] {
  // During December only show next year and later. A current-year
  // graduate posting is still searchable on the normal job board.
  const date = new Date(now);
  const current = date.getUTCFullYear() + Number(date.getUTCMonth() === 11);
  const cleaned = title
    .replace(
      /\b(?:grad(?:uation|uating)\s*(?:class|year|date|in|by)?|grad\s*(?:class|year|date)|class of|graduat(?:es|ing) (?:in|by)|apply by|closing|deadline|posted)\s*[:–-]?\s*(?:(?:spring|fall|winter|summer|autumn|[a-z]{3,9})\s+)?(?:\d{1,2}[ ,]+)?20\d{2}(?:\s*[-–/]\s*(?:20)?\d\d)?\b/gi,
      "",
    )
    .replace(
      /\b20\d\d\s+(?:graduates? (?:only|eligible)|grads? only|graduation|graduating class|class of)\b/gi,
      "",
    );
  const result = new Set<number>();
  for (const m of cleaned.matchAll(/\b(20\d\d)(?:\s*[-–/]\s*((?:20)?\d\d))?\b/g)) {
    const y = Number(m[1]);
    if (y >= current && y <= current + 5) result.add(y);
    if (
      m[2] &&
      Number(m[2].slice(-2)) === (y % 100) + 1 &&
      y + 1 >= current &&
      y + 1 <= current + 5
    )
      result.add(y + 1);
  }
  return [...result];
}
