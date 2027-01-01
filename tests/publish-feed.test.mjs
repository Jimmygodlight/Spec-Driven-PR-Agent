import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempDisposableSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { employers } from "../src/boards.ts";
import { checkUpdate, runPublisher } from "../scripts/publish-feed.mjs";

const now = Date.parse("2027-01-04T10:00:00Z");
const feed = (count, hours) => ({
  version: 1,
  checkedAt: new Date(now - hours * 3600_000).toISOString(),
  boards: Object.keys(employers),
  jobs: Array.from({ length: count }, (_, i) => ({
    board: "stripe",
    id: String(i + 1),
    company: "Stripe",
    title: "Finance Intern",
    location: "Toronto",
    url: `https://stripe.com/jobs/search?gh_jid=${i + 1}`,
    publishedAt: null,
    deadline: null,
    excerpt: "Review SQL.",
  })),
});
test("compares stable IDs and distinguishes missing boards from closed postings", () => {
  const old = feed(12, 168);
  const next = feed(13, 0);
  next.jobs.splice(0, 2);
  next.boards.pop();
  const report = checkUpdate(old, next, now);
  assert.equal(report.added, 1);
  assert.equal(report.removed, 2);
  assert.equal(report.missing.length, 1);
});
test("refuses broad coverage loss, stale or regressed data and expired jobs", () => {
  const old = feed(12, 168);
  for (const bad of [feed(5, 0), feed(12, 3), feed(12, -1), feed(12, 0)]) {
    if (bad.jobs.length === 12 && Date.parse(bad.checkedAt) === now) bad.boards = ["stripe"];
    assert.throws(() => checkUpdate(old, bad, now));
  }
  const next = feed(12, 0);
  assert.throws(() => checkUpdate(next, next, now));
  next.jobs[0].deadline = next.checkedAt;
  assert.throws(() => checkUpdate(old, next, now));
});

test("a healthy worldwide total cannot hide an Australian board outage", () => {
  const old = feed(35, 168),
    next = feed(45, 0);
  const locations = [
    "Sydney",
    "Melbourne",
    "Marsden Park, NSW",
    "Brisbane",
    "Canberra",
    "Perth",
    "Victoria, Australia",
    "Darwin, Australia",
    "Adelaide",
    "Melbourne, VIC",
  ];
  locations.forEach((location, i) => {
    old.jobs[i].location = location;
    next.jobs[i].location = location;
  });
  for (const row of next.jobs.slice(0, 3)) row.location = "Seattle, WA";
  const report = checkUpdate(old, next, now);
  assert.equal(report.australia, 7);
  assert.equal(report.previousAustralia, 10);
  next.jobs[3].location = "Sydney, Nova Scotia, Canada";
  assert.throws(() => checkUpdate(old, next, now), /Australian jobs/);
});

const snapshot = (data) => Buffer.from(`${JSON.stringify(data)}\n`);
const filename = "internships.json";

// No credentials or live network. Only an in-memory Git double can receive a push.
function fixture(t) {
  const tmp = mkdtempDisposableSync(join(tmpdir(), "overlap-fixture-"));
  t.after(() => tmp.remove());
  const root = tmp.path;
  const dir = join(root, "public");
  mkdirSync(dir);
  const path = join(dir, filename);
  const candidate = snapshot(feed(10, 0));
  writeFileSync(path, candidate);
  const state = {
    root,
    dir,
    path,
    candidate,
    head: "a".repeat(40),
    old: snapshot(feed(9, 168)),
    mode: "100644",
    changes: filename,
    commands: [],
  };
  function git(args, input) {
    state.commands.push(args[0] === "-c" ? args.slice(4) : args);
    switch (args[0]) {
      case "rev-parse":
        return Buffer.from(state.head);
      case "ls-tree":
        return Buffer.from(`${state.mode} blob ${"b".repeat(40)}\t${filename}\n`);
      case "cat-file":
        return args[1] === "-s" ? Buffer.from(String(state.old.length)) : state.old;
      case "hash-object":
        state.written = input;
        return Buffer.from("c".repeat(40));
      case "diff":
        return Buffer.from(`${state.changes}\n`);
      default:
        return Buffer.alloc(0);
    }
  }
  state.run = (...args) => runPublisher(args, dir, git, now);
  state.writes = () =>
    state.commands.filter(([cmd]) =>
      ["hash-object", "read-tree", "update-index", "commit", "push"].includes(cmd),
    );
  return state;
}

test("dry runs are stable and only the reviewed bytes may reach the Pages branch", (t) => {
  const f = fixture(t);
  const { reviewId } = f.run();
  assert.match(reviewId, /^[a-f0-9]{64}$/);
  assert.equal(f.run().reviewId, reviewId);
  assert.deepEqual(f.writes(), []);
  f.run("--publish", reviewId);
  assert.deepEqual(f.written, f.candidate);
  assert.deepEqual(f.writes().at(-1), ["push", "origin", "HEAD:refs/heads/gh-pages"]);
  assert.equal(f.writes().filter(([cmd]) => cmd === "push").length, 1);
});

