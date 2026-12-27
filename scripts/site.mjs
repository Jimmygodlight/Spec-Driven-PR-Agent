// Build-time only. Never trust a visitor's query string, hash or pasted URL.
const pages = "https://jimmygodlight.github.io/Spec-Driven-PR-Agent/";

export function siteAddress(value = process.env.OVERLAP_SITE_URL) {
  if (value === undefined || value === pages) return pages;
  if (
    typeof value !== "string" ||
    value.length > 262 ||
    !/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})\/?$/i.test(
      value,
    )
  ) {
    throw new Error("OVERLAP_SITE_URL must be a public HTTPS domain with no path or credentials.");
  }
  const url = new URL(value);
  if (url.hostname.length > 253 || url.href !== value.toLowerCase().replace(/\/?$/, "/"))
    throw new Error("Invalid canonical domain.");
  return url.href;
}
