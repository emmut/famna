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
} finally {
  await browser.close();
}
