import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { siteAddress } from "./site.mjs";
import { JSDOM } from "jsdom";

const read = (path) => readFileSync(path, "utf8");
const dom = new JSDOM(read("dist/index.html"));
const { document } = dom.window;

// Fail the build if code splitting introduces assets the portable page would miss.
function single(selector) {
  const matches = document.querySelectorAll(selector);
  if (matches.length !== 1) throw new Error(`Expected one ${selector}`);
  return matches[0];
}

const site = siteAddress();
single('meta[property="og:url"]').content = site;
single('meta[property="og:image"]').content = new URL("preview.png", site).href;

const sheet = single('link[rel="stylesheet"]');
const style = document.createElement("style");
style.textContent = read(`dist${sheet.getAttribute("href")}`).replace(
  /url\(["']?(\/assets\/[\w.-]+\.woff2)["']?\)/g,
  (_, path) => `url(data:font/woff2;base64,${readFileSync(`dist${path}`, "base64")})`,
);
if (/url\((?!data:)/.test(style.textContent)) throw new Error("Unbundled CSS asset");
sheet.replaceWith(style);

const deps = ["react", "react-dom", "scheduler", "lucide-react", "@fontsource-variable/dm-sans"];
const licenses = deps.map((name) => `${name}\n${read(`node_modules/${name}/LICENSE`)}`).join("\n");
const entry = single("script[src]");
const code = read(`dist${entry.getAttribute("src")}`);
const script = document.createElement("script");
script.type = "module";
script.textContent = `/*\n${licenses.replaceAll("*/", "* /")}\n*/\n${code}`
  .replace(/<\/script/gi, "<\\/script")
  .replace(/\r\n?/g, "\n");
entry.remove();
document.body.append(script);
// The downloadable planner remains a single file. Only the hosted version
// loads the app manifest, home-screen artwork and scoped service worker.
const links = ["manifest", "apple-touch-icon"].map((rel) => single(`link[rel="${rel}"]`));
for (const link of links) link.remove();
if (document.querySelector('[src], [href]:not([href^="data:"])')) {
  throw new Error("Unbundled asset in HTML");
}

const hash = createHash("sha256").update(script.textContent).digest("base64");
const styleHash = createHash("sha256").update(style.textContent).digest("base64");
const policy = document.createElement("meta");
policy.httpEquiv = "Content-Security-Policy";
policy.content =
  `default-src 'none'; object-src 'none'; img-src data:; font-src data:; style-src 'sha256-${styleHash}'; ` +
  `script-src 'sha256-${hash}'; connect-src 'none'; base-uri 'none'; form-action 'none'`;
single("meta[charset]").after(policy);

if (process.argv.includes("--portable")) writeFileSync("docs/index.html", `${dom.serialize()}\n`);

for (const link of links) {
  link.setAttribute("href", `.${link.getAttribute("href")}`);
  document.head.append(link);
}
policy.content =
  policy.content
    .replace("img-src data:", "img-src 'self' data:")
    .replace("connect-src 'none'", "connect-src 'self'") +
  "; manifest-src 'self'; worker-src 'self'";
const canonical = document.createElement("link");
canonical.rel = "canonical";
canonical.href = single('meta[property="og:url"]').content;
document.head.append(canonical);
const html = `${dom.serialize()}\n`;
writeFileSync("dist/index.html", html);

// Changes to any bundled asset produce a new worker, even if its logic stays the same.
// The separately published job feed never participates in this build identifier.
const manifest = read("dist/app.webmanifest");
const worker = read("dist/sw.js");
const build = createHash("sha256").update(html).update(manifest).update(worker);
const assetNames = [
  "index.html",
  "app.webmanifest",
  ...JSON.parse(manifest).icons.map(({ src }) => src.slice(2)),
  "icons/apple-touch-icon.png",
];
const pins = Object.fromEntries(
  assetNames.map((name) => [
    name,
    createHash("sha256")
      .update(readFileSync(`dist/${name}`))
      .digest("hex"),
  ]),
);
for (const { src } of JSON.parse(manifest).icons) build.update(readFileSync(`dist/${src}`));
build.update(readFileSync("dist/icons/apple-touch-icon.png"));
if (!worker.includes("__OVERLAP_BUILD__")) throw new Error("Expected a service worker version");
writeFileSync(
  "dist/sw.js",
  worker
    .replaceAll("__OVERLAP_BUILD__", build.digest("hex").slice(0, 16))
    .replace('"__OVERLAP_ASSETS__"', JSON.stringify(pins)),
);
