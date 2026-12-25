import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { australianOffice } from "../src/locations.ts";
import { employers, parseFeed } from "../src/boards.ts";

const repository = "https://github.com/Jimmygodlight/Spec-Driven-PR-Agent.git";
const file = "internships.json";
const read = (path) => parseFeed(JSON.parse(readFileSync(path, "utf8")));

export function checkUpdate(previous, next, now = Date.now()) {
  const old = parseFeed(previous);
  const feed = parseFeed(next);
  const age = now - Date.parse(feed.checkedAt);
  if (age < 0 || age > 2 * 3600_000 || feed.checkedAt <= old.checkedAt) {
    throw new Error("The snapshot must be fresh and newer than the deployed feed.");
  }
  if (
    feed.boards.length < Object.keys(employers).length * 0.7 ||
    feed.jobs.length < Math.max(5, old.jobs.length / 2)
  ) {
    throw new Error("Unexpected coverage loss. Keep the live snapshot and inspect the sources.");
  }
  if (
    feed.jobs.some(
      (j) =>
        (j.deadline && Date.parse(j.deadline) <= now) ||
        (j.publishedAt && j.publishedAt > feed.checkedAt),
    )
  ) {
    throw new Error("Collector output includes expired or future posts. Refresh again.");
  }
  // A large U.S. board can mask an outage of Australian sources.
  const auCount = (snapshot) =>
    snapshot.jobs.filter((job) => job.location.split(/[;•]/).some(australianOffice)).length;
  const australia = auCount(feed);
  const previousAustralia = auCount(old);
  if (previousAustralia >= 10 && australia < previousAustralia * 0.7)
    throw new Error("Unexpected loss of Australian jobs. Check sources before publishing.");
  const ids = new Set(old.jobs.map((job) => `${job.board}:${job.id}`));
  const added = feed.jobs.filter((job) => !ids.has(`${job.board}:${job.id}`)).length;
  const missing = Object.keys(employers).filter((board) => !feed.boards.includes(board));
  return {
    checkedAt: feed.checkedAt,
    openings: feed.jobs.length,
    australia,
    previousAustralia,
    added,
    removed: old.jobs.length - feed.jobs.length + added,
    missing,
  };
}

if (import.meta.main) {
  const live = process.argv[2] === "--publish";
  const candidate = join("public", file);
  const next = read(candidate);
  // Work in an isolated checkout. A concurrent deployment rejects our normal push.
  const cwd = mkdtempSync(join(tmpdir(), "overlap-pages-"));
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8", timeout: 90_000 }).trim();
  git("clone", "--quiet", "--single-branch", "--depth=1", "--branch", "gh-pages", repository, ".");
  const report = checkUpdate(read(join(cwd, file)), next);
  console.log(JSON.stringify(report));
  if (live) {
    if (!git("ls-files", "-s", "--", file).startsWith("100644 "))
      throw new Error("Expected a regular file");
    writeFileSync(join(cwd, file), `${JSON.stringify(next)}\n`);
    git("add", "--", file);
    if (git("diff", "--cached", "--name-only") !== file) throw new Error("Unexpected staged files");
    git(
      "-c",
      "user.name=Overlap weekly refresh",
      "-c",
      "user.email=177170246+Jimmygodlight@users.noreply.github.com",
      "commit",
      "-m",
      `Refresh ${report.openings} internships on ${next.checkedAt.slice(0, 10)}`,
    );
    git("push", "origin", "HEAD:refs/heads/gh-pages");
    console.log("Pushed", git("rev-parse", "HEAD"));
  } else {
    console.log("Dry run. No changes published.");
  }
}
