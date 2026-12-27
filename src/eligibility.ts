// These categories describe what a posting says, never whether a person qualifies.
// The collector and Discover use the same complete sentences. Don't infer a visa
// offer from a work permit, relocation benefit, legal disclaimer or question.
export type EligibilityKind =
  "international" | "sponsorship" | "noSponsorship" | "citizenship" | "workRights" | "unknown";
export type Eligibility = { kind: EligibilityKind; quote: string };

const rightsList = /^listed work rights — (.+)$/i;
const localStatus = /^(?:australian|new zealand) (?:citizen|permanent resident)$/i;
const studentVisa = /^australia international student\/graduate visa$/i;

// Keep affirmative and negative criteria separate. A broad "sponsor" match
// would also find event sponsorship and questions on application forms.
const noSponsorship = [
  /^no (?:work )?visa sponsorship(?: (?:(?:is|will be) )?(?:offered|available|provided))?$/i,
  /^(?:visa sponsorship|employer sponsorship for work visas) (?:not|is not|isn['’]t|will not be) (?:available|offered|provided)$/i,
  /^we (?:cannot|can['’]t|do not|don['’]t|will not|are unable to) (?:(?:offer|provide) (?:work )?visa sponsorship|sponsor (?:work )?visas?)$/i,
  /^this (?:job|role|internship|position) (?:does not (?:offer|provide)|is not eligible for) visa sponsorship$/i,
  /^(?:candidates|applicants) requiring visa sponsorship will not be considered$/i,
  /\b(?:must|need to) (?:be (?:legally )?(?:authori[zs]ed|able|eligible) to )?work(?: in [a-z .]{2,45})? without (?:requiring )?(?:current or future )?(?:(?:work |employment )?visa |employer )?sponsorship(?: now or in the future)?$/i,
  /\bauthori[zs]ed to work in [a-z .]{2,45} with no current or future need for employer sponsorship$/i,
];

function category(quote: string): EligibilityKind {
  if (quote.length > 300 || /[?…]|\.\.\./.test(quote)) return "unknown";
  const line = quote
    .replace(/^[-•*·]\s*/, "")
    .replace(/[.!]$/, "")
    .trim();
  // Prosple's structured list sometimes includes both citizens and student visas.
  const list = rightsList.exec(line)?.[1]?.split(", ");
  if (list) {
    if (!list.every((item) => localStatus.test(item) || studentVisa.test(item))) return "unknown";
    return list.some((item) => studentVisa.test(item)) ? "international" : "citizenship";
  }

  if (
    /^(?:international students|student visa holders) (?:are (?:welcome|eligible|encouraged) to apply|can apply|may apply|are welcome)$/i.test(
      line,
    ) ||
    /^(?:this (?:role|job|internship|position|program) is )?open to international students$/i.test(
      line,
    )
  )
    return "international";

  if (
    /^(?:we (?:offer|provide) visa sponsorship|this (?:role|internship|position) offers visa sponsorship|visa sponsorship (?:is )?(?:offered|available|provided))(?: for (?:this (?:role|position|internship)|(?:qualified|eligible) candidates))?$/i.test(
      line,
    )
  )
    return "sponsorship";

  if (
    /\b(?:unless|except|typically|generally|usually|if|might|whether|false|untrue|with or without|nobody|no (?:applicants?|candidates?)|not (?:need|have) to|not required|not limited|regardless of|discriminat\w*)\b/i.test(
      line,
    )
  )
    return "unknown";

  if (/\bsponsor/i.test(line)) {
    const statement = line
      .replace(/^(?:unfortunately,? |please note:? )/i, "")
      .replace(/ for this (?:job|role|appointment|position|internship|program)$/i, "");
    if (noSponsorship.some((pattern) => pattern.test(statement))) return "noSponsorship";
  }

  if (/\b(?:not|never|don't|don’t|without|no longer|neither|no need)\b/i.test(line))
    return "unknown";

  if (
    /\b(?:must|need to|required to) (?:already )?be (?:legally )?(?:authori[zs]ed|eligible|entitled|allowed|permitted) to work\b/i.test(
      line,
    ) ||
    /\b(?:must|need to|required to|only applicants with) (?:have |hold )?(?:(?:a|an|the|valid|existing|current|full|unrestricted|unlimited|legal|australian|permanent) ){0,5}(?:work(?:ing)? rights|right to work|work authori[sz]ation|work (?:permit|visa))\b/i.test(
      line,
    ) ||
    /\bwork(?:ing)? rights (?:are )?required\b/i.test(line) ||
    /\b(?:must|need to) be .{0,60}\bor (?:hold|have) (?:australian )?work(?:ing)? rights\b/i.test(
      line,
    )
  )
    return "workRights";

  if (/\b(?:visa|permit|other|alternative|student|reside in)\b/i.test(line)) return "unknown";

  if (
    /^be an? (?:australian |u\.?s\.? )(?:citizen|permanent resident)$/i.test(line) ||
    /^(?:working rights: )?(?:australian |u\.?s\.? )?(?:citizens?|permanent residents?) only(?:, due to .+)?$/i.test(
      line,
    ) ||
    /\bonly (?:australian |u\.?s\.? )?(?:citizens|permanent residents) (?:are eligible|can apply|may apply)\b/i.test(
      line,
    ) ||
    /^this (?:role|position|internship) requires (?:australian |u\.?s\.? )?(?:citizenship|permanent residency)$/i.test(
      line,
    ) ||
    /^(?:australian |u\.?s\.? )?(?:citizenship|permanent residenc[ey]) (?:is )?required$/i.test(
      line,
    ) ||
    /\b(?:must be|require[sd]? (?:the successful applicant |applicants )?to be) (?:an? )?(?:australian |u\.?s\.? |united states |new zealand )?(?:citizens?|permanent residents?)\b/i.test(
      line,
    )
  )
    return "citizenship";
  return "unknown";
}

export function eligibility(text: string): Eligibility {
  const unknown: Eligibility = { kind: "unknown", quote: "" };
  if (
    !/\b(?:sponsor\w*|visa\w*|citizen\w*|international students|resident\w*|work(?:ing)?)\b/i.test(
      text,
    )
  )
    return unknown;
  const evidence = new Map<EligibilityKind, string>();
  const lines = text.split(/[\r\n]+|(?<=[.!?])(?<!\b[A-Z]\.[A-Z]\.)\s+/);
  for (const line of lines) {
    const quote = line.trim();
    const kind = category(quote);
    if (kind !== "unknown" && !evidence.has(kind)) evidence.set(kind, quote);
  }
  // An apparently positive sentence can be qualified elsewhere in the posting.
  if (evidence.has("sponsorship") || evidence.has("international")) {
    if (
      evidence.has("citizenship") ||
      evidence.has("noSponsorship") ||
      /\b(?:however|except|excluded|unless|ineligible|not eligible|not available|does not (?:qualify|apply)|only for|cannot sponsor|without sponsorship)\b/i.test(
        text,
      )
    )
      return unknown;
  }
  for (const kind of [
    "citizenship",
    "noSponsorship",
    "international",
    "sponsorship",
    "workRights",
  ] as const) {
    const quote = evidence.get(kind);
    if (quote) return { kind, quote };
  }
  return unknown;
}
