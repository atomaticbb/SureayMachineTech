import { runInquiryChecks } from "./qa-inquiry-browser.mjs";

await runInquiryChecks(
  "/contact",
  ["saved-only", "failure", "success"],
  "contact-browser-p0.json"
);
