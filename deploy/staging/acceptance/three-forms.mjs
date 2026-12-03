// Run from the staging source root with puppeteer installed. Receiver comes only
// from SUREAY_QA_RECIPIENT. A rerun uses the same per-route key and drawing.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(path.resolve("package.json"));
const puppeteer = require("puppeteer");
const target = process.argv[2];
const staging = "https://sureay-staging.idolovexq.workers.dev";
const url = new URL(target === "--live" ? staging : target || "about:blank");
if (url.origin !== staging && !(url.protocol === "http:" && url.hostname === "127.0.0.1")) {
  throw new Error("Specify --live for sureay-staging or an explicit local 127.0.0.1 test origin.");
}
const email = process.env.SUREAY_QA_RECIPIENT?.trim();
if (!email || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
  throw new Error("Set SUREAY_QA_RECIPIENT to the configured staging mailbox.");
}
const routes = [
  { path: "/", slug: "home" },
  { path: "/products/lithium-battery-slitting-knives", slug: "product" },
  { path: "/contact", slug: "contact" },
];
const runKey = "sureay-staging-business-v1";
const filename = "sureay-browser-qa.pdf";
// Generate a small, valid one-page, text-only PDF with deterministic contents.
function pdfFixture() {
  const drawingText = "BT /F1 12 Tf 40 90 Td (Sureay staging form check) Tj ET\n";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 220 130] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + drawingText.length + " >>\nstream\n" + drawingText + "endstream",
  ];
  let pdf = "%PDF-1.4\n";
  const positions = [0];
  for (const [i, object] of objects.entries()) {
    positions.push(pdf.length);
    pdf += (i + 1) + " 0 obj\n" + object + "\nendobj\n";
  }
  const xref = pdf.length;
  pdf += "xref\n0 " + positions.length + "\n0000000000 65535 f \n";
  for (const at of positions.slice(1)) pdf += String(at).padStart(10,"0") + " 00000 n \n";
  pdf += "trailer\n<< /Size " + positions.length + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
  return pdf;
}
const pdf = pdfFixture();
const fixtureDir = await mkdtemp(path.join(tmpdir(), "sureay-form-fixture-"));
let browser;
try {
  await writeFile(path.join(fixtureDir,filename),pdf);
  const browserOptions = process.env.PUPPETEER_EXECUTABLE_PATH
    ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH }
    : await (await import(pathToFileURL(path.resolve("deploy/staging/browser/qa-chromium.mjs")).href)).pinnedBrowserOptions();
  browser = await puppeteer.launch({ headless: true, ...browserOptions, args: [...(browserOptions.args ?? []), "--no-sandbox", "--disable-dev-shm-usage"] });
  for (const route of routes) {
    const page = await browser.newPage();
    const key = runKey + "-" + route.slug;
    const message = "Sureay staging browser acceptance (" + route.slug + ").";
    const contactEndpoint = url.origin + "/api/contact";
    let submitted = false;
    await page.setRequestInterception(true);
    page.on("request", async request => {
      const dest = request.url();
      if (request.method() === "POST") {
        if (submitted || dest !== contactEndpoint || request.headers()["idempotency-key"] !== key) {
          await request.abort();
          return;
        }
        submitted = true;
      } else if (!dest.startsWith(url.origin+"/") && !dest.startsWith("data:") && !dest.startsWith("blob:")) {
        await request.abort(); return;
      }
      await request.continue();
    });
    try {
      const loaded = await page.goto(url.origin + route.path, { waitUntil: "networkidle2", timeout: 60000 });
      assert.equal(loaded?.status(), 200, route.slug+" page did not load");
      assert.equal(new URL(page.url()).pathname,route.path,"Unexpected page redirect");
      const form = 'form[aria-label="Request a quote"]';
      await page.waitForSelector(form);
      await page.type(form+' input[name=firstName]',"Staging");
      await page.type(form+' input[name=lastName]',"Acceptance");
      await page.type(form+' input[name=email]',email);
      await page.type(form+' textarea[name=message]',message);
      const hasAttachment = route.slug === "contact";
      if (hasAttachment) {
        const picker = await page.$(form+" input[type=file]");
        await picker.uploadFile(path.join(fixtureDir,filename));
        await page.waitForFunction(file => document.querySelector('form[aria-label="Request a quote"]').textContent.includes(file), {}, filename);
      }
      // Seed the exact content-based session-storage entry read by the real
      // frontend. Let the real submit handler construct all headers and body.
      await page.$eval(form, async (form, options) => {
        const entries = [...new FormData(form)].filter(([,v])=>typeof v === "string" && v.trim() !== "").map(([k,v])=>[k,v.trim()]);
        const productLabel = [...form.querySelectorAll("p")].find(p=>p.textContent.startsWith("Product:"));
        if (options.product) {
          const productName = productLabel?.textContent.replace(/^Product:\s*/,"").trim();
          if (!productName) throw new Error("Product form has no product name");
          entries.push(["productName",productName]);
        } else if (productLabel) throw new Error("Unexpected product field");
        entries.sort(([a],[b])=>a.localeCompare(b));
        const draft = JSON.stringify([location.pathname,entries,options.hasAttachment ? options.filename : null]);
        const blob = new Blob(options.hasAttachment ? [draft,"\n",options.pdf] : [draft]);
        const digest = new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()));
        const name = "sureay:inquiry:"+Array.from(digest,b=>b.toString(16).padStart(2,"0")).join("");
        sessionStorage.setItem(name,options.key);
      }, { product:route.slug==="product",hasAttachment,filename,pdf,key });
      const started = performance.now();
      const [response] = await Promise.all([
        page.waitForResponse(r=>r.request().method()==="POST" && r.url()===contactEndpoint, {timeout:60000}),
        page.click(form+' button[type=submit]'),
      ]);
      assert.ok(submitted && [200,201].includes(response.status()), route.slug+" POST returned "+response.status());
      const savedMs = Math.round(performance.now() - started);
      const reply = await response.json();
      assert.equal(reply.success,true,route.slug+" inquiry was not saved");
      const id = reply.data?.contactId;
      assert.ok(typeof id === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(id),"Invalid inquiry identifier");
      await page.waitForFunction(()=>[...document.querySelectorAll('[role=status]')].some(e=>e.textContent.includes("Thank you for your inquiry.")));
      console.log("::notice title=Saved staging inquiry::" + route.slug + " returned HTTP " + response.status() + " in " + savedMs + " ms");
    } finally { await page.close(); }
  }
} finally {
  if (browser) await browser.close();
  await rm(fixtureDir,{recursive:true,force:true});
}
