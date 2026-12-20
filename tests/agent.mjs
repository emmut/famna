import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.bridge = import("/tests/bridge.ts");
  });
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  const snapshot = () =>
    page.evaluate(async () =>
      (await window.bridge).agent
        .snapshot()
        .filter(
          (item) =>
            !item.offPage && !["closed", "more"].includes(item.component),
        )
        .map(({ label, component }) => ({ label, component })),
    );
  const click = (label) =>
    page.evaluate(
      async (label) =>
        (await window.bridge).agent.act({
          steps: [{ ref: label, action: "press" }],
        }),
      label,
    );
  const welcome = await snapshot();
  assert(welcome.some((item) => item.label === "Skapa ny plan"));
  assert(welcome.some((item) => item.label === "Visa exempeldata"));
  assert(welcome.every((item) => item.label));
  assert((await click("Skapa ny plan")).ok);
  const setup = await snapshot();
  assert(setup.some((item) => item.label === "Planens namn"));
  assert(setup.some((item) => item.label === "Beräknad födsel"));
  assert(setup.every((item) => item.label));
  const named = await page.evaluate(async () =>
    (await window.bridge).agent.act({
      steps: [{ ref: "Planens namn", action: "setValue", args: ["Min familj"] }],
    }),
  );
  assert(named.ok, named.error?.message);
  assert.equal(await page.getByLabel("Planens namn").inputValue(), "Min familj");
  assert((await click("Avbryt")).ok);
  assert((await click("Visa exempeldata")).ok);

  const entries = await snapshot();
  assert(entries.some((item) => item.label === "Grunduppgifter"));
  assert(entries.every((item) => item.label));
  assert((await click("Grunduppgifter")).ok);
  await page.getByRole("dialog").waitFor();
  const fields = await snapshot();

  assert(fields.some((item) => item.label === "Beräknad födsel"));
  assert(fields.every((item) => item.label));
  const changed = await page.evaluate(async () =>
    (await window.bridge).agent.act({
      steps: [
        { ref: "Utgifter (kr/mån)", action: "setValue", args: ["30000"] },
      ],
    }),
  );
  assert(changed.ok, changed.error?.message);
  assert.equal(
    await page.getByLabel("Utgifter (kr/mån)").inputValue(),
    "30000",
  );

  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert(entries.some((item) => item.label === "Ordlista"));
  const opened = await click("Ordlista");
  assert(opened.ok, opened.error?.message);

  const glossary = page.getByRole("dialog", { name: "Ordlista" });
  const search = glossary.getByRole("searchbox", { name: "Sök begrepp" });
  await search.waitFor();
  await page.waitForFunction(() => document.activeElement?.type === "search");
  assert((await snapshot()).some((item) => item.label === "Sök begrepp"));

  const searched = await page.evaluate(async () =>
    (await window.bridge).agent.act({
      steps: [
        {
          ref: "Sök begrepp",
          action: "setValue",
          args: ["foraldrapenningtillagg"],
        },
      ],
    }),
  );
  assert(searched.ok, searched.error?.message);
  assert.deepEqual(await glossary.locator("dt").allTextContents(), [
    "Föräldralön",
  ]);
  const source = glossary.getByRole("link", { name: "Unionen, föräldralön" });
  assert.equal(
    await source.getAttribute("href"),
    "https://www.unionen.se/rad-och-stod/foraldralon",
  );
  assert.equal(await source.getAttribute("target"), "_blank");
  assert.equal(await source.getAttribute("rel"), "noreferrer");

  await search.fill("okänt begrepp");
  assert.equal(
    await glossary.getByRole("status").textContent(),
    "Inga begrepp matchar sökningen.",
  );
  await page.keyboard.press("Escape");
  await glossary.waitFor({ state: "hidden" });
  assert(
    await page
      .getByRole("button", { name: "Ordlista" })
      .evaluate((button) => button === document.activeElement),
  );

  await page.getByRole("button", { name: "Ekonomi", exact: true }).click();
  const salaryLink = page
    .getByRole("rowheader", { name: "Föräldralön", exact: true })
    .getByRole("link");
  const salaryUrl = "/#ordlista/foraldralon";
  assert.equal(await salaryLink.getAttribute("href"), salaryUrl);
  await salaryLink.click();
  const salaryEntry = page.getByRole("dialog", { name: "Föräldralön" });
  await salaryEntry
    .getByRole("link", { name: "Unionen, föräldralön" })
    .waitFor();
  assert.equal(new URL(page.url()).hash, "#ordlista/foraldralon");

  await page.goBack();
  await salaryEntry.waitFor({ state: "hidden" });
  assert(await salaryLink.isVisible());

  await page.getByRole("button", { name: "Grunduppgifter" }).click();
  const settings = page.getByRole("dialog", { name: "Grunduppgifter" });
  const expenses = settings.getByLabel("Utgifter (kr/mån)");
  await expenses.fill("31234");
  const netLink = settings.getByRole("link", { name: "Lägsta netto" });
  await netLink.click();
  const netEntry = page.getByRole("dialog", { name: "Nettoinkomst" });
  await netEntry.waitFor();
  await page.keyboard.press("Escape");
  await netEntry.waitFor({ state: "hidden" });
  assert.equal(await expenses.inputValue(), "31234");
  assert(await netLink.evaluate((link) => link === document.activeElement));
  await settings.getByRole("button", { name: "Avbryt" }).click();

  await page.getByRole("button", { name: "Planering", exact: true }).click();
  await page.getByRole("button", { name: "Lägg till period" }).click();
  const editor = page.getByRole("dialog", { name: "Lägg till period" });
  const activity = editor.getByLabel("Aktivitet");
  await activity.selectOption("vacation");
  await editor.getByRole("link", { name: "Dubbeldagar", exact: true }).click();
  const doubleEntry = page.getByRole("dialog", { name: "Dubbeldagar" });
  await doubleEntry.waitFor();
  await doubleEntry.getByRole("button", { name: "Stäng", exact: true }).click();
  await doubleEntry.waitFor({ state: "hidden" });
  assert.equal(await activity.inputValue(), "vacation");

  await page.goto(new URL(salaryUrl, page.url()).href);
  await salaryEntry.waitFor();
  await page.reload();
  await salaryEntry.waitFor();
  await salaryEntry
    .getByRole("button", { name: "Visa hela ordlistan" })
    .click();
  await search.waitFor();
  assert.equal(new URL(page.url()).hash, "#ordlista");
} finally {
  await browser.close();
}
