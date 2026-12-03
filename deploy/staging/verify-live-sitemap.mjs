import assert from "node:assert/strict";

const origin = "https://sureay-staging.idolovexq.workers.dev";
async function request(path, options = {}) {
  const url = new URL(origin);
  url.pathname = path;
  return fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20_000), ...options });
}

const sitemap = await request("/sitemap.xml");
assert.equal(sitemap.status, 200);
const xml = await sitemap.text();
const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
const routes = new Set(locations);
assert.equal(routes.size, locations.length, "Duplicate sitemap route");
assert.ok(routes.has("/") && routes.has("/ar/contact") && routes.has("/fr/products"));
const iterator = routes.values();
async function checkRoutes() {
  for (const path of iterator) {
    const result = await request(path, { method: "HEAD" });
    assert.equal(result.status, 200, path);
    assert.match(result.headers.get("content-type") ?? "", /^text\/html/i, path);
    assert.match(result.headers.get("x-robots-tag") ?? "", /noindex/i, path);
  }
}
await Promise.all(Array.from({ length: 4 }, checkRoutes));
console.log("Public sitemap routes verified:", routes.size);

for (const catalog of ["complete-product", "converting-blades", "metal-blades", "new-energy-blades", "paper-blades", "recycling-blades", "wood-blades"]) {
  const path = "/catalogs/sureay-" + catalog + "-catalog.pdf";
  const pdf = await request(path, { headers: { Range: "bytes=0-15" } });
  assert.ok(pdf.ok, path + " HTTP " + pdf.status);
  assert.equal(pdf.headers.get("content-type")?.split(";")[0], "application/pdf", path);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(), "%PDF-", path);
  console.log("Public PDF verified:", catalog);
}

const robots = await request("/robots.txt");
assert.equal(robots.status, 200);
assert.match(await robots.text(), /^Disallow:\s*\/\s*$/m);
const inquiry = await request("/api/contact");
assert.equal(inquiry.status, 405);
assert.equal((await inquiry.json()).message, "Use POST.");
console.log("Verified robots.txt and inquiry API without submitting the form");
