/* global document, Node */
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer";
import sharp from "sharp";
import { getBladeById } from "../../client/src/data/blades.ts";
import { industrialBladeManufacturersArticle as guide } from "../../client/src/data/industrialBladeManufacturersArticle.ts";
import { createApp } from "../../server/app.ts";
import { verifyGuideBrowser } from "./industrial-blade-guide-browser.mjs";
import { verifyGuideCopy } from "./industrial-blade-guide-copy.mjs";

const dist = path.resolve("dist/public");
const route = "/news/top-10-industrial-blade-manufacturers";
const origin = "https://sureay.com";
const logoKeys = [
  "tkm",
  "dienes",
  "baucor",
  "sureay",
  "ace",
  "lutz",
  "toyo",
  "kamadur",
  "york",
  "kadant",
];
const editorialLinks = [
  ["Sureay Machinery", "/about"],
  ["Slitter Blades:", "/categories/slitter-knives"],
  ["Tissue Log Saw Blades:", "/products/tissue-log-saw-blades"],
  ["Paper Replacement Blades:", "/products/paper-cutting-blades"],
  ["Non-standard blades", "/custom"],
  ["granulator knives", "/products/granulator-blades"],
];

async function checkImages(images) {
  for (const image of images) {
    assert.ok(
      image.width && image.height && image.sizes && image.srcset,
      `Responsive attributes missing on ${image.src}`
    );
    const candidates = new Map();
    const imageStem = image.src.replace(/(?:-\d+w)?\.webp$/, "");
    for (const candidate of image.srcset.split(",")) {
      const match = candidate.trim().match(/^(\/images\/\S+\.webp)\s+(\d+)w$/);
      assert.ok(match, `Invalid WebP srcset candidate: ${candidate}`);
      const [, src, width] = match;
      assert.equal(
        src.replace(/(?:-\d+w)?\.webp$/, ""),
        imageStem,
        `Wrong image in srcset: ${src} for ${image.src}`
      );
      const asset = await sharp(path.join(dist, src)).metadata();
      assert.equal(asset.format, "webp", src);
      assert.equal(
        asset.width,
        Number(width),
        `Incorrect srcset width: ${src}`
      );
      candidates.set(src, asset);
    }
    assert.ok(candidates.size >= 2, `Missing width variants: ${image.src}`);
    const fallback = candidates.get(image.src);
    assert.ok(fallback, `Fallback missing from srcset: ${image.src}`);
    assert.equal(fallback.width, image.width, `Intrinsic width: ${image.src}`);
    assert.equal(
      fallback.height,
      image.height,
      `Intrinsic height: ${image.src}`
    );
  }
}

async function verifyNewsCard(page, base) {
  const selector = `main a[href="${route}"] img`;
  await page.goto(base + "/news", { waitUntil: "domcontentloaded" });
  if (!(await page.$(selector))) {
    // A new post may push the guide onto a later page of the archive.
    await page.setJavaScriptEnabled(true);
    await page.reload({ waitUntil: "networkidle0" });
    const current = 'nav[aria-label="Pagination"] [aria-current="page"]';
    const next = 'button[aria-label="Next page"]:enabled';
    while (!(await page.$(selector)) && (await page.$(next))) {
      const n = await page.$eval(current, el => Number(el.textContent));
      await page.click(next);
      await page.waitForFunction(
        (sel, n) => Number(document.querySelector(sel)?.textContent) === n + 1,
        {},
        current,
        n
      );
    }
  }
  assert.ok(await page.$(selector), "Article missing from the News archive");
  assert.equal(
    await page.$eval(selector, img => img.getAttribute("src")),
    guide.image,
    "News listing cover"
  );
}

