import assert from "node:assert/strict";

const origin = process.argv[2] ?? "https://sureay-staging.idolovexq.workers.dev";
async function request(path, method = "GET") {
  const response = await fetch(new URL(path, origin), {
    method,
    redirect: "manual",
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(response.status, 200, `${path} returned HTTP ${response.status}`);
  assert.match(response.headers.get("X-Robots-Tag") ?? "", /noindex/i, path);
  return response;
}

for (const [path, lang] of [
  ["/", "en"],
  ["/contact", "en"],
  ["/products", "en"],
  ["/products/lithium-battery-slitting-knives", "en"],
  ["/metal-industry", "en"],
  ["/fr/products", "fr"],
  ["/ar/contact", "ar"],
]) {
  const response = await request(path);
  const html = await response.text();
  assert.match(html, new RegExp(`<html\\b[^>]*\\blang=["']${lang}["']`, "i"), path);
  assert.match(html, /<h1\b[^>]*>/i, path);
  console.log("OK", path);
}

for (const [path, type] of [
  ["/images/home/blade-probe-inspection-360w.webp", "image/webp"],
  ["/catalogs/sureay-complete-product-catalog.pdf", "application/pdf"],
]) {
  const response = await request(path, "HEAD");
  assert.equal(response.headers.get("Content-Type")?.split(";")[0], type, path);
  console.log("OK", path);
}
