// Enforce the limit on decoded chunks, independent of Content-Length or compression.
// A failed response retains its status so the caller can retry transient errors.
export function readWithinLimit(response, maxBytes = 32 * 1024 * 1024) {
  if (!response.body) return response;
  if (!response.ok) {
    // Discard unused error bodies before the next retry or board.
    void response.body.cancel().catch(() => {});
    return response;
  }
  let bytes = 0;
  const body = response.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        bytes += chunk.byteLength;
        if (bytes > maxBytes) throw new Error("Exceeded source response limit");
        controller.enqueue(chunk);
      },
    }),
  );
  return new Response(body, { status: response.status });
}

// Unknown dates are allowed. Invalid dates must not normalize to another day.
export function sourceTimestamp(value) {
  if (value == null) return null;
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    return undefined;
  const day = value.slice(0, 10);
  if (!new Date(day).toISOString().startsWith(day)) return undefined;
  const utc = new Date(value).toISOString();
  return utc.length === 24 ? utc : undefined;
}

// Lever exposes a list of public postings. createdAt refers to internal
// creation, so leave publication time unknown unless explicitly provided.
export async function leverJobs(slug, requestJson) {
  const data = await requestJson(`https://api.lever.co/v0/postings/${slug}?mode=json`);
  if (!Array.isArray(data)) throw new Error("Invalid Lever response");
  return data.map((job) => {
    if (!job?.id || !job.text || !job.categories) throw new Error("Missing Lever fields");
    const { location, allLocations, commitment } = job.categories;
    const places =
      Array.isArray(allLocations) && allLocations.length ? allLocations.join("; ") : location;
    const locationText =
      job.workplaceType === "remote" && places && !/remote/i.test(places)
        ? `Remote · ${places}`
        : places;
    const details = Array.isArray(job.lists) ? job.lists.map((section) => section.content) : [];
    return {
      title: job.text,
      id: job.id,
      absolute_url: job.hostedUrl,
      location: { name: locationText },
      classified: /^intern(ship)?$/i.test(commitment),
      content: [job.descriptionPlain, ...details, job.additionalPlain].filter(Boolean).join("\n"),
      first_published: null,
      application_deadline: null,
    };
  });
}
