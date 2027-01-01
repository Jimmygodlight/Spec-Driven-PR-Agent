// Workday assigns per-tenant facet IDs. Select only known categories and
// country keys, then recheck each listing on the employer's detail endpoint.
const countries = new Set(["Australia", "United States", "United States of America"]);
const countryKeys = [
  "locationCountry",
  "Location_Country",
  "Country",
  "Country_and_Jurisdiction",
  "locationHierarchy1",
];
const globalSites = new Set(["mastercard", "salesforce", "msd"]);
// These boards have no country facet. Keep the same two-country restriction
// on the actual posting even when we have to search a broader index.
const unfilteredSites = new Set(["blackrock", "capitalone", "freddiemac", "united"]);
const placement = /\b(?:interns?|internships?|co[ -]?op)\b/i;

function ids(values) {
  const result = [...new Set(values.map((v) => v.id))];
  if (
    result.length > 100 ||
    result.some((v) => typeof v !== "string" || !/^[a-f0-9]{32}$/i.test(v))
  )
    throw new Error("Invalid Workday facet IDs");
  return result;
}

export function internshipFilters(board, initial) {
  if (!Number.isInteger(initial?.total) || initial.total < 1 || !Array.isArray(initial.facets))
    throw new Error("Missing Workday search metadata");
  const parts = initial.facets.flatMap((facet) =>
    facet.facetParameter === "locationMainGroup" ? facet.values : [facet],
  );
  const read = (key) => parts.find((f) => f.facetParameter === key)?.values;
  const filters = {};
  if (!globalSites.has(board) && !unfilteredSites.has(board)) {
    const key = countryKeys.find((name) => read(name)?.some((v) => countries.has(v.descriptor)));
    if (key) {
      filters[key] = ids(read(key).filter((v) => countries.has(v.descriptor)));
    } else if (board === "intel" || board === "micron") {
      // These two tenants expose offices instead of countries. This is a
      // query hint only. The primary country must still match on the detail.
      const offices = read("locations");
      if (!Array.isArray(offices)) throw new Error("Missing Workday offices");
      const office =
        /\b(?:US|USA|United States|Australia|California|Arizona|Colorado|Washington DC)\b|, (?:NY|TX|ID|CA|CO|VA|MN|MI|WA)\b/i;
      filters.locations = ids(offices.filter((v) => office.test(v.descriptor)));
      if (!filters.locations.length) return null;
    } else {
      if (!countryKeys.some((name) => read(name)?.length))
        throw new Error("Missing Workday countries");
      return null;
    }
  }
  for (const key of ["workerSubType", "jobFamilies", "jobFamilyGroup"]) {
    const selected = read(key)?.filter((v) => placement.test(v.descriptor));
    if (!selected?.length) continue;
    filters[key] = ids(selected);
    return { filters, search: "" };
  }
  // Several boards do not classify interns separately. Only an explicit
  // placement title on both the search result and the detail is accepted.
  return { filters, search: "internship" };
}

export function internshipTitle(title, now) {
  if (
    typeof title !== "string" ||
    !placement.test(title) ||
    /\b(?:expressions? of interest|register your interest|EOI|pre[ -]?registration|talent (?:pool|community)|networking event|referrals?|recruiter|supervisor|coordinator|director|high school|internal only)\b|\bintern(?:ship)? (?:program )?manager\b/i.test(
      title,
    )
  )
    return false;
  const years = title.match(/\b20\d{2}\b/g);
  if (!years) return true;
  const last = Math.max(...years.map(Number));
  const current = now.getUTCFullYear();
  // An employer may leave an old intake marked 'posted' after it has ended.
  // A year here is never converted into a publication or closing date.
  return last > current || (last === current && now.getUTCMonth() < 11);
}

export function internshipLocation(board, info) {
  const country = info.country?.descriptor;
  if (
    typeof country !== "string" ||
    !country.trim() ||
    (!globalSites.has(board) && !countries.has(country))
  )
    return null;
  if (typeof info.location !== "string" || !info.location.trim())
    throw new Error("Missing Workday location");
  const location = info.location.trim();
  if (/^United States/.test(country))
    return /\b(?:United States|USA|US)\b/i.test(location) ? location : `${location}, United States`;
  return location.toLowerCase().includes(country.toLowerCase())
    ? location
    : `${location}, ${country}`;
}
