const path = require('path');
const { spawn } = require('child_process');
const APP_DIR = 'c:\\Users\\himan\\OneDrive\\Desktop\\OniT-React\\OniT-React';
const OUT_DIR = 'c:\\Users\\himan\\OneDrive\\Desktop\\OniT-React\\showcase\\screenshots';
const { chromium } = require(path.join(APP_DIR, 'node_modules', 'playwright'));
const PORT = 4196;
const BASE_URL = `http://127.0.0.1:${PORT}`;

(async () => {
  const srv = spawn(process.execPath, [path.join(APP_DIR, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'], { cwd: APP_DIR, stdio: 'pipe' });
  const wait = async () => { for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE_URL)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 250)); } throw new Error('timeout'); };
  let browser;
  try {
    await wait();
    browser = await chromium.launch({ channel: 'msedge', headless: true });

    // Customer Track Service with #CU-205 selected (cropped cleanly to main content)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/login/customer`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Explore Customer Dashboard/i }).click();
    await page.waitForURL(/\/customer/);
    await page.goto(`${BASE_URL}/customer/track`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    await page.locator('button, a', { hasText: '#CU-205' }).first().click();
    await page.waitForTimeout(350);
    await page.evaluate(() => {
      if (document.activeElement) document.activeElement.blur();
      document.querySelectorAll('.assist-root').forEach((el) => (el.style.visibility = 'hidden'));
    });
    const content = await page.locator('.cust-content').boundingBox();
    await page.screenshot({
      path: path.join(OUT_DIR, 'lifecycle-cust-cu205.jpg'),
      type: 'jpeg',
      quality: 88,
      animations: 'disabled',
      clip: { x: Math.max(0, content.x + 8), y: content.y + 8, width: Math.min(980, content.width - 16), height: 470 },
    });
    console.log('Saved lifecycle-cust-cu205.jpg');
    await ctx.close();

    // Provider My Jobs cropped tightly around #CU-205 card (no mascot overlapping)
    const pctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    const pp = await pctx.newPage();
    await pp.goto(`${BASE_URL}/login/provider`, { waitUntil: 'networkidle' });
    await pp.getByRole('button', { name: /Explore Provider Dashboard/i }).click();
    await pp.waitForURL(/\/provider/);
    await pp.goto(`${BASE_URL}/provider/jobs`, { waitUntil: 'networkidle' });
    await pp.waitForTimeout(450);
    await pp.evaluate(() => {
      if (document.activeElement) document.activeElement.blur();
      document.querySelectorAll('.assist-root').forEach((el) => (el.style.visibility = 'hidden'));
    });
    const pcard = await pp.locator('text=NEXT APPOINTMENT').locator('xpath=ancestor::*[self::article or self::section or contains(@class,"card") or contains(@class,"hero") or contains(@class,"banner") or contains(@class,"next")][1]').first().boundingBox().catch(() => null);
    if (pcard && pcard.height > 100 && pcard.height < 420) {
      await pp.screenshot({
        path: path.join(OUT_DIR, 'lifecycle-prov-cu205.jpg'),
        type: 'jpeg',
        quality: 88,
        animations: 'disabled',
        clip: { x: Math.max(0, pcard.x - 10), y: Math.max(0, pcard.y - 10), width: Math.min(1280 - Math.max(0, pcard.x - 10), pcard.width + 20), height: pcard.height + 20 },
      });
    } else {
      await pp.screenshot({
        path: path.join(OUT_DIR, 'lifecycle-prov-cu205.jpg'),
        type: 'jpeg',
        quality: 88,
        animations: 'disabled',
        clip: { x: 265, y: 248, width: 990, height: 220 },
      });
    }
    console.log('Saved lifecycle-prov-cu205.jpg');
    await pctx.close();

    // Also crop clean desktop homepage hero (no mascot peeking awkwardly if we overlay our own high-res mascot!)
    const hctx = await browser.newContext({ viewport: { width: 1440, height: 820 }, deviceScaleFactor: 1.5 });
    const hp = await hctx.newPage();
    await hp.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await hp.waitForTimeout(450);
    await hp.evaluate(() => {
      if (document.activeElement) document.activeElement.blur();
      document.querySelectorAll('.assist-root').forEach((el) => (el.style.visibility = 'hidden'));
    });
    await hp.screenshot({ path: path.join(OUT_DIR, 'home-desktop-clean.jpg'), type: 'jpeg', quality: 86, animations: 'disabled' });
    await hctx.close();

    // Also capture standalone clean app view for Page 4 mobile phone frame!
    const sctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const sp = await sctx.newPage();
    await sp.goto(`${BASE_URL}/services`, { waitUntil: 'networkidle' });
    await sp.waitForTimeout(450);
    await sp.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
    await sp.screenshot({ path: path.join(OUT_DIR, 'services-mobile.jpg'), type: 'jpeg', quality: 85, animations: 'disabled' });
    await sctx.close();

    console.log('EXTRA_SHOTS_OK');
  } catch (err) {
    console.error('EXTRA_ERROR:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    try { srv.kill('SIGKILL'); } catch {}
    process.exit(process.exitCode || 0);
  }
})();
