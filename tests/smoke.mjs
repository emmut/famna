import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 940 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  page.setDefaultTimeout(5000);
  const goto = () =>
    page.goto(process.env.URL || "http://localhost:3000/", {
      waitUntil: "networkidle",
    });
  const click = (name, role = "button") =>
    page.getByRole(role, { name, exact: true }).click();
  const shot = async (n) => {
    await page.waitForTimeout(300);
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + n + ".png" });
  };
  await goto();
  await click("Visa exempeldata");
  await click("Grunduppgifter");
  await shot("settings");
  await click("Elin", "tab");
  await shot("elin");
  await page.getByLabel("Förnamn").fill("Alva");
  await click("Spara uppgifter");
  await page.getByText("Alva", { exact: true }).first().waitFor();
  await click("Vecka", "tab");
  await click("Dag", "tab");
  // Timeline periods are labelled "Name · Activity · dates".
  await page.getByRole("button", { name: / · / }).first().click();
  assert.equal(
    await page.getByLabel("Från och med").inputValue(),
    await page.getByLabel("Till och med").inputValue(),
  );
  await click("Avbryt");
  await click("Månad", "tab");
  await click("Lägg till period");
  await shot("period");
  await click("Lås vid optimering", "checkbox");
  await click("Spara period");
  await click("Optimera plan");
  await click("Generera planer");
  await page
    .getByText("Rekommenderad", { exact: true })
    .waitFor({ timeout: 15000 });
  await shot("compare");
  await page.getByText("Spara som ny", { exact: true }).first().click();
  await click("Checklista");
  await page.getByRole("checkbox").first().click();
  await page.reload({ waitUntil: "networkidle" });
  await click("Checklista");
  assert.equal(await page.getByRole("checkbox").first().isChecked(), true);
  await click("Ekonomi");
  await shot("finance");
  await click("Exportera");
  const wait = page.waitForEvent("download");
  await click("Hela beräkningen med indata (.json)");
  const path = await (await wait).path();
  const data = JSON.parse((await import("node:fs")).readFileSync(path));
  assert.equal(data.plan.parents[0].name, "Alva");
  assert(data.plan.blocks.some((b) => b.locked));
  assert(!data.result.invalid);
  await click("Planering");
  await page.setViewportSize({ width: 375, height: 852 });
  await click("Grunduppgifter");
  await shot("mobile");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Smoke test passed");
} finally {
  await browser.close();
}
