import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdtempDisposableSync,
  openSync,
  readSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { australianOffice } from "../src/locations.ts";
import { changesSince, employers, parseFeed } from "../src/boards.ts";

const repository = "https://github.com/Jimmygodlight/Spec-Driven-PR-Agent.git";
const file = "internships.json";
const limit = 32 * 1024 * 1024;

// Only messages we author may cross the command-line boundary.
class PublishError extends Error {}

function readCandidate(dir) {
  const path = join(dir, file);
  if (!lstatSync(dir).isDirectory() || !lstatSync(path).isFile())
    throw new PublishError("Expected a regular snapshot file.");
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || !stat.size || stat.size > limit)
      throw new PublishError("Invalid snapshot file or size.");
    // Read at most one extra byte to detect a changing file even if it grows during review.
    const data = Buffer.alloc(stat.size + 1);
    let length = 0;
    while (length < data.length) {
      const n = readSync(fd, data, length, data.length - length, null);
      if (!n) break;
      length += n;
    }
    if (length !== stat.size) throw new PublishError("Snapshot changed while reading.");
    return data.subarray(0, length);
  } finally {
    closeSync(fd);
  }
}

export function decodeSnapshot(data) {
  if (data.length > limit) throw new PublishError("Invalid snapshot size.");
  try {
    const feed = parseFeed(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data)));
    // Require exactly the collector's output format. No duplicate or discarded fields.
    if (data.equals(Buffer.from(`${JSON.stringify(feed)}\n`))) return feed;
  } catch {
    // A parser diagnostic can echo job content. Report only a fixed message.
  }
  throw new PublishError("Invalid snapshot. Collect and review a fresh copy.");
}

export function checkUpdate(previous, next, now = Date.now()) {
  const old = parseFeed(previous);
  const feed = parseFeed(next);
  const age = now - Date.parse(feed.checkedAt);
  if (age < 0 || age > 2 * 3600_000 || feed.checkedAt <= old.checkedAt) {
    throw new PublishError("The snapshot must be fresh and newer than the deployed feed.");
  }
  if (
    feed.boards.length < Object.keys(employers).length * 0.7 ||
    feed.jobs.length < Math.max(5, old.jobs.length / 2)
  ) {
    throw new PublishError(
      "Unexpected coverage loss. Keep the live snapshot and inspect the sources.",
    );
  }
  if (
    feed.jobs.some(
      (j) =>
        (j.deadline && Date.parse(j.deadline) <= now) ||
        (j.publishedAt && j.publishedAt > feed.checkedAt),
    )
  ) {
    throw new PublishError("Collector output includes expired or future posts. Refresh again.");
  }
  // A large U.S. board can mask an outage of Australian sources.
  const auCount = (snapshot) =>
    snapshot.jobs.filter((job) => job.location.split(/[;•]/).some(australianOffice)).length;
  const australia = auCount(feed);
  const previousAustralia = auCount(old);
  if (previousAustralia >= 10 && australia < previousAustralia * 0.7)
    throw new PublishError("Unexpected loss of Australian jobs. Check sources before publishing.");
  const changes = changesSince(old, feed);
  if (
    (old.changes && !feed.changes) ||
    (feed.changes &&
      (feed.changes.since !== changes.since ||
        feed.changes.added.length !== changes.added.length ||
        feed.changes.added.some((key, i) => key !== changes.added[i])))
  )
    throw new PublishError("Weekly comparison disagrees with Pages. Collect and review again.");
  const added = changes.added.length;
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

export function runPublisher(args, dir, git, now) {
  if (
    args.length &&
    !(args.length === 2 && args[0] === "--publish" && /^[a-f0-9]{64}$/.test(args[1]))
  )
    throw new PublishError("Use no arguments for preflight or --publish <reviewId> after review.");
  const candidate = readCandidate(dir);
  const next = decodeSnapshot(candidate);
  const text = (...argv) => git(argv).toString().trim();

  // Never check out remote files. Read only the regular, bounded feed blob.
  git([
    "clone",
    "--quiet",
    "--no-checkout",
    "--template=",
    "--single-branch",
    "--depth=1",
    "--branch",
    "gh-pages",
    repository,
    ".",
  ]);
  const head = text("rev-parse", "HEAD");
  const entry = text("ls-tree", "HEAD", "--", file);
  if (!/^[a-f0-9]{40}$/.test(head) || !/^100644 blob [a-f0-9]{40}\tinternships\.json$/.test(entry))
    throw new PublishError("Expected a regular deployed snapshot.");
  const size = Number(text("cat-file", "-s", `HEAD:${file}`));
  if (!Number.isSafeInteger(size) || size < 1 || size > limit)
    throw new PublishError("Invalid deployed snapshot size.");
  const previous = git(["cat-file", "blob", `HEAD:${file}`]);
  if (previous.length !== size) throw new PublishError("Incomplete deployed snapshot.");
  const report = checkUpdate(decodeSnapshot(previous), next, now);
  const reviewId = createHash("sha256")
    .update(head)
    .update(previous)
    .update("\0")
    .update(candidate)
    .digest("hex");
  if (!args.length) return { ...report, reviewId };
  if (args[1] !== reviewId)
    throw new PublishError("Snapshot or Pages revision changed. Run preflight and review again.");

  // Stage the validated in-memory bytes without checkout filters or a second disk read.
  git(["read-tree", "HEAD"]);
  const blob = git(["hash-object", "-w", "--stdin"], candidate).toString().trim();
  if (!/^[a-f0-9]{40}$/.test(blob)) throw new PublishError("Could not stage snapshot.");
  git(["update-index", "--cacheinfo", `100644,${blob},${file}`]);
  if (text("diff", "--cached", "--name-only") !== file)
    throw new PublishError("Unexpected staged files.");
  git([
    "-c",
    "user.name=Overlap weekly refresh",
    "-c",
    "user.email=177170246+Jimmygodlight@users.noreply.github.com",
    "commit",
    "-m",
    `Refresh ${report.openings} internships on ${next.checkedAt.slice(0, 10)}`,
  ]);
  // A concurrent deployment rejects this ordinary fast-forward push.
  const commit = text("rev-parse", "HEAD");
  git(["push", "origin", "HEAD:refs/heads/gh-pages"]);
  return { ...report, reviewId, commit };
}

if (import.meta.main) {
  try {
    const checkout = mkdtempDisposableSync(join(tmpdir(), "overlap-pages-"));
    try {
      // A parent Git process may export paths that override our isolated checkout.
      const env = Object.fromEntries(
        Object.entries(process.env).filter(
          ([k]) =>
            !/^GIT_(DIR|WORK_TREE|COMMON_DIR|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/.test(
              k,
            ),
        ),
      );
      const git = (args, input) =>
        execFileSync(
          "git",
          ["-c", `core.hooksPath=${join(checkout.path, "empty-hooks")}`, ...args],
          {
            cwd: checkout.path,
            env,
            timeout: 90_000,
            input,
            maxBuffer: limit,
            stdio: "pipe",
          },
        );
      const report = runPublisher(process.argv.slice(2), "public", git);
      console.log(JSON.stringify(report));
      if (!report.commit) console.log("Dry run. No changes published.");
    } finally {
      checkout.remove();
    }
  } catch (error) {
    console.error(
      error instanceof PublishError
        ? error.message
        : "Publisher failed. Check files and Git access privately.",
    );
    process.exitCode = 1;
  }
}
