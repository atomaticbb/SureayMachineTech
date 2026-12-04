import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { canRetryDelivery, continueDeliveries, deliveryNeedsReview, downloadAttachment, retryDelivery } from "./delivery.mjs";

const mailbox = "staging@example.invalid";
const id = "test-inquiry";
const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

function binding(sqlite) {
  return {
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    prepare(sql) {
      return { bind(...values) {
        const statement = sqlite.prepare(sql);
        return {
          async first(key) {
            const row = statement.get(...values);
            return key ? row?.[key] ?? null : row ?? null;
          },
          async all() { return { results: statement.all(...values) }; },
          async run() { return { meta: statement.run(...values) }; },
        };
      } };
    },
  };
}

function database(t, file) {
  const directory = mkdtempSync(join(tmpdir(), "sureay-delivery-"));
  const path = join(directory, "staging.sqlite");
  let db = new DatabaseSync(path);
  db.exec(schema);
  t.after(() => { db.close(); rmSync(directory, { recursive: true, force: true }); });
  const fields = { email: mailbox, name: "Test buyer", message: "Please quote." };
  db.prepare("INSERT INTO staging_inquiries VALUES (?,?,?,?,?,?,?,unixepoch())")
    .run(id, "test-key", "fixture-hash", JSON.stringify(fields), file ? "测试图纸.pdf" : null,
      file?.length ?? null, file ? hash(file) : null);
  if (file) {
    const insert = db.prepare("INSERT INTO staging_attachment_chunks VALUES (?,?,?)");
    const chunkSize = 384 * 1024;
    for (let start = 0; start < file.length; start += chunkSize) {
      insert.run(id, start / chunkSize, file.subarray(start, start + chunkSize).toString("base64"));
    }
  }
  db.prepare("INSERT INTO staging_deliveries (inquiry_id,kind) VALUES (?,'sales'),(?,'receipt')").run(id, id);
  const fixture = {
    get db() { return db; },
    get env() {
      return { INQUIRY_DB: binding(db), INQUIRY_SALES_RECIPIENTS: mailbox, INQUIRY_FROM: "staging@example.invalid", RESEND_API_KEY: "test" };
    },
    restart() { db.close(); db = new DatabaseSync(path); },
    state(kind) {
      return db.prepare("SELECT * FROM staging_deliveries WHERE inquiry_id=? AND kind=?").get(id, kind);
    },
  };
  return fixture;
}

test("production routes sales and receipts for distinct buyers and replays only the failed message", async t => {
  const pdf = Buffer.from("%PDF-1.7\n%%EOF");
  const f = database(t, pdf);
  const from = "Sureay Machinery <sender@example.invalid>";
  const sales = ["Sales@example.invalid", "owner@example.invalid"];
  const replyTo = "support@example.invalid";
  const env = { ...f.env, INQUIRY_MAIL_MODE: "production", INQUIRY_FROM: from,
    INQUIRY_SALES_RECIPIENTS: `${sales[0]}, ${sales[1]}, sales@EXAMPLE.INVALID`, INQUIRY_REPLY_TO: replyTo };
  const buyers = ["Buyer+Parts@example.invalid", "another@example.invalid"];
  function fields(email) { return { name: "Buyer", email, productName: "Circular knives", message: "Please quote." }; }
  const second = "second-inquiry";
  f.db.prepare("UPDATE staging_inquiries SET fields_json=? WHERE id=?").run(JSON.stringify(fields(buyers[0])), id);
  f.db.prepare("INSERT INTO staging_inquiries(id,submission_key,fingerprint,fields_json) VALUES(?,?,?,?)")
    .run(second, "second-request", "fixture", JSON.stringify(fields(buyers[1])));
  f.db.prepare("INSERT INTO staging_deliveries(inquiry_id,kind) VALUES(?,'sales'),(?,'receipt')").run(second, second);
  const requests = new Map();
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(init.method, "POST");
    assert.equal(init.headers.Authorization, "Bearer test");
    const key = init.headers["Idempotency-Key"];
    if (!requests.has(key)) requests.set(key, []);
    requests.get(key).push(JSON.parse(init.body));
    if (key === `${id}/sales` && requests.get(key).length === 1) return new Response(null, { status: 429 });
    return Response.json({ id: `provider-${key}` });
  });
  await continueDeliveries(env, id);
  await continueDeliveries(env, second);
  assert.equal((await retryDelivery(env, id, "sales")).status, 200);
  await continueDeliveries(env, id);
  await continueDeliveries(env, second);
  assert.equal(requests.size, 4);
  assert.deepEqual(requests.get(`${id}/sales`)[0], requests.get(`${id}/sales`)[1]);
  for (const [index, inquiryId] of [id, second].entries()) {
    const buyer = buyers[index];
    const notifications = requests.get(`${inquiryId}/sales`);
    assert.equal(notifications.length, index === 0 ? 2 : 1);
    assert.deepEqual(notifications[0], {
      from, to: sales, reply_to: buyer, subject: `New website inquiry · Sureay Machinery · ${inquiryId}`,
      text: `Reference: ${inquiryId}\nName: Buyer\nEmail: ${buyer}\nProduct: Circular knives\n\nCustomer message\nPlease quote.`,
      ...(index === 0 ? { attachments: [{ filename: "测试图纸.pdf", content: pdf.toString("base64") }] } : {}),
    });
    assert.deepEqual(requests.get(`${inquiryId}/receipt`), [{
      from, to: [buyer], reply_to: replyTo, subject: `Sureay Machinery received your inquiry · ${inquiryId}`,
      text: `Thank you for contacting Sureay Machinery. We received your inquiry and will review your requirements.\n\nReference: ${inquiryId}\n\nYou can reply to this email to share more details with our sales team.`,
    }]);
  }
});

