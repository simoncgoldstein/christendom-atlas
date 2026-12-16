import { preview } from "astro";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = (process.env.BASE_PATH || "/christendom-atlas/").replace(
  /\/?$/,
  "/",
);
const server = await preview({ server: { host: "127.0.0.1", port: 4378 } });
const origin = "http://127.0.0.1:4378" + base;
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
});
const p = await b.newPage({
  permissions: ["geolocation"],
  geolocation: { latitude: 38.03, longitude: -78.48 },
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("response", (r) => {
  if (r.url().startsWith(origin) && r.status() >= 400) errors.push(r.url());
});
// Exercise offline fallback without requesting public tiles in CI.
await p.route("https://tile.openstreetmap.org/**", (r) => r.abort());
p.setDefaultTimeout(5000);
const churches = JSON.parse(fs.readFileSync("dist/churches.json"));
const exact = churches.find((c) => c.point?.exact),
  area = churches.find((c) => c.point && !c.point.exact),
  absent = churches.find((c) => !c.point);
async function go(path) {
  await p.goto(origin + path, { waitUntil: "domcontentloaded" });
  if (await p.locator("#count").count())
    await p.waitForFunction(() =>
      document.querySelector("#count").textContent.includes("result"),
    );
  await p.evaluate(() => document.fonts.ready);
}
async function audit(path, width) {
  await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = await p.evaluate(async () =>
    (
      await window.axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    ).violations.map((v) => [
      v.id,
      v.nodes[0].target,
      v.nodes[0].failureSummary,
    ]),
  );
  if (violations.length) errors.push([path, width, violations]);
}
try {
  let layouts = 0;
  for (const width of [375, 768, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    for (const path of [
      "",
      "churches/",
      "map/",
      "people/",
      "institutions/",
      "denominations/",
      "publications/",
      "search/?q=Wilson",
      exact.path,
      area.path,
      absent.path,
      "people/douglas-wilson/",
      "institutions/canon-press/",
      "about/",
      "corrections/",
      "credits/",
    ]) {
      await go(path);
      if (path === "map/") {
        if (width <= 900) await p.click("#toggle");
        await p.waitForSelector(".cluster");
        await p.waitForSelector(".leaflet-boundaries-pane path", {
          state: "attached",
        });
        await p.click("#extent");
        assert.match(await p.innerText("#count"), /382 results · 379 mapped/);
      }
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        path,
      );
      layouts++;
      if (
        (width === 1440 && path !== "credits/") ||
        (width === 375 && ["", "churches/", "map/", exact.path].includes(path))
      )
        await audit(path, width);
      if (path === exact.path)
        assert.equal(
          await p.locator('[href*="google.com/maps/dir"]').count(),
          1,
        );
      if (path === area.path || path === absent.path)
        assert.equal(
          await p.locator('[href*="google.com/maps/dir"]').count(),
          0,
        );
      if (path === "map/" && width <= 900) {
        await p.click("#toggle");
        assert(await p.locator("#results").isVisible());
      }
    }
  }
  await go("");
  await p.keyboard.press("Tab");
  assert(await p.locator(".skip:focus").count());
  await p.keyboard.press("Enter");
  assert(await p.locator("main:focus").count());
  await p.fill("input", "Douglas Wilson");
  await p.press("input", "Enter");
  await p.waitForSelector('a[href$="/people/douglas-wilson/"]');
  await go("churches/");
  await p.click("#pager button:last-of-type");
  assert(p.url().includes("page=2"));
  await p.selectOption("select[name=state]", "VA");
  const count = churches.filter((c) => c.filters.state.includes("VA")).length;
  assert.equal(await p.innerText("#count"), count + " results");
  await p.click("#switch");
  await p.waitForSelector(".leaflet-marker-icon");
  assert(p.url().includes("state=VA"));
  assert.match(
    await p.innerText("#count"),
    new RegExp("^" + count + " results"),
  );
  await p.click("button[type=reset]");
  await p.waitForSelector(".cluster");
  await p.click("#extent");
  await p.locator('.cluster[tabindex="0"]').first().click();
  await p.click("#locate");
  await p.waitForFunction(() =>
    document.getElementById("notice").textContent.includes("Centered"),
  );
  await p.fill("input", exact.name);
  await p.press("input", "Enter");
  await p.locator(".pin").first().focus();
  await p.keyboard.press("Enter");
  await p.waitForSelector(".leaflet-popup a");
  assert(
    (await p.locator(".leaflet-popup a").first().getAttribute("href")).includes(
      "/churches/",
    ),
  );
  await go("churches/?q=Mark+Brians");
  assert(await p.locator('h3 a[href$="' + exact.path + '"]').count());
  await p.fill("input", "zxq987654321");
  await p.press("input", "Enter");
  assert.equal(await p.innerText("#count"), "0 results");
  await p.click("button[type=reset]");
  await p.click("#view");
  assert(await p.locator(".compact").count());
  await p.click("summary");
  await p.selectOption("[name=country]", "CA");
  await p.reload();
  await p.waitForFunction(
    () => document.querySelector("#count").textContent === "6 results",
  );
  await p.setViewportSize({ width: 375, height: 850 });
  await p.focus("#menu");
  await p.keyboard.press("Enter");
  await p.keyboard.press("Tab");
  assert(await p.locator("#primary a:focus").count());
  await p.keyboard.press("Escape");
  assert(await p.locator("#menu:focus").count());
  console.log(
    layouts +
      " responsive layouts, search, pagination, filters, reset, map, location, popup and keyboard checks complete",
  );
} finally {
  console.log(JSON.stringify(errors).slice(0, 3000));
  await b.close();
  await server.stop();
}
assert.equal(errors.length, 0);
