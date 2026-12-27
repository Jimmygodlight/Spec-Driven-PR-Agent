import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { decodeSnapshot } from "./publish-feed.mjs";
import { siteAddress } from "./site.mjs";
import { dirname } from "node:path";

// Fixed diagnostics only. Never print a matched line, command output or parse error.
class ReleaseError extends Error {}
function requireCheck(ok, reason) {
  if (!ok) throw new ReleaseError(reason);
}

const credentials = [
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/,
  /\b(?:gh[pousr]_\w{20,}|github_pat_\w{40,}|npm_\w{30,}|xox[baprs]-[\w-]{20,})/,
  /\b(?:(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{35}|sk-[\w-]{24,}|[rs]k_live_\w{16,})/,
  /\b(?:access[_-]?token|api[_-]?key|client[_-]?secret|password)["']?\s*[:=]\s*["']?[\w+/-]{20,}/i,
  /\bBearer\s+[\w+./-]{20,}/i,
  /:\/\/[^/\s:@]{1,128}:[^/\s@]{12,}@/,
];
export function hasSecret(text) {
  return credentials.some((pattern) => pattern.test(text));
}

function scan(bytes, origin) {
  requireCheck(
    !hasSecret(bytes.toString("latin1")),
    `Possible secret in ${origin}. Review privately.`,
  );
}

// Verify the output of standalone.mjs. This is a constrained build format,
// not a general HTML parser. Unknown scripts, links or policies fail closed.
const canonical = siteAddress();
export function verifyPage(html, hosted) {
  const module = /<script type="module">([\s\S]*?)<\/script>/.exec(html);
  const style = /<style>([\s\S]*?)<\/style>/.exec(html);
  const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/i.exec(html);
  requireCheck(
    module && style && policy && policy.index < style.index && policy.index < module.index,
    "Missing inline module, style or early CSP.",
  );
  const digest = createHash("sha256").update(module[1]).digest("base64");
  const css = createHash("sha256").update(style[1]).digest("base64");
  const expected = new Set([
    "default-src 'none'",
    "object-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
    "font-src data:",
    `style-src 'sha256-${css}'`,
    `script-src 'sha256-${digest}'`,
    ...(hosted
      ? ["img-src 'self' data:", "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'"]
      : ["img-src data:", "connect-src 'none'"]),
  ]);
  for (const directive of policy[1]
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)) {
    requireCheck(
      expected.delete(directive),
      "Unexpected CSP directive, script hash or style hash.",
    );
  }
  requireCheck(!expected.size, "Incomplete content security policy.");
  const page = html.replace(module[0], "").replace(policy[0], "").replace(style[0], "");
  const referrer = /<meta name="referrer" content="no-referrer">/.exec(page);
  const firstResource = html.search(/<(?:link|style|script)\b/i);
  requireCheck(
    referrer &&
      (page.match(/<meta\b[^>]*\bname=["']?referrer\b/gi) || []).length === 1 &&
      policy.index < firstResource &&
      html.indexOf(referrer[0]) < firstResource,
    "Require a single early no-referrer policy and an early CSP.",
  );
  const links = new Map([["canonical", canonical]]);
  if (hosted) {
    links.set("manifest", "./app.webmanifest");
    links.set("apple-touch-icon", "./icons/apple-touch-icon.png");
  }
  const markup = page.replace(/<link\b[^>]*>/gi, (tag) => {
    const rel = /\brel="([^"]+)"/.exec(tag)?.[1];
    const href = /\bhref="([^"]+)"/.exec(tag)?.[1];
    if (rel === "icon" && href?.startsWith("data:image/svg+xml,")) return "";
    requireCheck(href && links.get(rel) === href, "Unexpected resource link.");
    links.delete(rel);
    return "";
  });
  requireCheck(!hosted || !links.size, "Missing hosted manifest, icon or canonical link.");
  requireCheck(
    !/<(?:style|script|iframe|object|embed|base)\b|(?:src|srcset|href|http-equiv)\s*=/i.test(
      markup,
    ) &&
      !/@import\b|url\((?!data:font\/woff2;base64,)/i.test(style[1]) &&
      !/\b(?:(?:fetch|import)\s*\(|import|from)\s*["'`](?:https?:)?\/\//i.test(module[1]),
    "Unexpected active resource in self-contained page.",
  );
  return digest + css;
}

export function verifyBuild(read) {
  const html = read("dist/index.html");
  const hosted = verifyPage(html.toString(), true);
  requireCheck(
    verifyPage(read("docs/index.html").toString(), false) === hosted,
    "Portable and hosted bundles differ.",
  );
  const manifest = read("dist/app.webmanifest");
  const app = JSON.parse(manifest);
  requireCheck(
    manifest.equals(read("public/app.webmanifest")) &&
      app.scope === "./" &&
      app.start_url === "./#discover" &&
      app.display === "standalone" &&
      app.shortcuts.map((item) => item.url).join(",") ===
        "./#discover/australia,./#internships,./#plan",
    "Invalid app scope, launch URL or shortcuts.",
  );
  const worker = read("public/sw.js").toString();
  requireCheck(
    worker.includes("self.registration.scope") &&
      worker.includes("__OVERLAP_BUILD__") &&
      worker.includes('"__OVERLAP_ASSETS__"') &&
      !/\bimportScripts\s*\(|https?:\/\//i.test(worker),
    "Unexpected worker source.",
  );
  const hash = createHash("sha256").update(html).update(manifest).update(worker);
  const pin = (bytes) => createHash("sha256").update(bytes).digest("hex");
  const pins = { "index.html": pin(html), "app.webmanifest": pin(manifest) };
  const icons = [
    ["overlap-192", 192, "any"],
    ["overlap-512", 512, "any"],
    ["overlap-maskable", 512, "maskable"],
    ["apple-touch-icon", 180, null],
  ];
  requireCheck(app.icons.length === 3, "Unexpected icon list.");
  for (const [index, [name, size, purpose]] of icons.entries()) {
    const path = `icons/${name}.png`;
    const icon = app.icons[index];
    if (purpose)
      requireCheck(
        icon.src === `./${path}` &&
          icon.sizes === `${size}x${size}` &&
          icon.type === "image/png" &&
          icon.purpose === purpose,
        "Incorrect manifest icon.",
      );
    const bytes = read(`dist/${path}`);
    requireCheck(
      bytes.equals(read(`public/${path}`)) &&
        bytes.subarray(0, 16).toString("hex") === "89504e470d0a1a0a0000000d49484452" &&
        bytes.readUInt32BE(16) === size &&
        bytes.readUInt32BE(20) === size &&
        bytes.subarray(-12).toString("hex") === "0000000049454e44ae426082",
      "Icon bytes or dimensions differ from the release assets.",
    );
    hash.update(bytes);
    pins[path] = pin(bytes);
  }
  const key = hash.digest("hex").slice(0, 16);
  requireCheck(
    read("dist/sw.js").toString() ===
      worker
        .replaceAll("__OVERLAP_BUILD__", key)
        .replace('"__OVERLAP_ASSETS__"', JSON.stringify(pins)),
    "Worker does not match this build.",
  );
}

function git(args, input) {
  return execFileSync("git", args, {
    input,
    stdio: "pipe",
    maxBuffer: 128 * 1024 * 1024,
  });
}

function scanGit() {
  requireCheck(
    git(["rev-parse", "--is-shallow-repository"]).toString().trim() === "false",
    "Fetch complete history for the release scan.",
  );
  const scope = ["--", ".", ":(exclude,glob)**/node_modules/**"];
  const objects = git(["rev-list", "--objects", "--all", "--no-object-names", ...scope])
    .toString()
    .trim()
    .split("\n");
  // Include even empty or merge commits pruned by the path-limited history walk.
  const commits = git(["rev-list", "--all"]).toString().trim().split("\n");
  const ids = new Set([...objects, ...commits]);
  const staged = git(["ls-files", "--stage", "-z", ...scope])
    .toString()
    .split("\0")
    .filter(Boolean);
  for (const item of staged) ids.add(item.split(" ", 2)[1]);
  // Batch plumbing includes prior file versions and staged blobs even if the
  // working copy has since changed. Oversized histories fail instead of skipping.
  scan(git(["cat-file", "--batch"], `${[...ids].join("\n")}\n`), "Git history or index");
  const files = git(["ls-files", "--cached", "--others", "--exclude-standard", "-z", ...scope])
    .toString()
    .split("\0")
    .filter(Boolean);
  for (const file of files) scan(regularFile(file), "project files");
  return {
    commits: commits.length,
    objects: ids.size,
    index: staged.length,
    files: files.length,
  };
}

function regularFile(file) {
  let path = ".";
  for (const part of file.split("/")) {
    requireCheck(part && part !== "." && part !== ".." && part !== "node_modules", "Invalid path.");
    path = `${path}/${part}`;
    requireCheck(!lstatSync(path).isSymbolicLink(), "Unexpected symlink in release.");
  }
  requireCheck(lstatSync(path).isFile(), "Expected a regular file.");
  return readFileSync(path);
}

// Vite copies the entire public directory, including ignored files. Never
// release an accidental backup, temp file, source map or development script.
const publicPaths = [
  /^dist\/(?:index\.html|preview\.png|sw\.js|app\.webmanifest)$/,
  /^dist\/icons\/(?:overlap-192|overlap-512|overlap-maskable|apple-touch-icon)\.png$/,
  /^dist\/assets\/index-[\w-]{8}\.(?:css|js)$/,
  /^dist\/assets\/dm-sans-latin-(?:ext-)?wght-normal-[\w-]{8}\.woff2$/,
];

export function verifyOutputFile(path, bytes) {
  if (path === "dist/internships.json") {
    try {
      decodeSnapshot(bytes);
    } catch {
      throw new ReleaseError("Invalid public snapshot.");
    }
  } else {
    requireCheck(
      publicPaths.some((pattern) => pattern.test(path)),
      "Unexpected file in release.",
    );
  }
  scan(bytes, "release output");
}

function scanOutput(dir) {
  requireCheck(lstatSync(dir).isDirectory(), "Expected a release directory.");
  let count = 0;
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}/${item.name}`;
    requireCheck(item.name !== "node_modules" && !item.isSymbolicLink(), "Unexpected build entry.");
    if (item.isDirectory()) count += scanOutput(path);
    else {
      verifyOutputFile(path, regularFile(path));
      count++;
    }
  }
  return count;
}

if (import.meta.main) {
  try {
    requireCheck(
      process.cwd() === dirname(import.meta.dirname) &&
        !git(["rev-parse", "--show-prefix"]).toString().trim(),
      "Run from the application repository root.",
    );
    const coverage = scanGit();
    const preview = readFileSync("dist/preview.png");
    requireCheck(
      preview.equals(readFileSync("public/preview.png")) &&
        preview.subarray(0, 16).toString("hex") === "89504e470d0a1a0a0000000d49484452" &&
        preview.readUInt32BE(16) === 1200 &&
        preview.readUInt32BE(20) === 630,
      "Unexpected website preview image.",
    );
    for (const file of ["dist/index.html", "docs/index.html"]) {
      const page = readFileSync(file, "utf8");
      requireCheck(
        page.includes(`property="og:url" content="${canonical}"`) &&
          page.includes(`property="og:image" content="${canonical}preview.png"`),
        "Unexpected link preview metadata.",
      );
    }
    const artifacts = scanOutput("dist");
    scan(regularFile("docs/index.html"), "portable output");
    verifyBuild(regularFile);
    console.log("Release checks passed", {
      ...coverage,
      artifacts: artifacts + 1,
    });
  } catch (error) {
    console.error(
      error instanceof ReleaseError ? error.message : "Could not validate release inputs.",
    );
    process.exitCode = 1;
  }
}
