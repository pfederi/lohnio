import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS = join(__dirname, "../docs/screenshots");

const screenshot = readFileSync(join(SCREENSHOTS, "07-stunden-mobile.png"));
const base64 = screenshot.toString("base64");
const dataUrl = `data:image/png;base64,${base64}`;

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 620px;
    height: 1060px;
  }

  .phone {
    position: relative;
    width: 430px;
    height: 932px;
    background: #1a1a1a;
    border-radius: 52px;
    box-shadow:
      0 0 0 1.5px #3a3a3a,
      0 0 0 3px #111,
      0 30px 80px rgba(0,0,0,0.5),
      0 10px 30px rgba(0,0,0,0.3);
  }

  /* Side buttons */
  .phone::before {
    content: '';
    position: absolute;
    right: -4px;
    top: 160px;
    width: 4px;
    height: 70px;
    background: #2a2a2a;
    border-radius: 0 3px 3px 0;
    box-shadow: 0 90px 0 #2a2a2a;
  }
  .phone::after {
    content: '';
    position: absolute;
    left: -4px;
    top: 130px;
    width: 4px;
    height: 40px;
    background: #2a2a2a;
    border-radius: 3px 0 0 3px;
    box-shadow: 0 60px 0 #2a2a2a, 0 110px 0 #2a2a2a;
  }

  /* Screen area */
  .screen {
    position: absolute;
    top: 12px;
    left: 12px;
    right: 12px;
    bottom: 12px;
    border-radius: 42px;
    overflow: hidden;
    background: white;
  }

  /* Dynamic island */
  .island {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    width: 120px;
    height: 34px;
    background: #1a1a1a;
    border-radius: 20px;
    z-index: 10;
  }

  .screen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
    display: block;
  }
</style>
</head>
<body>
  <div class="phone">
    <div class="screen">
      <div class="island"></div>
      <img src="${dataUrl}" alt="Screenshot" />
    </div>
  </div>
</body>
</html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setViewportSize({ width: 620, height: 1060 });
await page.setContent(html, { waitUntil: "networkidle" });
await page.waitForTimeout(300);

const out = join(SCREENSHOTS, "07-stunden-iphone.png");
await page.screenshot({ path: out, fullPage: false });
await browser.close();

console.log(`✓ iPhone-Screenshot gespeichert: ${out}`);
