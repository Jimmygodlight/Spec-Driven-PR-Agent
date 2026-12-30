import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempDisposableSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { siteAddress } from "../scripts/site.mjs";
import {
  checkPath,
  hasSecret,
  verifyPage,
  verifyBuild,
  verifyOutputFile,
} from "../scripts/check-release.mjs";

test("release scanner flags credential shapes without printing matching contents", () => {
  const value = "J".repeat(36);
  for (const example of [
    ["ghp", value].join("_"),
    ["sk", "proj", value].join("-"),
    ["AKIA", value.slice(0, 16)].join(""),
    ["-----BEGIN", "RSA PRIVATE KEY-----"].join(" "),
    ["CLIENT_SECRET", value].join("="),
    ["Authorization: Bearer", value].join(" "),
    `https://user:${value}@example.invalid/`,
  ])
    assert.equal(hasSecret(example), true);
  assert.equal(hasSecret("No access token is needed. const apiKey = env.API_KEY;"), false);
});

// Exercise the actual hook in a disposable, offline, unborn repo without dist or node_modules.
function testRepo(t) {
  const tmp = mkdtempDisposableSync(join(tmpdir(), "overlap-index-"));
  t.after(() => tmp.remove());
  const cwd = tmp.path;
  const env = { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: "1" };
  const git = (...args) => execFileSync("git", args, { cwd, env, stdio: "pipe" });
  const write = (file, data) => writeFileSync(join(cwd, file), data);
  const run = (cmd, ...args) => spawnSync(cmd, args, { cwd, env, encoding: "utf8" });
  git("init", "--quiet");
  for (const file of [
    ".gitignore",
    ".githooks/pre-commit",
    "scripts/check-release.mjs",
    "scripts/publish-feed.mjs",
    "scripts/site.mjs",
    "src/boards.ts",
    "src/workdayBoards.ts",
    "src/locations.ts",
  ]) {
    mkdirSync(join(cwd, dirname(file)), { recursive: true });
    copyFileSync(new URL(`../${file}`, import.meta.url), join(cwd, file));
  }
  return { git, write, run };
}

test("hook checks staged blobs only and redacts the matched value", (t) => {
  const { git, write, run } = testRepo(t);
  const file = "notes and plans.txt";
  const secret = ["ghp", "T".repeat(36)].join("_");
  write(file, secret);
  git("add", file);
  write(file, "clean");
  const blocked = run(".githooks/pre-commit");
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /Possible secret in Git index/);
  assert(!blocked.stderr.includes(secret));
  assert.equal(blocked.stdout, "");
  git("add", file);
  write(file, secret);
  assert.equal(run(".githooks/pre-commit").status, 0);
});

test("private filenames are independently guarded even in nested directories", (t) => {
  const { git } = testRepo(t);
  for (const file of [
    ".env",
    "src/.envrc",
    "src/.env.production.local",
    "src/test.env",
    "src/.npmrc",
    "src/id_ed25519",
    "src/credentials.json",
    "src/key.pem",
    "src/key.p12",
    "src/.ENV.Private",
    "src/overlap-2026-12-27 (1).json",
  ]) {
    if (file === file.toLowerCase()) git("check-ignore", file);
    assert.throws(() => checkPath(file), /Credential file/);
  }
  checkPath("src/environment.ts");
  checkPath("public/icons/overlap-512.png");
});

test("hook and release reject a forced addition even with unknown contents", (t) => {
  const { git, write, run } = testRepo(t);
  write("src/.env.local", "placeholder");
  git("add", "-f", "src/.env.local");
  for (const result of [
    run(".githooks/pre-commit"),
    run(process.execPath, "scripts/check-release.mjs"),
  ]) {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Credential file/);
    assert(!result.stderr.includes(".env.local"));
  }
});

