import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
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
if (document.querySelector('[src], [href]:not([href^="data:"])')) {
  throw new Error("Unbundled asset in HTML");
}

const hash = createHash("sha256").update(script.textContent).digest("base64");
const policy = document.createElement("meta");
policy.httpEquiv = "Content-Security-Policy";
policy.content = "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; " +
  `script-src 'sha256-${hash}'; connect-src 'none'; base-uri 'none'; form-action 'none'`;
single("meta[charset]").after(policy);

writeFileSync("docs/index.html", `${dom.serialize()}\n`);
