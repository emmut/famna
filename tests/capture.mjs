import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
page.on("pageerror", console.error);
page.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 150));
});
await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 1024 });
  await page.screenshot({
    path: (process.env.SHOTS || ".") + "/" + width + ".png",
  });
}
await browser.close();