test("staging preserves the exact original payload for both provider keys", async t => {
  const f = database(t);
  const captured = new Map();
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const key = init.headers["Idempotency-Key"];
    captured.set(key, JSON.parse(init.body));
    return Response.json({ id: "accepted-" + key });
  });
  const env = { ...f.env, INQUIRY_SALES_RECIPIENTS: mailbox.toUpperCase() };
  await continueDeliveries(env, id);
  assert.deepEqual(captured.get(`${id}/sales`), {
    from: env.INQUIRY_FROM, to: [mailbox], subject: `[Sureay staging] New inquiry ${id}`,
    text: `email: ${mailbox}\nname: Test buyer\nmessage: Please quote.`,
  });
  assert.deepEqual(captured.get(`${id}/receipt`), {
    from: env.INQUIRY_FROM, to: [mailbox], subject: `[Sureay staging] Inquiry received ${id}`,
    text: `We received your test inquiry. Reference: ${id}`,
  });
});

test("unsafe settings and mailbox values leave queued deliveries untouched", async t => {
  const f = database(t);
  const outbound = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected call"); });
  const valid = { ...f.env, INQUIRY_MAIL_MODE: "production",
    INQUIRY_SALES_RECIPIENTS: "sales@example.invalid,ops@example.invalid", INQUIRY_REPLY_TO: "support@example.invalid" };
  for (const override of [
    { INQUIRY_MAIL_MODE: "unknown" }, { INQUIRY_MAIL_MODE: "staging" },
    { INQUIRY_SALES_RECIPIENTS: "" }, { INQUIRY_SALES_RECIPIENTS: "a@example.invalid," },
    { INQUIRY_SALES_RECIPIENTS: "sales@example.invalid,\r\nops@example.invalid" },
    { INQUIRY_REPLY_TO: "a@example.invalid,b@example.invalid" }, { INQUIRY_REPLY_TO: undefined },
    { INQUIRY_FROM: "sales@example.invalid\n" }, { INQUIRY_FROM: "a@example.invalid,b@example.invalid" },
  ]) {
    const env = { ...valid, ...override };
    assert.equal((await retryDelivery(env, id, "sales")).status, 503);
    assert.equal((await retryDelivery(env, id, "receipt")).status, 503);
  }
  f.db.prepare("UPDATE staging_inquiries SET fields_json=? WHERE id=?")
    .run(JSON.stringify({ email: "customer@example.invalid\nanother@example.invalid" }), id);
  assert.equal((await retryDelivery(valid, id, "sales")).status, 503);
  assert.equal((await retryDelivery(valid, id, "receipt")).status, 503);
  assert.equal(f.state("sales").state, "pending");
  assert.equal(f.state("receipt").state, "pending");
  assert.equal(outbound.mock.callCount(), 0);
});

