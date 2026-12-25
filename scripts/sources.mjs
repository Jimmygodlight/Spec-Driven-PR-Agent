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
