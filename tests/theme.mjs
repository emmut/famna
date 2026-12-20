import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const url = process.env.URL || "http://localhost:3000/";
  const page = await browser.newPage({
    colorScheme: "dark",
    viewport: { width: 1366, height: 1024 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.setDefaultTimeout(7500);
  const menu = page.getByRole("button", { name: "Välj färgtema" });
  async function expected(mode) {
    await page.waitForFunction(
      (mode) => getComputedStyle(document.documentElement).colorScheme === mode,
      mode,
    );
    const colors = await page.evaluate(() =>
      [document.documentElement, document.body].map(
        (el) => getComputedStyle(el).backgroundColor,
      ),
    );
    assert.equal(colors[0], colors[1]);
    assert.equal(
      colors[0],
      mode === "dark" ? "rgb(12, 21, 33)" : "rgb(245, 248, 252)",
    );
  }
  async function shot(name) {
    if (!process.env.SHOTS) return;
    await page.waitForTimeout(300);
    await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  }
  async function choose(label) {
    await menu.click();
    await page.getByRole("menuitemradio", { name: label }).click();
    await page.getByRole("menu").waitFor({ state: "hidden" });
  }
  async function checkBeforeApp(mode) {
    // Hold back external scripts so React cannot correct a wrong initial theme.
    let resume;
    const paused = new Promise((r) => (resume = r));
    const delay = async (route) => {
      if (route.request().resourceType() === "script") await paused;
      await route.continue();
    };
    await page.route("**/*", delay);
    try {
      await page.goto(url, { waitUntil: "commit" });
      await page.waitForFunction(
        () =>
          document.body &&
          document.querySelector("link[rel=stylesheet]")?.sheet,
      );
      assert.equal(await menu.count(), 0);
      await expected(mode);
    } finally {
      resume();
    }
    await menu.waitFor();
    await page.unroute("**/*", delay);
    await expected(mode);
  }
  await checkBeforeApp("dark");
  await shot("theme-dark");
  await menu.click();
  await shot("theme-menu");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Visa exempeldata" }).click();
  await page.getByRole("button", { name: "Grunduppgifter" }).click();
  await shot("theme-settings");
  await page.keyboard.press("Escape");
  await choose("Ljust");
  await checkBeforeApp("light");
  await shot("theme-light");
  await page.emulateMedia({ colorScheme: "light" });
  await choose("Mörkt");
  await checkBeforeApp("dark");
  await choose("Följ systemet");
  await expected("light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expected("dark");
  for (const width of [1151, 1024, 1001, 960, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(
      (width) =>
        innerWidth === width && document.documentElement.scrollWidth <= width,
      width,
    );
    if (width === 390) await shot("theme-mobile");
  }
  assert.deepEqual(errors, []);
  console.log("Theme tests passed");
} finally {
  await browser.close();
}
