import { chromium } from "playwright";
import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../docs/screenshots");

const BASE = "http://localhost:9999";

const VIEWS = [
  { name: "01-dashboard", url: `${BASE}/demo?view=dashboard`, width: 1280, height: 800 },
  { name: "02-payroll-form", url: `${BASE}/demo?view=payroll`, width: 1280, height: 900 },
  { name: "03-yearly", url: `${BASE}/demo?view=yearly`, width: 1280, height: 700 },
  { name: "04-employees", url: `${BASE}/demo?view=employees`, width: 1280, height: 700 },
  { name: "05-dashboard-mobile", url: `${BASE}/demo?view=dashboard`, width: 390, height: 844 },
  { name: "06-payroll-mobile", url: `${BASE}/demo?view=payroll`, width: 390, height: 844 },
  { name: "07-stunden-mobile", url: `${BASE}/demo?view=stunden`, width: 390, height: 844 },
  { name: "08-stunden-desktop", url: `${BASE}/demo?view=stunden`, width: 1280, height: 800 },
];

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  for (const view of VIEWS) {
    await page.setViewportSize({ width: view.width, height: view.height });
    await page.goto(view.url, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);

    const path = join(OUT, `${view.name}.png`);
    await page.screenshot({ path, fullPage: false });
    console.log(`✓ ${view.name}.png`);
  }

  await browser.close();
  console.log(`\nAlle Screenshots gespeichert in: ${OUT}`);
}

main().catch(console.error);
