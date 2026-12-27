import { spaceXJobs } from "../scripts/refresh.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readWithinLimit } from "../scripts/sources.mjs";

test("enforces a decoded body budget for text and JSON even with a misleading length", async () => {
  for (const method of ["text", "json"]) {
    const payload = new TextEncoder().encode('"project"');
    const input = () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(payload.subarray(0, 4));
            controller.enqueue(payload.subarray(4));
            controller.close();
          },
        }),
        { headers: { "content-length": "2" } },
      );
    const bounded = readWithinLimit(input(), payload.length - 1);
    await assert.rejects(bounded[method](), /response limit/);
    const exact = readWithinLimit(input(), payload.length);
    assert.equal(await exact[method](), method === "json" ? "project" : '"project"');
  }
});

test("keeps HTTP and empty response status for existing recovery paths", () => {
  for (const status of [204, 404, 503]) {
    const response = new Response(null, { status });
    assert.equal(readWithinLimit(response).status, status);
  }
});

test("cancels unused error bodies without reading their content", () => {
  let cancelled = false;
  const body = new ReadableStream({
    cancel() {
      cancelled = true;
    },
  });
  const failed = readWithinLimit(new Response(body, { status: 503 }));
  assert.equal(failed.status, 503);
  assert(cancelled);
});

const index = "https://boards-api.greenhouse.io/v1/boards/spacex/jobs";
const listing = {
  id: 456,
  title: "Software Engineering Intern",
  absolute_url: "https://boards.greenhouse.io/spacex/jobs/456",
};
const detail = { ...listing, content: "Work on software." };
const skipWait = async () => {};
test("oversized boards use the index and request details only for validated internship links", async () => {
  const urls = [];
  const jobs = [
    listing,
    { ...listing, title: "Staff Engineer" },
    { ...listing, title: "Intern Program Manager" },
  ];
  const results = await spaceXJobs(async (url, init) => {
    urls.push(url);
    assert.equal(init.redirect, "error");
    return Response.json(url === index ? { jobs, meta: { total: jobs.length } } : detail);
  }, skipWait);
  assert.deepEqual(urls, [index, `${index}/456`]);
  assert.deepEqual(results, [detail]);
});
test("changed, oversized or truncated indices never send arbitrary detail requests", async () => {
  for (const jobs of [
    null,
    [{ ...listing, absolute_url: "https://example.org/456" }],
    [{ ...listing, id: "../123" }],
    Array(81).fill(listing),
    [listing],
  ]) {
    const calls = [];
    await assert.rejects(
      spaceXJobs(async (url) => {
        calls.push(url);
        return Response.json({
          jobs,
          meta: { total: jobs?.[0] === listing && jobs?.length === 1 ? 2 : jobs?.length },
        });
      }, skipWait),
    );
    assert.deepEqual(calls, [index]);
  }
});
test("reject changed IDs, titles, URLs and empty descriptions in details", async () => {
  for (const change of [
    { id: 477 },
    { title: "different" },
    { absolute_url: "https://example.org" },
    { content: "" },
  ]) {
    await assert.rejects(
      spaceXJobs(
        async (url) =>
          Response.json(
            url === index ? { jobs: [listing], meta: { total: 1 } } : { ...detail, ...change },
          ),
        skipWait,
      ),
    );
  }
});