test("after restart a multi-chunk attachment is downloadable and only an unaccepted sales email is retried", async t => {
  const pdf = Buffer.alloc(2 * 384 * 1024 + 17, 32);
  pdf.write("%PDF-1.7\n");
  pdf.write("\n%%EOF\n", pdf.length - 7);
  const fixture = database(t, pdf);
  const messages = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://api.resend.com/emails");
    const body = JSON.parse(init.body);
    messages.push({ key: init.headers["Idempotency-Key"], body });
    if (messages.length === 1) return new Response("invalid sender", { status: 422 });
    return Response.json({ id: `test-${messages.length}` });
  });
  const first = await retryDelivery(fixture.env, id, "sales");
  assert.equal(first.status, 502);
  assert.equal(fixture.state("sales").first_attempt_at, null);
  await retryDelivery(fixture.env, id, "receipt");
  fixture.restart();
  const retrieved = await downloadAttachment(fixture.env, id);
  assert.equal(retrieved.status, 200);
  assert.match(retrieved.headers.get("Content-Disposition"), /filename\*=UTF-8''%E6/);
  assert.equal(hash(Buffer.from(await retrieved.arrayBuffer())), hash(pdf));
  await continueDeliveries(fixture.env, id);
  await continueDeliveries(fixture.env, id);
  assert.deepEqual(messages.map(m => m.key), [`${id}/sales`, `${id}/receipt`, `${id}/sales`]);
  assert.deepEqual(messages[0].body, messages[2].body);
  assert.deepEqual(messages[2].body.to, [mailbox]);
  assert.equal(messages[1].body.attachments, undefined);
  assert.equal(hash(Buffer.from(messages[2].body.attachments[0].content, "base64")), hash(pdf));
  assert.equal(fixture.state("sales").state, "accepted");
  assert.equal(fixture.state("receipt").state, "accepted");

  fixture.db.prepare("UPDATE staging_attachment_chunks SET body_base64='AAAA' WHERE seq=0").run();
  assert.equal((await downloadAttachment(fixture.env, id)).status, 409);
  fixture.db.prepare("UPDATE staging_deliveries SET state='pending' WHERE kind='sales'").run();
  assert.equal((await retryDelivery(fixture.env, id, "sales")).status, 409);
  assert.equal(messages.length, 3);
});

test("lease, provider key, and expiry protect a message with an unknown outcome", async t => {
  const f = database(t);
  let release;
  let started;
  const paused = new Promise(resolve => { release = resolve; });
  const inFlight = new Promise(resolve => { started = resolve; });
  const keys = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    keys.push(init.headers["Idempotency-Key"]);
    started();
    await paused;
    throw new Error("lost provider acknowledgement");
  });
  const first = retryDelivery(f.env, id, "sales");
  await inFlight;
  const concurrent = await retryDelivery(f.env, id, "sales");
  assert.equal((await concurrent.json()).status, "in_progress");
  assert.equal(keys.length, 1);
  release();
  assert.equal((await (await first).json()).status, "failed");
  assert.ok(f.state("sales").first_attempt_at);
  assert.equal(deliveryNeedsReview({ ...f.state("sales"), now: Math.floor(Date.now() / 1000) }), false);
  const next = await retryDelivery(f.env, id, "sales");
  assert.equal((await next.json()).status, "failed");
  assert.deepEqual(keys, [`${id}/sales`, `${id}/sales`]);

  f.db.exec("UPDATE staging_deliveries SET first_attempt_at=unixepoch()-86400 WHERE kind='sales'");
  const old = await retryDelivery(f.env, id, "sales");
  assert.equal(old.status, 409);
  assert.equal((await old.json()).status, "needs_review");
  assert.equal(keys.length, 2);
  const age = f.db.prepare("SELECT *,unixepoch() AS now FROM staging_deliveries WHERE kind='sales'").get();
  assert.equal(canRetryDelivery(age, f.env, true), false);
  assert.equal(deliveryNeedsReview(age), true);
});

test("legacy JSON posts validate through the inquiry handler and replay across form formats", async t => {
  const { default: worker } = await import("./worker.mjs");
  const f = database(t);
  let allowed = true;
  let calls = 0;
  const env = {
    ...f.env, RESEND_API_KEY: "",
    INQUIRY_RATE_LIMIT: { limit: async () => { calls++; return { success: allowed }; } },
  };
  async function post(body, type = "application/json; charset=utf-8") {
    const headers = new Headers({ "Idempotency-Key": "legacy-json-request" });
    if (type) headers.set("Content-Type", type);
    const request = new Request("https://staging.example.invalid/api/contact", { method: "POST", headers, body });
    const tasks = [];
    const response = await worker.fetch(request, env, { waitUntil(promise) { tasks.push(promise); } });
    await Promise.all(tasks);
    return response;
  }
  const fields = { email: mailbox, name: " Buyer ", message: " Please quote. " };
  for (const body of ["{", "null", "[]", JSON.stringify({ ...fields, name: 7 }),
    JSON.stringify({ ...fields, attachment: "report.pdf" }), JSON.stringify({ ...fields, email: "" })]) {
    assert.equal((await post(body)).status, 400);
  }
  const storedCount = () => f.db.prepare("SELECT count(*) AS n FROM staging_inquiries WHERE submission_key='legacy-json-request'").get().n;
  assert.equal(storedCount(), 0);
  const valid = await post(JSON.stringify(fields));
  assert.equal(valid.status, 201);
  const { contactId } = (await valid.json()).data;
  const saved = f.db.prepare("SELECT fields_json,attachment_name FROM staging_inquiries WHERE id=?").get(contactId);
  assert.equal(JSON.parse(saved.fields_json).name, "Buyer");
  assert.equal(saved.attachment_name, null);
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  const replay = await post(form, null);
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).data.contactId, contactId);
  assert.equal((await post(JSON.stringify({ ...fields, message: "Another inquiry" }))).status, 409);
  allowed = false;
  assert.equal((await post(JSON.stringify(fields))).status, 429);
  assert.equal(calls, 10);
  assert.equal(storedCount(), 1);
});

