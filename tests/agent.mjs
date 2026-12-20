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
} finally {
  await browser.close();
}