async function verifyPrerender(browser, base) {
  const page = await browser.newPage();
  try {
    await page.setJavaScriptEnabled(false);
    // Read the served HTML and local styles without contacting analytics or CDNs.
    await page.setRequestInterception(true);
    page.on("request", request => {
      if (new URL(request.url()).origin === base) void request.continue();
      else void request.abort();
    });
    const response = await page.goto(base + route, { waitUntil: "load" });
    assert.equal(response?.status(), 200, route);
    assert.equal(response.url(), base + route, "The article URL redirected");
    await verifyGuideCopy(page);
    const data = await page.evaluate(() => {
      const article = document.querySelector("article");
      const shelf = article.querySelector(
        'section[aria-label="Main Products"]'
      );
      const hero = document.querySelector("main img[fetchpriority=high]");
      if (!shelf || !hero)
        throw new Error(
          "Missing Main Products or article hero in prerendered HTML"
        );
      const logos = [...article.querySelectorAll("h3")].map(
        h => h.nextElementSibling
      );
      const cards = [...shelf.querySelectorAll("a[href]")];
      const json = [
        ...document.querySelectorAll('script[type="application/ld+json"]'),
      ].map(s => JSON.parse(s.textContent));
      return {
        title: document.title,
        heading: document.querySelector("main h1").textContent.trim(),
        canonical: document.querySelector("link[rel=canonical]")?.href,
        ogImage: document.querySelector('meta[property="og:image"]')?.content,
        schema: json.filter(item => item["@type"] === "Article"),
        logos: logos.map(img => img.getAttribute("src")),
        images: [hero, ...logos, ...cards.map(a => a.querySelector("img"))].map(
          img => ({
            src: img.getAttribute("src"),
            width: Number(img.getAttribute("width")),
            height: Number(img.getAttribute("height")),
            sizes: img.sizes,
            srcset: img.srcset,
          })
        ),
        shelfHeading: [...article.querySelectorAll("h3")]
          .filter(
            h =>
              h.compareDocumentPosition(shelf) &
              Node.DOCUMENT_POSITION_FOLLOWING
          )
          .at(-1)?.textContent,
        links: [...article.querySelectorAll("a[href]")]
          .filter(a => !shelf.contains(a))
          .map(a => [a.textContent.trim(), a.getAttribute("href")]),
        cards: cards.map(a => [
          a.textContent.trim(),
          a.getAttribute("href"),
          a.querySelector("img").getAttribute("src"),
        ]),
      };
    });
    assert.equal(
      data.title,
      data.heading,
      "SEO title differs from the approved H1"
    );
    assert.equal(data.canonical, origin + route);
    assert.equal(
      data.images[0].src,
      guide.image,
      "Unexpected prerendered hero"
    );
    assert.equal(
      data.ogImage,
      origin + guide.image,
      "Social preview uses a different hero"
    );
    assert.equal(data.schema.length, 1, "Expected one Article JSON-LD record");
    assert.equal(
      data.schema[0].headline,
      data.heading,
      "Incorrect Article headline"
    );
    assert.equal(
      [data.schema[0].image].flat()[0],
      data.ogImage,
      "Article JSON-LD hero mismatch"
    );
    assert.deepEqual(
      data.logos,
      logoKeys.map(
        key =>
          `/images/news/industrial-blade-manufacturers/logos/${key}-240w.webp`
      ),
      "Manufacturer/logo order"
    );
    assert.match(
      data.shelfHeading ?? "",
      /^4\. Sureay Machinery/,
      "Main Products is outside the Sureay profile"
    );
    assert.equal(
      new Set(guide.relatedProductIds).size,
      6,
      "Expected six distinct recommended products"
    );
    const products = guide.relatedProductIds.map(id => {
      const product = getBladeById(id);
      assert.ok(product, `Unknown catalog product: ${id}`);
      return [product.name, product.link, product.image];
    });
    assert.deepEqual(
      data.cards,
      products,
      "Recommendation links, photos or names differ from the catalog"
    );
    for (const [label, href] of editorialLinks) {
      assert.ok(
        data.links.some(([name, link]) => name === label && link === href),
        `Missing editorial link: ${label} → ${href}`
      );
    }
    await checkImages(data.images);
    for (const href of new Set(
      [...editorialLinks, ...products].map(entry => entry[1])
    )) {
      const destination = await page.goto(base + href, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(destination?.status(), 200, href);
      assert.equal(destination.url(), base + href, `Redirected link: ${href}`);
      assert.equal(
        await page.$eval("link[rel=canonical]", link => link.href),
        origin + href,
        `Incorrect destination: ${href}`
      );
    }
    await verifyNewsCard(page, base);
    const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
    assert.ok(
      sitemap.includes(`<loc>${origin}${route}</loc>`),
      "Article missing from built sitemap"
    );
  } finally {
    await page.close();
  }
}

await readFile(path.join(dist, route, "index.html"));
const server = createApp({ staticPath: dist }).listen(0, "127.0.0.1");
await once(server, "listening");
// The production hotlink middleware permits localhost as an image referrer.
const base = `http://localhost:${server.address().port}`;
try {
  const browser = await puppeteer.launch({
    headless: true,
    pipe: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--no-proxy-server",
    ],
  });
  try {
    await verifyPrerender(browser, base);
    await verifyGuideBrowser(browser, base);
    console.log(
      "[blade guide] Approved copy, manufacturer logos, product recommendations, links, SEO and responsive media passed."
    );
  } finally {
    await browser.close();
  }
} finally {
  await new Promise((resolve, reject) =>
    server.close(err => (err ? reject(err) : resolve()))
  );
}
