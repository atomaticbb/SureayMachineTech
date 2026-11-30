import { runInquiryChecks } from "./qa-inquiry-browser.mjs";

await runInquiryChecks("/", ["success", "failure"], "rfq-browser-p0.json");