const inline = 'console.log("fixture")';
function page(hosted, style = "body{color:black}", script = inline) {
  const css = createHash("sha256").update(style).digest("base64");
  const digest = createHash("sha256").update(script).digest("base64");
  const directives = [
    "default-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    `style-src 'sha256-${css}'`,
    "font-src data:",
    `script-src 'sha256-${digest}'`,
    ...(hosted
      ? ["img-src 'self' data:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'"]
      : ["img-src data:", "connect-src 'none'"]),
  ];
  const links = hosted
    ? `<link rel="canonical" href="${siteAddress()}"><link rel="manifest" href="./app.webmanifest"><link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">`
    : "";
  return `<html><head><meta http-equiv="Content-Security-Policy" content="${directives.join("; ")}"><meta name="referrer" content="no-referrer">${links}<style>${style}</style></head><body><script type="module">${script}</script></body></html>`;
}

test("release policy detects changed bundle bytes, relaxed CSP and unexpected resource loads", () => {
  for (const hosted of [true, false]) {
    const html = page(hosted);
    verifyPage(html, hosted);
    for (const invalid of [
      html.replace("fixture", "different"),
      html.replace("no-referrer", "unsafe-url"),
      html.replace("</head>", '<meta name="referrer" content="origin"></head>'),
      html.replace("<head>", '<head><link rel="icon" href="data:image/svg+xml,early">'),
      html.replace("script-src ", "script-src 'unsafe-inline' "),
      html.replace("default-src 'none'", "default-src https:"),
      html.replace("connect-src", "connect-src https:; connect-src"),
      html.replace('type="module"', 'src="https://example.invalid/x.js"'),
      html.replace(
        "</head>",
        '<link rel="stylesheet" href="https://example.invalid/x.css"></head>',
      ),
      html.replace("</body>", '<script src="./other.js"></script></body>'),
      html.replace("</body>", '<img src="https://example.invalid/img.png"></body>'),
      html.replace("color:black", "color:blue"),
      page(hosted, "body{background:url(//example.invalid/img.png)}"),
      page(hosted, "body{color:black}", 'import "https://example.invalid/m.js";'),
    ])
      assert.throws(() => verifyPage(invalid, hosted));
  }
  assert.throws(() =>
    verifyPage(page(false).replace("connect-src 'none'", "connect-src 'self'"), false),
  );
  assert.throws(() =>
    verifyPage(page(true).replace('href="./app.webmanifest"', 'href="/app.webmanifest"'), true),
  );
});

