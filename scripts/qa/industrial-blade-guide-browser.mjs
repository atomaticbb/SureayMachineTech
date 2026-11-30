/* global document, window, location, getComputedStyle, requestAnimationFrame, performance */
import assert from "node:assert/strict";
import { verifyGuideCopy } from "./industrial-blade-guide-copy.mjs";

const guidePath = "/news/top-10-industrial-blade-manufacturers";
const productsSelector = 'article section[aria-label="Main Products"]';
const tableSelector = 'article [data-slot="table-container"]';

async function inspectGuide({
  productsSelector,
  heroWidth,
  logoWidth,
  columns,
}) {
  function check(condition, message) {
    if (!condition) throw new Error(message);
  }

  const shelf = document.querySelector(productsSelector);
  const cards = Array.from(shelf.querySelectorAll("a"));
  const logos = Array.from(document.querySelectorAll("article h3 + img"));
  const hero = document.querySelector('main img[fetchpriority="high"]');
  check(hero, "Missing high-priority hero");
  check(
    logos.length === 10,
    `Expected 10 manufacturer logos, saw ${logos.length}`
  );
  check(cards.length === 6, `Expected 6 product cards, saw ${cards.length}`);

  async function verifyImage(img, label) {
    check(img, `${label}: missing image`);
    const box = img.getBoundingClientRect();
    check(
      box.width &&
        box.height &&
        img.checkVisibility({
          visibilityProperty: true,
          opacityProperty: true,
        }),
      `${label}: hidden image`
    );
    check(
      img.srcset &&
        img.sizes &&
        Number(img.getAttribute("width")) > 0 &&
        Number(img.getAttribute("height")) > 0,
      `${label}: missing responsive markup or dimensions`
    );
    img.scrollIntoView({ block: "center", behavior: "instant" });
    // Scrolling can start a native lazy request on the next layout pass.
    const deadline = performance.now() + 10000;
    do {
      await new Promise(requestAnimationFrame);
    } while (
      (!img.currentSrc || !img.complete) &&
      performance.now() < deadline
    );
    check(img.currentSrc && img.complete, `${label}: image loading timed out`);
    try {
      await img.decode();
    } catch {
      throw new Error(
        `${label}: could not decode ${img.currentSrc || img.src}`
      );
    }
    const src = new URL(img.currentSrc);
    check(
      img.naturalWidth &&
        img.naturalHeight &&
        src.origin === location.origin &&
        src.pathname.endsWith(".webp"),
      `${label}: expected a local WebP, got ${img.currentSrc}`
    );
    return src.pathname;
  }

  const heroFile = await verifyImage(hero, "Hero");
  check(
    heroFile.endsWith(`/circular-knife-assortment-${heroWidth}w.webp`),
    `Wrong hero candidate: ${heroFile}; expected ${heroWidth}w`
  );
  for (const logo of logos) {
    check(logo.alt.trim(), `Missing logo alt text: ${logo.src}`);
    const file = await verifyImage(logo, logo.alt);
    check(
      file.endsWith(`-${logoWidth}w.webp`),
      `${logo.alt}: got ${file}; expected ${logoWidth}w`
    );
  }

  // Use actual positions so a broken layout cannot pass just by declaring a grid.
  const rows = new Map();
  for (const card of cards) {
    const label = card.innerText.trim();
    check(
      label &&
        card.tabIndex >= 0 &&
        card.pathname.startsWith("/products/") &&
        card.origin === location.origin,
      `Invalid product link: ${card.href}`
    );
    card.focus({ preventScroll: true });
    check(
      document.activeElement === card,
      `${label}: product link cannot receive focus`
    );
    await verifyImage(card.querySelector("img"), label);
    const top = Math.round(card.getBoundingClientRect().top + window.scrollY);
    rows.set(top, (rows.get(top) ?? 0) + 1);
  }
  check(
    [...rows.values()].every(count => count === columns),
    `Expected ${columns} product cards per row, saw ${[...rows.values()]}`
  );
  check(
    document.documentElement.scrollWidth <=
      document.documentElement.clientWidth + 1,
    "The page overflows horizontally"
  );
  return heroFile;
}

export async function verifyGuideBrowser(browser, baseUrl) {
  const url = new URL(guidePath, baseUrl);
  for (const device of [
    {
      name: "desktop",
      width: 1440,
      height: 900,
      dpr: 1,
      columns: 3,
      heroWidth: 480,
      logoWidth: 240,
    },
    {
      name: "mobile",
      width: 390,
      height: 844,
      dpr: 2,
      columns: 2,
      heroWidth: 800,
      logoWidth: 480,
    },
  ]) {
    const page = await browser.newPage();
    const errors = [];
    try {
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => {
        if (
          new URL(response.url()).origin === url.origin &&
          response.status() >= 400 &&
          ["script", "stylesheet", "image"].includes(
            response.request().resourceType()
          )
        ) {
          errors.push(`HTTP ${response.status()} ${response.url()}`);
        }
      });
      await page.setRequestInterception(true);
      page.on("request", request => {
        const target = new URL(request.url());
        if (target.origin === url.origin || target.protocol === "data:")
          return request.continue();
        return request.abort();
      });
      await page.setCacheEnabled(false);
      await page.setViewport({
        width: device.width,
        height: device.height,
        deviceScaleFactor: device.dpr,
        isMobile: device.name === "mobile",
        hasTouch: device.name === "mobile",
      });
      const response = await page.goto(url.href, { waitUntil: "networkidle0" });
      assert.equal(response?.status(), 200, "Article HTTP status");
      await page.waitForSelector(productsSelector, { visible: true });
      await verifyGuideCopy(page);
      const hero = await page.evaluate(inspectGuide, {
        ...device,
        productsSelector,
      });
      if (device.name === "mobile") {
        // React attaches the scroll hint when it measures the mobile table.
        // The static desktop snapshot alone cannot satisfy this check.
        const table = await page.$eval(tableSelector, region => ({
          overflow: region.scrollWidth > region.clientWidth,
          scrollable: ["auto", "scroll"].includes(
            getComputedStyle(region).overflowX
          ),
          label: region.getAttribute("aria-label"),
          hint: document
            .getElementById(region.getAttribute("aria-describedby"))
            ?.innerText.trim(),
        }));
        assert(
          table.overflow && table.scrollable && table.label,
          "The mobile comparison table needs a labelled horizontal scroller"
        );
        assert(
          table.hint,
          "The interactive mobile table scroll hint is missing"
        );
        await page.focus(tableSelector);
        await page.keyboard.press("ArrowRight");
        await page.waitForFunction(
          selector => document.querySelector(selector).scrollLeft > 0,
          { timeout: 5000 },
          tableSelector
        );
      }
      assert.deepEqual(errors, [], "Browser errors");
      console.log(
        `[guide] ${device.name} ${device.width}px @${device.dpr}x: ${hero.split("/").pop()}, 10 logos, 6 products in ${device.columns} columns`
      );
    } catch (error) {
      throw new Error(`Buyer’s guide (${device.name}): ${error.message}`, {
        cause: error,
      });
    } finally {
      await page.close();
    }
  }
}
