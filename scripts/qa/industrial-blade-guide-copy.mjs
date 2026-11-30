/* global document, HTMLElement, Node */
import { readFile } from "node:fs/promises";

const approvedCopy = new URL(
  "./fixtures/industrial-blade-guide-approved.txt",
  import.meta.url
);

export async function verifyGuideCopy(page) {
  const source = await readFile(approvedCopy, "utf8");
  const expected = source
    .split(/\r?\n/)
    .map((text, index) => ({ text: text.trim(), line: index + 1 }))
    .filter(entry => entry.text);

  const actual = await page.evaluate(() => {
    const article = document.querySelector("main article");
    const titles = document.querySelectorAll("main h1");
    const intro = document.querySelector("main h1 + p");
    if (!article || titles.length !== 1 || !intro) {
      throw new Error(
        "Approved copy requires an article, one H1 and its introduction."
      );
    }

    const lines = [];
    const scrollHintIds = article
      .querySelector("table")
      ?.closest('[role="region"]')
      ?.getAttribute("aria-describedby")
      ?.split(/\s+/);
    const visible = element =>
      element.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      });
    const inline = node => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent;
      if (!(node instanceof HTMLElement) || !visible(node)) return "";
      const text = Array.from(node.childNodes, inline).join("");
      return node.matches("strong, b") ? `**${text}**` : text;
    };
    function collect(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent.trim()) lines.push(node.textContent);
        return;
      }
      if (!(node instanceof HTMLElement) || !visible(node)) return;
      if (node.matches('section[aria-label="Main Products"], img')) return;
      if (node.id && scrollHintIds?.includes(node.id)) return;

      if (/^H[1-6]$/.test(node.tagName)) {
        lines.push(`${"#".repeat(Number(node.tagName[1]))} ${inline(node)}`);
      } else if (node.matches("hr")) {
        lines.push("---");
      } else if (node.matches("tr")) {
        const cells = Array.from(node.cells);
        lines.push(`| ${cells.map(inline).join(" | ")} |`);
        if (
          node.parentElement.matches("thead") &&
          cells.every(cell => cell.matches("th"))
        ) {
          lines.push(`| ${cells.map(() => ":---").join(" | ")} |`);
        }
      } else if (node.matches("li")) {
        const prefix = node.parentElement.matches("ul") ? "* " : "1. ";
        lines.push(prefix + inline(node));
      } else if (node.matches("p")) {
        lines.push(inline(node));
      } else {
        node.childNodes.forEach(collect);
      }
    }

    collect(titles[0]);
    collect(intro);
    article.childNodes.forEach(collect);
    return lines.map(text => text.replace(/\s+/g, " ").trim());
  });

  for (
    let index = 0;
    index < Math.max(expected.length, actual.length);
    index++
  ) {
    const entry = expected[index];
    if (actual[index] !== entry?.text) {
      throw new Error(
        `Guide copy differs at approved source line ${entry?.line ?? "EOF"}.\n` +
          `Expected: ${entry?.text ?? "(end of article)"}\n` +
          `Rendered: ${actual[index] ?? "(end of article)"}`
      );
    }
  }
}
