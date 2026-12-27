// Local-only sample. Identifiers and openings are synthetic and links are intercepted.
const specialties = [
  ["Software Developer", "React, JavaScript, TypeScript and Git"],
  ["Data Analyst", "SQL, Python and Tableau"],
  ["IT Support", "Azure, Linux and Power BI"],
  ["Software Engineer", "C++, C# and Java"],
  ["Cloud Engineer", "AWS, Docker and Kubernetes"],
  ["Security Analyst", "Cybersecurity and Python"],
  ["Data Scientist", "Machine learning, Python and SQL"],
  ["Financial Analyst", "Excel and SQL"],
];

function location(i) {
  if (i >= 113) return "Singapore";
  if (i >= 101) return i % 2 ? "Remote, United States" : "Seattle, WA, United States";
  return ["Alexandria, NSW, Australia", "Melbourne, VIC, Australia", "Perth, WA, Australia"][i % 3];
}

export function makeFeed() {
  const now = Date.now();
  const date = (days) => new Date(now + days * 86_400_000).toISOString();
  const jobs = Array.from({ length: 118 }, (_, i) => {
    const id = String(1000000 + i);
    const [role, skills] = specialties[i % specialties.length];
    const figma = i % 3 === 1;
    const type = Math.floor(i / specialties.length) % 4;
    const careerType = [null, "graduate", "entry", "oneYear"][type];
    return {
      id,
      ...(careerType && { careerType }),
      board: figma ? "figma" : "stripe",
      company: figma ? "Figma" : "Stripe",
      title: `${role} ${["Intern", "Graduate", "Trainee", "Associate"][type]} – Team ${i + 1}`,
      excerpt: `Support our team with ${skills}.`,
      location: location(i),
      url: figma
        ? `https://boards.greenhouse.io/figma/jobs/${id}`
        : `https://stripe.com/jobs/search?gh_jid=${id}`,
      publishedAt: i === 117 ? null : date(-(i + 1) / 4),
      deadline: i % 5 === 3 ? null : date(2 + ((i + 12) % 16)),
    };
  });
  return { version: 1, checkedAt: date(0), boards: ["stripe", "figma"], jobs };
}
