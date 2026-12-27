import assert from "node:assert/strict";
import { test } from "node:test";
import { siteAddress } from "../scripts/site.mjs";
import config from "../vite.config.mjs";

test("does not load env files or expose prefixed environment variables to the browser", () => {
  assert.equal(config.envDir, false);
  assert.deepEqual(config.envPrefix, []);
});

test("can build for the existing project site or a chosen HTTPS root", () => {
  assert.equal(
    siteAddress("https://jimmygodlight.github.io/Spec-Driven-PR-Agent/"),
    "https://jimmygodlight.github.io/Spec-Driven-PR-Agent/",
  );
  assert.equal(siteAddress("https://Jobs.Example.org"), "https://jobs.example.org/");
  assert.equal(siteAddress("https://jobs.example.com.au/"), "https://jobs.example.com.au/");
});

for (const [index, input] of [
  "",
  null,
  1,
  "http://unsafe.org",
  "//example.org",
  "https://example.org?q=1",
  "https://user@example.org",
  "https://example.org/path/",
  "https://example.org#home",
  "https://example.org:5000",
  "https://example.org/x/..",
  "https://bad-.example",
  "https://bad..example",
  "https://127.0.0.1",
  "https://localhost",
  "https://example.org\n",
  'https://example.org"/>',
  `https://${"a".repeat(64)}.org`,
].entries()) {
  test(`rejects unsupported custom site input ${index + 1}`, () =>
    assert.throws(() => siteAddress(input)));
}
