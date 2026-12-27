import { expect, it } from "vitest";
import { eligibility, type EligibilityKind } from "../src/eligibility";

const examples: Record<EligibilityKind, string[]> = {
  international: [
    "Listed work rights — Australian Citizen, Australian Permanent Resident, Australia International Student/Graduate Visa.",
    "International students are welcome to apply.",
    "This internship is open to international students.",
    "International students may apply.",
    "International students are encouraged to apply.",
    "Student visa holders are eligible to apply.",
  ],
  sponsorship: [
    "Visa sponsorship is available for this role.",
    "We offer visa sponsorship.",
    "We provide visa sponsorship for qualified candidates.",
    "Visa sponsorship provided.",
    "This position offers visa sponsorship.",
  ],
  noSponsorship: [
    "We do not provide visa sponsorship.",
    "This role does not offer visa sponsorship.",
    "This position is not eligible for visa sponsorship.",
    "No visa sponsorship will be provided.",
    "Visa sponsorship not available.",
    "Candidates requiring visa sponsorship will not be considered.",
    "Candidates must be authorized to work in the United States without requiring visa sponsorship now or in the future.",
    "Applicants must be legally authorised to work in Australia with no current or future need for employer sponsorship.",
    "VISA sponsorship is not available for this position.",
    "No visa sponsorship is offered.",
    "Unfortunately, employer sponsorship for work visas is not available for this position.",
    "Candidates must be legally authorized to work in the U.S. without sponsorship.",
    "We cannot sponsor work visas.",
    "Candidates must be able to work without current or future visa sponsorship.",
  ],
  citizenship: [
    "Listed work rights — Australian Citizen, Australian Permanent Resident.",
    "Listed work rights — Australian Citizen.",
    "Working Rights: Australian Citizens only, due to the secure nature of this role.",
    "This role requires the successful applicant to be an Australian citizen.",
    "You must be an Australian citizen or permanent resident.",
    "Applicants must be U.S. citizens.",
    "U.S. citizenship is required.",
    "Be an Australian Citizen.",
    "Only Australian citizens are eligible.",
    "Permanent residents only.",
  ],
  workRights: [
    "Applicants must have unrestricted working rights.",
    "Full, unlimited Australian Working Rights required to apply.",
    "You need to be an Australian citizen, or hold Australian work rights, to apply for this role.",
    "Only applicants with current Australian work rights will be considered.",
    "Applicants must be legally authorised to work in Australia.",
    "You must hold a valid work visa.",
    "Applicants must be legally allowed to work in Australia.",
    "Candidates must be legally entitled to work in the United States.",
    "Candidates are required to hold full working rights in Australia.",
    "You must have the right to work in Australia.",
  ],
  unknown: [
    "",
    "Visa sponsorship may be available.",
    "We cannot guarantee that visa sponsorship is available.",
    "No visa sponsorship is required.",
    "There is no guarantee of visa sponsorship.",
    "We do not discriminate on the basis of citizenship or visa status.",
    "We seek to improve voter services for Australian citizens.",
    "Australian citizens and international students.",
    "We provide visa sponsorship only for a different role.",
    "We once offered visa sponsorship.",
    "Will you require visa sponsorship now or in the future?",
    "We can discuss whether visa sponsorship is available.",
    "Learn whether international students are eligible to apply.",
    "International students are not eligible to apply.",
    "International students are welcome to apply to our other programs.",
    "International students may apply only if citizens.",
    "Listed work rights — Australian Citizen, other.",
    "Citizenship is not required.",
    "You do not need to be an Australian citizen.",
    "You must be an Australian citizen or hold a valid visa.",
    "The job is not limited to Australian citizens only.",
    "You will help with event sponsorships.",
    "Work with international students and support the Visa platform.",
    "…visa sponsorship is available.",
    "We offer visa sponsorship…",
    "We offer visa sponsorship. No visa sponsorship is available.",
    "International students are welcome to apply. Australian citizens only.",
    "We offer visa sponsorship. However, this internship is excluded.",
    "We offer visa sponsorship. This role does not qualify.",
    "We offer visa sponsorship. Only for permanent staff.",
    "We offer visa sponsorship. This does not apply to internships.",
    "You must be authorized to work in the US with or without sponsorship.",
    "Candidates do not need to work without sponsorship.",
    "You might be asked about whether you must have work rights.",
    "Nobody is saying that you must be an Australian citizen.",
    "No applicant must be an Australian citizen.",
    "We cannot say that visa sponsorship is available.",
    "A successful applicant might need to be a citizen.",
    "We might be able to sponsor work visas.",
    "Candidates must be able to work in all communities regardless of citizenship status.",
    "We offer visa sponsorship. This internship requires US citizenship.",
    "International students may apply. Only permanent residents can apply.",
    "We do not offer event sponsorship.",
    "Please confirm whether you must be a U.S. citizen.",
    "The statement ‘You must be an Australian citizen’ is false.",
    "If offered a job, visa sponsorship may become available.",
    "We do not provide sponsorship for events.",
    "You must be able to work on employer branding without sponsorship budgets.",
    "We provide visa sponsorship to some full-time staff.",
    "If hiring in the U.S. Visa sponsorship is available.",
    "No visa sponsorship required.",
    "Applicants need to be passionate about work rights.",
    "You must be an Australian citizen or have a valid work permit.",
  ],
};

for (const [kind, lines] of Object.entries(examples)) {
  it.each(lines)(`detects ${kind} conservatively from %s`, (line) => {
    expect(eligibility(line)).toEqual({
      kind,
      quote: kind === "unknown" ? "" : line,
    });
  });
}

it("quotes the applicable statement with its original spelling and punctuation", () => {
  const source = "Build APIs. Applicants must be U.S. citizens. Familiarity with Python.";
  expect(eligibility(source)).toEqual({
    kind: "citizenship",
    quote: "Applicants must be U.S. citizens.",
  });
});

it("prioritises explicit restrictions even when general working rights are also mentioned", () => {
  const statement = "Visa sponsorship is not available for this internship.";
  expect(eligibility(`You must have work rights.\n${statement}`)).toEqual({
    kind: "noSponsorship",
    quote: statement,
  });
});
