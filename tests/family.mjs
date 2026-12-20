import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  const label = (name) => page.getByLabel(name, { exact: true });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const names = () =>
    page
      .getByRole("button", { name: /^Ändra uppgifter för / })
      .locator("strong")
      .allTextContents();
  const shot = async (n) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + n + ".png" });
  };
  const fits = async () =>
    assert(
      await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("[role=dialog]"),
        ].every((e) => e.scrollWidth <= e.clientWidth + 1),
      ),
    );
  await page.goto(process.env.URL || "http://localhost:3000/", {
    waitUntil: "networkidle",
  });
  await fits();
  assert.deepEqual(await names(), ["Elin", "Johan"]);
  await click("Ny plan");
  await label("Planens namn").fill("Familjen");
  await label("Beräknad födsel").fill("2027-01-04");
  await label("Namn på vårdnadshavare 1").fill("Mika");
  await label("Namn på vårdnadshavare 2").fill("Kim");
  await shot("nyplan");
  await click("Lägg till person");
  await label("Namn på person 3").fill("Noor");
  await label("Vem föder barnet?").selectOption("1");
  await shot("personer");
  await fits();
  await click("Skapa plan");
  await page.getByText("Noor", { exact: true }).first().waitFor();
  assert.deepEqual(await names(), ["Mika", "Kim", "Noor"]);
  await fits();
  await shot("family");
  await click("Ändra uppgifter för Noor");
  await label("Förnamn").fill("Sam");
  await label("Heltidslön (kr/mån)").fill("40000");
  await label("Uppgifter för").selectOption({ label: "Dagar" });
  await page
    .getByRole("heading", { name: "Från Mika till Sam" })
    .locator("..")
    .getByLabel("Sjukpenningnivå")
    .fill("12");
  await click("Spara uppgifter");
  await click("Lägg till period");
  await label("Person").selectOption({ label: "Sam" });
  await label("Aktivitet").selectOption({ label: "Dubbeldagar" });
  await label("Dubbeldagar med").selectOption({ label: "Kim" });
  await label("Till och med").fill("2027-01-08");
  await click("Spara period");
  await page.reload({ waitUntil: "networkidle" });
  assert.deepEqual(await names(), ["Mika", "Kim", "Sam"]);
  await click("Ekonomi");
  await fits();
  await click("Exportera");
  const download = page.waitForEvent("download");
  await click("Hela beräkningen med indata (.json)");
  const { plan, result } = JSON.parse(
    readFileSync(await (await download).path()),
  );
  assert.equal(plan.parents[2].salary, 40000);
  assert.equal(plan.parents[0].salary, 0);
  assert.equal(plan.birthing, 1);
  assert.deepEqual(result.highQuota, [183, 195, 12]);
  assert.deepEqual(result.high, [0, 5, 5]);
  assert.equal(result.invalid, false);
  assert.equal(result.together, 5);
  await click("Ny plan");
  await label("Antal vårdnadshavare").selectOption("1");
  await label("Namn på vårdnadshavare 1").fill("Alex");
  await click("Skapa plan");
  await page.getByText("Alex", { exact: true }).first().waitFor();
  assert.deepEqual(await names(), ["Alex"]);
  await click("Lägg till period");
  assert.equal(await label("Aktivitet").locator('[value="double"]').count(), 0);
  await click("Avbryt");
  await click("Min plan");
  await click("Exempelplan");
  assert.deepEqual(await names(), ["Elin", "Johan"]);
  await click("Ändra uppgifter och överför dagar");
  await label("Antal vårdnadshavare").selectOption("1");
  await click("Spara uppgifter");
  await page.getByText("Elin", { exact: true }).first().waitFor();
  assert.deepEqual(await names(), ["Elin"]);
  await fits();
  assert.deepEqual(errors, []);
  console.log("Family flows passed");
} finally {
  await browser.close();
}