test("a stale completion cannot overwrite the result owned by a newer claim", async t => {
  const f = database(t);
  t.mock.method(globalThis, "fetch", async () => {
    f.db.exec("UPDATE staging_deliveries SET attempted_at=attempted_at+5 WHERE kind='sales'");
    return Response.json({ id: "old-provider-id" });
  });
  const result = await retryDelivery(f.env, id, "sales");
  assert.equal((await result.json()).status, "in_progress");
  assert.equal(f.state("sales").state, "sending");
  assert.equal(f.state("sales").provider_id, null);
});

test("unconfigured, unauthorised-recipient, and archive-only records never call the provider", async t => {
  const f = database(t);
  const outbound = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected call"); });
  assert.equal((await retryDelivery({ ...f.env, RESEND_API_KEY: "" }, id, "sales")).status, 503);
  assert.equal((await retryDelivery({ ...f.env, INQUIRY_SALES_RECIPIENTS: "other@example.invalid" }, id, "receipt")).status, 503);
  f.db.exec("DELETE FROM staging_deliveries");
  assert.equal((await retryDelivery(f.env, id, "sales")).status, 404);
  assert.equal((await downloadAttachment(f.env, id)).status, 404);
  assert.equal(outbound.mock.callCount(), 0);
});

test("contact intake permits customer addresses in production and restricts staging to its test mailbox", async t => {
  const { default: worker } = await import("./worker.mjs");
  const fixture = database(t);
  const env = {
    ...fixture.env, RESEND_API_KEY: "",
    INQUIRY_RATE_LIMIT: { limit: async () => ({ success: true }) },
  };
  const production = {
    INQUIRY_MAIL_MODE: "production",
    INQUIRY_SALES_RECIPIENTS: "sales@example.invalid,owner@example.invalid",
    INQUIRY_REPLY_TO: "sales@example.invalid",
  };
  const customer = "purchasing@example.invalid";
  const tasks = [];
  async function submit(overrides, email, multipart = false) {
    const fields = { email, firstName: "Test", lastName: "Buyer", message: "Please quote." };
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    const request = new Request("https://site.example.invalid/api/contact", {
      method: "POST",
      headers: multipart ? {} : { "Content-Type": "application/json" },
      body: multipart ? form : JSON.stringify(fields),
    });
    return worker.fetch(request, { ...env, ...overrides }, {
      waitUntil(task) { tasks.push(task); },
    });
  }

  assert.equal((await submit({}, customer)).status, 403);
  assert.equal((await submit({ INQUIRY_MAIL_MODE: "staging" }, customer, true)).status, 403);
  assert.equal((await submit({ INQUIRY_MAIL_MODE: "prod" }, mailbox)).status, 503);
  assert.equal((await submit({ INQUIRY_SALES_RECIPIENTS: production.INQUIRY_SALES_RECIPIENTS }, mailbox)).status, 503);
  assert.equal((await submit({ ...production, INQUIRY_REPLY_TO: "" }, customer)).status, 503);
  assert.equal((await submit({ ...production, INQUIRY_SALES_RECIPIENTS: "sales@example.invalid,oops" }, customer)).status, 503);
  assert.equal((await submit(production, "invalid")).status, 400);
  assert.equal(tasks.length, 0);

  assert.equal((await submit({}, mailbox.toUpperCase())).status, 201);
  for (const multipart of [true, false]) {
    const response = await submit(production, customer, multipart);
    assert.equal(response.status, 201);
    const { contactId } = (await response.json()).data;
    const stored = fixture.db.prepare("SELECT fields_json FROM staging_inquiries WHERE id=?").get(contactId);
    assert.equal(JSON.parse(stored.fields_json).email, customer);
    const jobs = fixture.db.prepare("SELECT kind FROM staging_deliveries WHERE inquiry_id=? ORDER BY kind").all(contactId);
    assert.deepEqual(jobs.map(row => row.kind), ["receipt", "sales"]);
  }
  await Promise.all(tasks);
  assert.equal(fixture.db.prepare("SELECT count(*) AS n FROM staging_inquiries").get().n, 4);
});