// Tiny stand-ins exercise the release wiring without a dist directory or a browser.
function fixture() {
  const html = page(true);
  const files = new Map([
    ["dist/index.html", Buffer.from(html)],
    ["docs/index.html", Buffer.from(page(false))],
  ]);
  const icons = [
    {
      src: "./icons/overlap-192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "./icons/overlap-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "./icons/overlap-maskable.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ];
  const manifest = JSON.stringify({
    scope: "./",
    start_url: "./#discover",
    display: "standalone",
    icons,
    shortcuts: ["discover/australia", "internships", "plan"].map((route) => ({
      url: `./#${route}`,
    })),
  });
  const source =
    "const scope = self.registration.scope; const name = '__OVERLAP_BUILD__'; const pins = \"__OVERLAP_ASSETS__\";";
  const hash = createHash("sha256").update(html).update(manifest).update(source);
  for (const icon of [...icons, { src: "./icons/apple-touch-icon.png", sizes: "180x180" }]) {
    const png = Buffer.alloc(64);
    Buffer.from("89504e470d0a1a0a0000000d49484452", "hex").copy(png);
    const size = Number.parseInt(icon.sizes, 10);
    png.writeUInt32BE(size, 16);
    png.writeUInt32BE(size, 20);
    Buffer.from("0000000049454e44ae426082", "hex").copy(png, png.length - 12);
    hash.update(png);
    for (const dir of ["dist", "public"]) files.set(`${dir}/${icon.src.slice(2)}`, png);
  }
  for (const dir of ["dist", "public"]) files.set(`${dir}/app.webmanifest`, Buffer.from(manifest));
  files.set("public/sw.js", Buffer.from(source));
  const pinned = {};
  for (const name of [
    "index.html",
    "app.webmanifest",
    ...icons.map((icon) => icon.src.slice(2)),
    "icons/apple-touch-icon.png",
  ]) {
    pinned[name] = createHash("sha256")
      .update(files.get(`dist/${name}`))
      .digest("hex");
  }
  files.set(
    "dist/sw.js",
    Buffer.from(
      source
        .replace("__OVERLAP_BUILD__", hash.digest("hex").slice(0, 16))
        .replace('"__OVERLAP_ASSETS__"', JSON.stringify(pinned)),
    ),
  );
  return files;
}

test("build checks bind the scoped worker to the tested page, manifest and all four icons", () => {
  const files = fixture();
  verifyBuild((file) => files.get(file));
  for (const [file, from, to] of [
    ["dist/index.html", "<body>", "<body lang='en'>"],
    ["dist/sw.js", "const", "let"],
    ["dist/app.webmanifest", '"scope":"./"', '"scope":"/"'],
    ["dist/app.webmanifest", "./#plan", "https://example.invalid/"],
    ["dist/icons/overlap-maskable.png", "IHDR", "XXXX"],
    ["dist/icons/apple-touch-icon.png", "IHDR", "XXXX"],
  ]) {
    const changed = Buffer.from(files.get(file).toString("latin1").replace(from, to), "latin1");
    assert.throws(() => verifyBuild((name) => (name === file ? changed : files.get(name))));
  }
});

test("matching source and dist still require project-relative routes and scoped worker caches", () => {
  const files = fixture();
  const readWith = (suffix, from, to) => (name) =>
    name.endsWith(suffix)
      ? Buffer.from(files.get(name).toString().replace(from, to))
      : files.get(name);
  assert.throws(
    () => verifyBuild(readWith("app.webmanifest", '"scope":"./"', '"scope":"/"')),
    /scope/,
  );
  assert.throws(
    () => verifyBuild(readWith("app.webmanifest", "./#plan", "https://example.invalid/")),
    /scope/,
  );
  assert.throws(
    () => verifyBuild(readWith("sw.js", "self.registration.scope", "self.origin")),
    /worker source/,
  );
});

test("release only accepts intended public files and a complete collector snapshot", () => {
  for (const name of [
    "dist/backup.json",
    "dist/.env",
    "dist/assets/index-12345678.js.map",
    "dist/assets/debug.js",
    "dist/icons/notes.txt",
    "dist/internships.json.partial",
  ]) {
    assert.throws(() => verifyOutputFile(name, Buffer.from("personal notes")), /Unexpected/);
  }
  for (const name of [
    "dist/index.html",
    "dist/app.webmanifest",
    "dist/sw.js",
    "dist/icons/apple-touch-icon.png",
    "dist/assets/index-1Aa_2Bb-.css",
    "dist/assets/dm-sans-latin-ext-wght-normal-12345678.woff2",
  ]) {
    verifyOutputFile(name, Buffer.from("fixture"));
  }
  const file = "dist/internships.json";
  const feed = {
    version: 1,
    checkedAt: "2026-12-27T08:00:00.000Z",
    boards: ["stripe"],
    jobs: [
      {
        id: "123",
        board: "stripe",
        company: "Stripe",
        title: "Data Intern",
        location: "Sydney",
        url: "https://stripe.com/jobs/search?gh_jid=123",
        publishedAt: null,
        deadline: null,
        excerpt: "Business intelligence team.",
      },
    ],
  };
  const serialized = Buffer.from(`${JSON.stringify(feed)}\n`);
  verifyOutputFile(file, serialized);
  for (const bad of [
    Buffer.from("not a feed"),
    Buffer.from(JSON.stringify({ ...feed, notes: "private" })),
    Buffer.from(serialized.toString().replace('"version":1', '"version":1,"version":1')),
  ]) {
    assert.throws(() => verifyOutputFile(file, bad), /Invalid public snapshot/);
  }
});
