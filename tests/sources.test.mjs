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
