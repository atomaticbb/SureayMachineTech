/* global document, window, localStorage */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer";

/** Exercise the English inquiry form with a simulated /api/contact response. */
export async function verifyInquiryForm(page, mode, expectedLeads) {
  const form = 'form[aria-label="Request a quote"]';
  await page.waitForSelector(form);
  await page.type(form + ' [name="firstName"]', "Sureay");
  await page.type(form + ' [name="lastName"]', "QA");
  await page.type(form + ' [name="email"]', "qa@example.com");
  await page.type(form + ' [name="message"]', "QA simulated inquiry");
  await page.$eval(form, element => {
    element.requestSubmit();
    element.requestSubmit();
  });

  const failure = mode === "failure";
  const expectedText = failure
    ? "QA server error"
    : mode === "saved-only"
      ? "Your inquiry has been saved"
      : "Thank you for your inquiry";
  const message = await page.waitForFunction(
    (selector, text) =>
      Array.from(document.querySelectorAll(selector))
        .map(node => node.textContent)
        .find(content => content?.includes(text)),
    { timeout: 10000 },
    failure ? form + ' [role="alert"]' : '[role="status"]',
    expectedText
  );
  const events = await page.evaluate(
    () =>
      (window.dataLayer ?? []).filter(
        row => row[0] === "event" && row[1] === "generate_lead"
      ).length
  );
  return {
    mode,
    toast: await message.jsonValue(),
    events,
    pass: events === expectedLeads,
  };
}

export async function runInquiryChecks(route, modes, filename) {
  const base = new URL(process.env.QA_BASE || "http://127.0.0.1:5173");
  const browser = await puppeteer.launch({ headless: "shell", pipe: true });
  const results = [];
  try {
    for (const mode of modes) {
      const page = await browser.newPage();
      let requests = 0;
      await page.evaluateOnNewDocument(() =>
        localStorage.setItem("sureay_cookie_v2", "denied")
      );
      await page.setRequestInterception(true);
      page.on("request", request => {
        const url = new URL(request.url());
        if (url.origin !== base.origin) return request.abort();
        if (url.pathname !== "/api/contact") return request.continue();
        requests++;
        return request.respond({
          status: mode === "failure" ? 500 : 200,
          contentType: "application/json",
          body: JSON.stringify({
            success: mode !== "failure",
            message: mode === "failure" ? "QA server error" : "OK",
            data: { emailSent: mode === "success" },
          }),
        });
      });
      await page.goto(new URL(route, base).href, { waitUntil: "networkidle2" });
      const expected =
        base.hostname === "sureay.com" && mode !== "failure" ? 1 : 0;
      const result = await verifyInquiryForm(page, mode, expected);
      results.push({
        ...result,
        requests,
        pass: requests === 1 && result.pass,
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }

  const dir = "qa-results/full-qa";
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
  if (results.some(result => !result.pass)) process.exitCode = 1;
}
