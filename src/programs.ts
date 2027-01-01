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
    timing:
      "Goldman Sachs is recruiting for select business areas for June–August 2028. Check locations on the student application page.",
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
    company: "Xero",
    title: "Graduate Program",
    years: [2028],
    region: "Sydney and Melbourne, Australia · Auckland, New Zealand",
    timing:
      "Applications open in February or March 2027. The 12-month program includes engineering, security and data science.",
    stage: "Announced",
    url: "https://careers.xero.com/early-careers/",
    retire: "2027-04-01",
  },
  {
    company: "WiseTech Global",
    title: "Earn & Learn Program",
    years: [2027],
    region: "Sydney, Australia",
    timing:
      "School leavers can combine paid software engineering work with a UTS degree. Apply separately to WiseTech and UTS.",
    stage: "Announced",
    url: "https://www.wisetechglobal.com/careers/students-and-graduates/earn-and-learn-program/",
    retire: "2027-02-01",
  },
  {
    company: "Insurance Australia Group",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing:
      "IAG expects to share details in early 2027. Its graduate teams include Technology & Operations.",
    stage: "Announced",
    url: "https://careers.iag.com.au/global/en/graduates",
    retire: "2027-04-01",
  },
  {
    company: "Telstra",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing:
      "Applications open in early 2027 for a February 2028 start. Pathways include software engineering and cybersecurity.",
    stage: "Announced",
    url: "https://www.telstra.com.au/careers/students-and-graduates/telstra-graduate-program",
    retire: "2027-04-01",
  },
  {
    company: "EY",
    title: "2027 Graduate Program",
    years: [2027],
    region: "Australia",
    timing:
      "EY reviews applications as they arrive. Check which positions remain, as roles may close once filled.",
    stage: "Announced",
    url: "https://www.ey.com/en_au/careers/2027-graduate-program-student-opportunities",
    retire: "2027-02-01",
  },
  {
    company: "EY",
    title: "First Nations Graduate Program",
    years: [2027],
    region: "Australia",
    timing:
      "EY reviews applications for the 2027 intake as they arrive. Roles may close once filled.",
    stage: "Announced",
    url: "https://www.ey.com/en_au/careers/2027-first-nations-graduate-program-student-opportunities",
    retire: "2027-02-01",
  },
  {
    company: "Deloitte",
    title: "Summer Vacationer Program",
    years: [2027, 2028],
    region: "Australia",
    timing:
      "Applications open in February 2027 for 4–8 weeks of paid work. Explore technology, cyber and data pathways.",
    stage: "Announced",
    url: "https://www.deloitte.com/au/en/careers/students/summer-vacation-program-careers.html",
    retire: "2027-03-01",
  },
  {
    company: "Deloitte",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing:
      "The main round opens in February 2027. Pathways include technology, cyber and data analytics.",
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
    company: "NAB",
    title: "Graduate Program",
    years: [2028],
    region: "Australia",
    timing:
      "NAB’s timetable lists February–March 2027 for applications and a February 2028 start. Streams include Digital, Data and AI.",
    stage: "Announced",
    url: "https://www.nab.com.au/about-us/careers/early-careers/graduate-careers",
    retire: "2027-04-01",
  },
  {
    company: "Transgrid",
    title: "Graduate Program",
    years: [2028],
    region: "Ultimo, Sydney, Australia",
    timing:
      "Applications open in March 2027 for a February 2028 start. Relevant degrees include information technology and cyber security.",
    stage: "Announced",
    url: "https://www.transgrid.com.au/careers/graduate-program",
    retire: "2027-04-01",
  },
  {
    company: "Australian Taxation Office",
    title: "ATO Graduate Program",
    years: [2028],
    region: "Australia",
    timing:
      "Applications reopen in March 2027. The IT stream includes computer science, cyber security and data science graduates.",
    stage: "Announced",
    url: "https://www.ato.gov.au/careers/graduate-and-entry-level-programs/ato-graduate-program",
    retire: "2027-04-01",
  },
  {
    company: "University of Queensland",
    title: "Winter Research Program",
    years: [2027],
    region: "Queensland, Australia",
    timing: "UQ students can apply 22 March–11 April 2027. Research runs 28 June–23 July.",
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
    region: "Sydney, Australia",
    timing: "Applications run from July to August 2027. The program starts in November.",
    stage: "Announced",
    url: "https://www.nab.com.au/about-us/careers/early-careers/summer-intern-program-markets",
    retire: "2027-09-01",
  },
  {
    company: "NAB",
    title: "StarCamp Technology Intern Program",
    years: [2027],
    region: "Melbourne, Australia",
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
    timing:
      "Register for updates on paid placements, including technology and digital work. Application dates are unconfirmed.",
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
    company: "Optiver",
    title: "Quantitative Research Internship, PhD",
    years: [2028],
    region: "Shanghai, China",
    timing:
      "PhD students can register interest in the summer 2028 quantitative research and machine learning internship.",
    stage: "Interest only",
    url: "https://www.optiver.com/join-us/jobs/quantitative-research-and-machine-learning/shanghai/expressions-of-interest-quantitative-research-internship-phd-summer-2028--shanghai/",
    retire: "2027-08-01",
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
  {
    company: "University of Chicago",
    title: "Data Science Institute Summer Lab",
    years: [2027],
    region: "Chicago, IL, United States",
    timing: "Applications due 11 January 2027 at 11:59 pm CT. Paid research runs 14 June–6 August.",
    stage: "Application dates",
    url: "https://datascience.uchicago.edu/education/summerlab/",
    retire: "2027-01-12",
  },
  {
    company: "MIT",
    title: "Summer Research Program",
    years: [2027],
    region: "Cambridge, MA, United States",
    timing:
      "Applications and both recommendation letters are due 19 January 2027 at 11:59 pm ET. Research runs 7 June–7 August.",
    stage: "Application dates",
    url: "https://oge.mit.edu/msrp/application/",
    retire: "2027-01-20",
  },
  {
    company: "Carnegie Mellon University",
    title: "Robotics Institute Summer Scholars",
    years: [2027],
    region: "Pittsburgh, PA, United States",
    timing:
      "Applications due 20 January 2027 at 3 pm ET. On-campus robotics research runs 1 June–6 August.",
    stage: "Application dates",
    url: "https://riss.ri.cmu.edu/apply/",
    retire: "2027-01-21",
  },
  {
    company: "NIST",
    title: "Summer Undergraduate Research Fellowship (SURF)",
    years: [2027],
    region: "United States",
    timing:
      "Applications due 26 January 2027 at 11:59 pm ET. Recommendation letters due 29 January at the same time.",
    stage: "Application dates",
    url: "https://www.nist.gov/surf",
    retire: "2027-01-27",
  },
  {
    company: "National Institutes of Health",
    title: "Summer Internship Program",
    years: [2027],
    region: "United States",
    timing:
      "Applications due 26 January 2027 at noon ET. Reference letters due 2 February at noon ET. US citizens and permanent residents only.",
    stage: "Application dates",
    url: "https://www.training.nih.gov/research-training/pb/sip/",
    retire: "2027-01-27",
  },
  {
    company: "NYU Tandon",
    title: "Undergraduate Summer Research Program",
    years: [2027],
    region: "New York, United States",
    timing:
      "Applications open in mid-January and close 7 February 2027 at 11:59 pm ET. Participants must enrol in the research course.",
    stage: "Application dates",
    url: "https://engineering.nyu.edu/research/student-research/undergraduate-summer-research-program",
    retire: "2027-02-08",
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
    company: "Microsoft Research",
    title: "Undergraduate Research Internship – Computing",
    years: [2028],
    region: "United States",
    timing:
      "Check back in September for the summer 2028 internship. Microsoft has yet to announce an opening date.",
    stage: "Announced",
    url: "https://www.microsoft.com/en-us/research/academic-program/undergraduate-research-internship-computing/",
    retire: "2027-10-01",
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
    // A full calendar date, in either common ordering, isn't a cohort.
    .replace(/\b(?:\d{1,2}[./-]\d{1,2}[./-]20\d\d|20\d\d[./-]\d{1,2}[./-]\d{1,2})\b/g, "")
    // Normalise dates in eligibility and application notes before removing them.
    .replace(/\b\d{1,2}(?:st|nd|rd|th)?\s+([a-z]{3,9}),?\s+(?=20\d\d\b)/gi, "$1 ")
    .replace(
      /\bgraduat(?:ing|ion)(?: date)?\s*:?\s*(?:(?:between|from)\s+)?(?:[a-z]{3,9}\s+)?20\d\d\s*(?:and|to|[-–/])\s*(?:[a-z]{3,9}\s+)?20\d\d\b/gi,
      "",
    )
    .replace(
      /\b(?:grad(?:uation|uating)\s*(?:class|year|date|in|by)?|grad\s*(?:class|year|date)|class of|graduates (?:in|by)|apply by|applications? (?:close|open|due)|closing(?: date)?|deadline|posted)\s*[:–-]?\s*(?:(?:on|by)\s+)?(?:[a-z]{3,9}\s+)?(?:\d{1,2}[ ,]+)?20\d\d(?:\s*[-–/]\s*(?:20)?\d\d)?\b/gi,
      "",
    )
    .replace(
      /\b20\d\d(?:\s*[-–/]\s*(?:20)?\d\d)?\s+(?:graduates? (?:only|eligible)|grads? only|graduation|graduating class|class of)\b/gi,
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
