// Check the online staging download registration once.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";

const origin = "https://sureay-staging.idolovexq.workers.dev";
const productId = "wood-chipper-blades";
const email = "qa-handbook-stage2-20261203@example.invalid";
const checkpoint = new URL("./.sureay-handbook-stage2-20261203.attempt", import.meta.url);

async function request(path, status, options = {}) {
  const res = await fetch(origin + path, { redirect: "error", signal: AbortSignal.timeout(45000), ...options });
  assert.equal(res.status, status, path + " returned " + res.status);
  return res;
}

const me = await (await request("/api/auth/me", 200)).json();
assert.equal(me.authenticated, false);
await request("/api/admin/contacts", 401);
const html = await (await request("/products/" + productId, 200)).text();
assert.match(html, /Download Catalog \(PDF\)/i);

// This gate has no application idempotency key. Do not submit a second registration
// after an ambiguous response. Inspect D1 if this checkpoint already exists.
await writeFile(checkpoint, JSON.stringify({ origin, email, productId, startedAt: new Date().toISOString() }) + "\n", {
  flag: "wx", mode: 0o600,
});
const result = await (await request("/api/catalog-download", 200, {
  method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
  body: JSON.stringify({ email, productId }),
})).json();
assert.deepEqual(result, { success: true });

const download = await request("/catalogs/sureay-complete-product-catalog.pdf", 200);
assert.match(download.headers.get("content-type") ?? "", /^application\/pdf\b/i);
const pdf = Buffer.from(await download.arrayBuffer());
assert.ok(pdf.subarray(0, 5).equals(Buffer.from("%PDF-")));
assert.ok(pdf.subarray(-2048).includes(Buffer.from("%%EOF")));
console.log(JSON.stringify({ origin, authenticated: false, unauthenticatedContacts: 401, registration: result,
  productId, pdfBytes: pdf.length, pdfSha256: createHash("sha256").update(pdf).digest("hex") }, null, 2));
console.log("::notice title=Verified staging handbook::One registration succeeded. PDF contains " + pdf.length + " bytes. Unauthenticated admin returned 401.");
