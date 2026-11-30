/* global Event, EventTarget */
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GA_MEASUREMENT_ID, gtagEvent, pageview, trackLead } from "./gtag";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const bootstrap = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g))
  .map(match => match[1])
  .find(script => script.includes("googletagmanager.com/gtag/js"))!;

function openPage(hostname: string, productionBuild: boolean) {
  const win = Object.assign(new EventTarget(), {
    location: { hostname },
    gtag: vi.fn(),
    setTimeout: (fn: () => void) => fn(),
    dataLayer: undefined as IArguments[] | undefined,
  });
  const appendChild = vi.fn();
  const document = { createElement: () => ({}), head: { appendChild } };
  const localStorage = { getItem: () => "granted" };
  vi.stubGlobal("window", win);
  vi.stubGlobal("localStorage", localStorage);
  const load = () =>
    runInNewContext(
      bootstrap.replace("%SUREAY_PRODUCTION_BUILD%", String(productionBuild)),
      {
        window: win,
        document,
        localStorage,
      }
    );
  load();
  return { win, appendChild, load };
}

afterEach(() => vi.unstubAllGlobals());

describe("production Google tag isolation", () => {
  it.each([
    ["sureay.com", false],
    ["localhost", false],
    ["localhost", true],
    ["127.0.0.1", true],
    ["[::1]", true],
    ["192.168.1.10", true],
    ["preview.sureay.pages.dev", true],
    ["staging.sureay.com", true],
    ["www.sureay.com", true],
    ["sureay.com.example.org", true],
  ] as const)("blocks %s with production build %s", (host, production) => {
    const { win, appendChild } = openPage(host, production);
    win.dispatchEvent(new Event("load"));
    win.dispatchEvent(new Event("pointerdown"));
    pageview("https://" + host + "/products", "Product");
    for (const name of [
      "whatsapp_click",
      "email_click",
      "quote_click",
      "rfq_button_click",
      "form_start",
    ]) {
      gtagEvent(name);
    }
    trackLead({ email: "qa@example.com" });
    expect(appendChild).not.toHaveBeenCalled();
    expect(win.dataLayer).toBeUndefined();
    expect(win.gtag).not.toHaveBeenCalled();
  });

  it("initializes once and keeps consent, destinations and event order", () => {
    const { win, appendChild, load } = openPage("sureay.com", true);
    load();
    win.dispatchEvent(new Event("pointerdown"));
    win.dispatchEvent(new Event("load"));
    pageview("https://sureay.com/products", "Product");
    gtagEvent("whatsapp_click");
    trackLead({ email: "qa@example.com" });
    expect(appendChild).toHaveBeenCalledTimes(1);
    expect(appendChild).toHaveBeenCalledWith({
      async: true,
      src: "https://www.googletagmanager.com/gtag/js?id=" + GA_MEASUREMENT_ID,
    });
    const commands = win.dataLayer!.map(row => Array.from(row));
    expect(commands.map(([command, target]) => [command, target])).toEqual([
      ["js", expect.anything()],
      ["consent", "default"],
      ["consent", "update"],
      ["config", GA_MEASUREMENT_ID],
      ["config", "AW-18173346329"],
      ["event", "page_view"],
      ["event", "whatsapp_click"],
      ["set", "user_data"],
      ["event", "generate_lead"],
      ["set", "user_data"],
    ]);
    expect(commands[3][2]).toEqual({ send_page_view: false });
  });
});
