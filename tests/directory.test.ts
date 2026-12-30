import { describe, it, expect } from "vitest";
import { companies, rankings, findCompany, externalSearch } from "../src/directory";
import type { Opening } from "../src/boards";
const company = (name: string) => ({ company: name }) as Opening;
describe("Top 500 directory", () => {
  it("keeps all 1,500 positions and official ties without relying on live boards", () => {
    const rows = rankings.map((list) => companies(list, [], []));
    expect(rows.flat()).toHaveLength(1500);
    for (const records of rows) {
      expect(new Set(records.map((r) => r.name)).size).toBe(500);
      expect(records.at(-1)?.rank).toBe(500);
      expect(records.every((r) => r.posts.length === 0 && r.status !== "Board checked")).toBe(true);
    }
    expect(rows[1].filter((r) => findCompany(r, "#160"))).toHaveLength(2);
    expect(rows[1].filter((r) => findCompany(r, "#350"))).toHaveLength(2);
  });
  it("uses confirmed company names and aliases without partial matches or double counting", () => {
    const jobs = [
      "Apple Australia",
      "Applebee’s",
      "NVIDIA",
      "HP",
      "Hewlett Packard Enterprise",
      "HP Services",
    ].map(company);
    const rows = companies(rankings[1], jobs, ["nvidia", "hp"]);
    const by = (name: string) => rows.find((x) => x.name === name);
    expect(by("Apple")?.posts).toEqual([jobs[0]]);
    expect(by("HP")?.posts).toEqual([jobs[3]]);
    expect(by("Hewlett Packard Enterprise")?.posts).toEqual([jobs[4]]);
    expect(by("Nvidia")?.status).toBe("Board checked");
    expect(by("Nvidia")?.posts).toHaveLength(1);
    expect(by("Adobe")?.status).toBe("Board unavailable");
    expect(by("Alphabet")?.status).toBe("Directory only");
    expect(rows.find((r) => findCompany(r, "google"))?.name).toBe("Alphabet");
    expect(
      companies(rankings[0], [company("CBA")], []).find((r) => findCompany(r, "CommBank"))?.posts
        .length,
    ).toBe(1);
  });
  it("keeps searches on a fixed host and uses only public names in query parameters", () => {
    const url = new URL(externalSearch("AT&T #1", true));
    expect(url.origin).toBe("https://www.google.com");
    expect([...url.searchParams]).toEqual([
      ["q", '"AT&T #1" Australia careers internships graduate programs'],
    ]);
    for (const list of rankings)
      for (const { career } of companies(list, [], []))
        if (career) expect(new URL(career).protocol).toBe("https:");
  });
});