test("any changed candidate, live snapshot or Pages revision requires a fresh review", (t) => {
  const f = fixture(t);
  const { reviewId } = f.run();
  const changed = feed(10, 0);
  changed.jobs[1].title = "Updated finance internship";
  writeFileSync(f.path, snapshot(changed));
  assert.notEqual(f.run().reviewId, reviewId);
  assert.throws(() => f.run("--publish", reviewId), /review/i);
  writeFileSync(f.path, f.candidate);
  const initial = f.old;
  f.old = snapshot(feed(8, 168));
  assert.throws(() => f.run("--publish", reviewId), /review/i);
  f.old = initial;
  f.head = "d".repeat(40);
  assert.throws(() => f.run("--publish", reviewId), /review/i);
  assert.deepEqual(f.writes(), []);
});

test("rejects missing, invalid and extra arguments before any Git operation", (t) => {
  const f = fixture(t);
  for (const args of [
    ["--publish"],
    ["--publish", "wrong"],
    ["--publish", "a".repeat(64), "--force"],
    ["--force"],
    ["--publish", "A".repeat(64)],
  ])
    assert.throws(() => f.run(...args));
  assert.deepEqual(f.commands, []);
});

test("rejects malformed UTF-8, irregular or oversized files and non-collector JSON", (t) => {
  const f = fixture(t);
  for (const raw of [
    '{"private data that must stay out of logs"',
    f.candidate.toString().replace('{"version":1', '{"version":1,"version":1'),
    Buffer.concat([
      Buffer.from('{"version":1,"message":"'),
      Buffer.from([0xff]),
      Buffer.from('"}'),
    ]),
  ]) {
    writeFileSync(f.path, raw);
    assert.throws(() => f.run(), { message: "Invalid snapshot. Collect and review a fresh copy." });
  }
  truncateSync(f.path, 32 * 1024 * 1024 + 1);
  assert.throws(() => f.run());
  writeFileSync(f.path, f.candidate);
  const linkedDir = join(f.root, "linked-dir");
  const linkedFileDir = join(f.root, "linked-file");
  symlinkSync(f.dir, linkedDir, "dir");
  mkdirSync(linkedFileDir);
  symlinkSync(f.path, join(linkedFileDir, filename));
  for (const dir of [linkedDir, linkedFileDir])
    assert.throws(() => runPublisher([], dir, () => assert.fail(), now), /regular snapshot/);
  assert.deepEqual(f.commands, []);
});

test("blocks a non-regular deployed feed or any unexpected staged paths", (t) => {
  const f = fixture(t);
  const { reviewId } = f.run();
  f.mode = "120000";
  assert.throws(() => f.run("--publish", reviewId));
  assert.deepEqual(f.writes(), []);
  f.mode = "100644";
  const previous = f.old;
  f.old = { length: 32 * 1024 * 1024 + 1 };
  assert.throws(() => f.run("--publish", reviewId), /deployed snapshot size/);
  assert.deepEqual(f.writes(), []);
  f.old = previous;
  f.changes = "index.html\ninternships.json";
  assert.throws(() => f.run("--publish", reviewId), /staged/);
  assert.equal(
    f.writes().some(([cmd]) => cmd === "commit" || cmd === "push"),
    false,
  );
});

test("the CLI never echoes parse errors, job text or Git diagnostics", (t) => {
  const f = fixture(t);
  const script = fileURLToPath(new URL("../scripts/publish-feed.mjs", import.meta.url));
  const invoke = () =>
    spawnSync(process.execPath, [script], {
      cwd: f.root,
      encoding: "utf8",
      env: { PATH: f.root },
    });
  writeFileSync(f.path, "sensitive untrusted contents");
  const malformed = invoke();
  assert.equal(malformed.status, 1);
  assert.equal(malformed.stdout, "");
  assert.equal(malformed.stderr.trim(), "Invalid snapshot. Collect and review a fresh copy.");
  writeFileSync(f.path, f.candidate);
  writeFileSync(join(f.root, "git"), "#!/bin/sh\necho 'untrusted error' >&2\nexit 1\n", {
    mode: 0o700,
  });
  const failed = invoke();
  assert.equal(failed.status, 1);
  assert.equal(failed.stdout, "");
  assert.equal(failed.stderr.trim(), "Publisher failed. Check files and Git access privately.");
});

test("preflight independently verifies the weekly comparison against the deployed snapshot", () => {
  const old = feed(9, 168);
  const next = feed(10, 0);
  next.jobs[0].title = "New title, same role";
  next.changes = { since: old.checkedAt, added: ["stripe:10"] };
  assert.equal(checkUpdate(old, next, now).added, 1);
  for (const changes of [
    { ...next.changes, since: feed(9, 169).checkedAt },
    { ...next.changes, added: ["stripe:1"] },
    { ...next.changes, added: [] },
  ])
    assert.throws(() => checkUpdate(old, { ...next, changes }, now), /comparison/);
  const prior = { ...old, changes: { since: feed(8, 336).checkedAt, added: ["stripe:9"] } };
  assert.throws(() => checkUpdate(prior, feed(10, 0), now), /comparison/);
  assert.equal(
    checkUpdate(prior, { ...feed(9, 0), changes: { since: old.checkedAt, added: [] } }, now).added,
    0,
  );
});
