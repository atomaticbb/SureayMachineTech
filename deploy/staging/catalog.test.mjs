import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { handleCatalogDownload } from "./catalog.mjs";

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("./catalog-schema.sql", import.meta.url), "utf8"));
  t.after(() => db.close());
  const sent = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent.push({ url, options, message: JSON.parse(options.body) });
    return Response.json({ id: "mock-provider-id" });
  });
  function statement(sql, values = []) {
    return {
      bind: (...args) => statement(sql, args),
      run: () => ({ meta: db.prepare(sql).run(...values) }),
    };
  }
  const env = {
    INQUIRY_DB: {
      prepare: statement,
      batch: statements => statements.map(command => command.run()),
    },
    RESEND_API_KEY: "test",
    INQUIRY_FROM: "Sureay <sender@example.invalid>",
    INQUIRY_SALES_RECIPIENTS: "sales@example.invalid",
  };
  async function register(config, email, productId) {
    const request = new Request("https://site.example.invalid/api/catalog-download", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, productId }),
    });
    const tasks = [];
    const response = await handleCatalogDownload(request, config, { waitUntil(job) { tasks.push(job); } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    await Promise.all(tasks);
    return db.prepare("SELECT id,email,product_id FROM staging_catalog_downloads ORDER BY rowid DESC LIMIT 1").get();
  }
  return { env, sent, register };
}

test("production catalog registration notifies both configured sales inboxes once; replies go to the lead", async t => {
  const { env, sent, register } = fixture(t);
  const lead = "buyer+catalog@example.invalid";
  const product = "industrial-blade";
  const config = { ...env, INQUIRY_MAIL_MODE: "production", INQUIRY_REPLY_TO: "support@example.invalid",
    INQUIRY_SALES_RECIPIENTS: "sales@example.invalid, owner@example.invalid, Sales@example.invalid" };
  const row = await register(config, lead, product);
  assert.equal(row.email, lead);
  assert.equal(row.product_id, product);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://api.resend.com/emails");
  assert.equal(sent[0].options.method, "POST");
  assert.equal(sent[0].options.headers["Idempotency-Key"], `catalog-download/${row.id}`);
  assert.deepEqual(sent[0].message, {
    from: env.INQUIRY_FROM,
    to: ["sales@example.invalid", "owner@example.invalid"],
    reply_to: lead,
    subject: `[CATALOG DOWNLOAD] ${lead}`,
    text: `Catalog download lead\nEmail: ${lead}\nProduct: /products/${product}`,
  });
});

test("staging notifies only its configured test inbox, and every valid registration is saved", async t => {
  const { env, sent, register } = fixture(t);
  const other = await register(env, "buyer@example.invalid");
  assert.equal(other.email, "buyer@example.invalid");
  assert.equal(sent.length, 0);
  const match = await register(env, "SALES@example.invalid");
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].message, {
    from: env.INQUIRY_FROM, to: ["sales@example.invalid"],
    subject: "[Sureay staging] Catalog download",
    text: `Catalog download lead\nEmail: ${match.email}`,
  });
  for (const override of [
    { INQUIRY_FROM: "unusable sender" },
    { INQUIRY_SALES_RECIPIENTS: "sales@example.invalid,\nowner@example.invalid" },
    { INQUIRY_MAIL_MODE: "unknown" },
    { RESEND_API_KEY: "" },
  ]) {
    const row = await register({ ...env, ...override }, "sales@example.invalid");
    assert.equal(row.email, "sales@example.invalid");
  }
  assert.equal(sent.length, 1);
});
