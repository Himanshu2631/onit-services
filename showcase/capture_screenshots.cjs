const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const WORKSPACE_ROOT = 'c:\\Users\\himan\\OneDrive\\Desktop\\OniT-React';
const APP_DIR = path.join(WORKSPACE_ROOT, 'OniT-React');
const OUT_DIR = path.join(WORKSPACE_ROOT, 'showcase', 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const { chromium } = require(path.join(APP_DIR, 'node_modules', 'playwright'));
const PORT = 4195;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch {}
      if (Date.now() - start > timeoutMs) return reject(new Error('Server timeout'));
      setTimeout(check, 250);
    };
    check();
  });
}

async function waitImagesLoaded(page) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((res) => {
          img.addEventListener('load', res, { once: true });
          img.addEventListener('error', res, { once: true });
          setTimeout(res, 3000);
        });
      }),
    );
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  });
}

async function clearFocusAndBanners(page, hidePwaBanner = true) {
  await page.evaluate((shouldHide) => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    if (shouldHide) {
      document.querySelectorAll('.pwa-banner, .pwa-toast, .pwa-install-card, .pwa-mobile-bar, [aria-label="Install OniT"]').forEach((el) => {
        if (el.closest('.dpd-menu') || el.closest('.profile-dropdown')) return;
        const rect = el.getBoundingClientRect();
        if (rect.height > 20 && getComputedStyle(el).position === 'fixed') {
          el.style.visibility = 'hidden';
        }
      });
    }
  }, hidePwaBanner);
}

async function shot(page, name, options = {}) {
  await waitImagesLoaded(page);
  await page.waitForTimeout(250);
  const outPath = path.join(OUT_DIR, name);
  await page.screenshot({
    path: outPath,
    type: name.endsWith('.png') ? 'png' : 'jpeg',
    ...(name.endsWith('.jpg') ? { quality: options.quality || 86 } : {}),
    animations: 'disabled',
    ...options,
  });
  const stat = fs.statSync(outPath);
  console.log(`Captured ${name} (${Math.round(stat.size / 1024)} KB)`);
}

(async () => {
  const server = spawn(
    process.execPath,
    [path.join(APP_DIR, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    { cwd: APP_DIR, stdio: 'pipe' },
  );

  let browser;
  const meta = { brokenImages: [], lifecycleRef: null, errors: [] };

  try {
    await waitForServer(BASE_URL);
    browser = await chromium.launch({ channel: 'msedge', headless: true });

    // Helper to check broken images
    const checkImages = async (page, label) => {
      const broken = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img'))
          .filter((img) => {
            const st = getComputedStyle(img);
            return st.display !== 'none' && st.visibility !== 'hidden' && img.naturalWidth === 0;
          })
          .map((img) => img.getAttribute('src')),
      );
      if (broken.length) meta.brokenImages.push({ label, broken });
    };

    // 1. Homepage Desktop
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => meta.errors.push(`home-desktop: ${e}`));
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      await clearFocusAndBanners(page, true);
      await checkImages(page, 'home-desktop');
      await shot(page, 'home-desktop.jpg', { quality: 86 });

      // Also capture OniT Assist conversation with Hinglish query!
      const assistBtn = page.locator('button.assist-fab').first();
      await assistBtn.click();
      await page.waitForTimeout(450);
      const input = page.locator('#onit-assist-input').first();
      await input.fill('AC cooling nahi kar raha hai.');
      await input.press('Enter');
      await page.waitForTimeout(900);
      await clearFocusAndBanners(page, true);
      const panel = page.locator('.assist-panel').first();
      if (await panel.count()) {
        const box = await panel.boundingBox();
        if (box) {
          await page.screenshot({
            path: path.join(OUT_DIR, 'assist-hinglish.jpg'),
            type: 'jpeg',
            quality: 88,
            animations: 'disabled',
            clip: {
              x: Math.max(0, box.x - 16),
              y: Math.max(0, box.y - 16),
              width: Math.min(1440 - Math.max(0, box.x - 16), box.width + 32),
              height: Math.min(900 - Math.max(0, box.y - 16), box.height + 32),
            },
          });
          console.log('Captured assist-hinglish.jpg');
        }
      }
      // Capture full page context too just in case
      await checkImages(page, 'assist-hinglish');
      await ctx.close();
    }

    // 2. Homepage Mobile + PWA Install Banner check
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      await clearFocusAndBanners(page, true);
      await checkImages(page, 'home-mobile');
      await shot(page, 'home-mobile.jpg', { quality: 86 });
      await ctx.close();
    }

    // 3. Homepage Mobile WITH Install OniT floating bar (wait 6.5s)
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(6800);
      await clearFocusAndBanners(page, false);
      const hasInstallText = await page.getByText(/Install OniT/i).count();
      console.log('Mobile PWA banner Install OniT elements:', hasInstallText);
      await shot(page, 'pwa-mobile-banner.jpg', { quality: 86 });
      await ctx.close();
    }

    // 4. Customer Dashboard Overview + Profile Dropdown (Install OniT)
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/login/customer`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Explore Customer Dashboard/i }).click();
      await page.waitForURL(/\/customer/, { timeout: 10000 });
      await page.waitForTimeout(500);
      await clearFocusAndBanners(page, true);
      await checkImages(page, 'dash-customer');
      await shot(page, 'dash-customer.jpg', { quality: 86 });

      // Capture Customer My Bookings for lifecycle (note active booking ref)
      await page.goto(`${BASE_URL}/customer/bookings`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);
      await clearFocusAndBanners(page, true);
      const refMatch = await page.evaluate(() => {
        const m = document.body.innerText.match(/#CU-\d+/);
        return m ? m[0] : null;
      });
      meta.customerFirstRef = refMatch;
      await shot(page, 'lifecycle-customer.jpg', { quality: 85 });

      // Open profile dropdown showing Install OniT cleanly!
      await page.getByRole('button', { name: /Customer profile menu/i }).click();
      await page.waitForTimeout(250);
      const dpd = page.locator('.dpd-menu').first();
      if (await dpd.count()) {
        const box = await dpd.boundingBox();
        if (box) {
          await page.screenshot({
            path: path.join(OUT_DIR, 'pwa-dropdown.png'),
            type: 'png',
            animations: 'disabled',
            clip: {
              x: Math.max(0, box.x - 16),
              y: Math.max(0, box.y - 54),
              width: Math.min(1440 - Math.max(0, box.x - 16), box.width + 32),
              height: Math.min(900 - Math.max(0, box.y - 54), box.height + 70),
            },
          });
          console.log('Captured pwa-dropdown.png');
        }
      }

      // Check Customer Track Service too!
      await page.keyboard.press('Escape');
      await page.goto(`${BASE_URL}/customer/track`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);
      await clearFocusAndBanners(page, true);
      const trackText = await page.evaluate(() => {
        const refs = document.body.innerText.match(/#CU-\d+/g) || [];
        return { refs: [...new Set(refs)].slice(0, 5), snippet: document.body.innerText.slice(0, 400) };
      });
      meta.trackInfo = trackText;
      await shot(page, 'lifecycle-track.jpg', { quality: 85 });
      await ctx.close();
    }

    // 5. Corporate Client Dashboard Overview
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/login/client`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Explore Client Dashboard/i }).click();
      await page.waitForURL(/\/client/, { timeout: 10000 });
      await page.waitForTimeout(550);
      await clearFocusAndBanners(page, true);
      await checkImages(page, 'dash-client');
      await shot(page, 'dash-client.jpg', { quality: 86 });
      await ctx.close();
    }

    // 6. OEM / Manufacturer Dashboard Overview
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/login/oem`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Explore OEM Dashboard/i }).click();
      await page.waitForURL(/\/oem/, { timeout: 10000 });
      await page.waitForTimeout(550);
      await clearFocusAndBanners(page, true);
      await checkImages(page, 'dash-oem');
      await shot(page, 'dash-oem.jpg', { quality: 86 });
      await ctx.close();
    }

    // 7. Service Provider Dashboard Overview + My Jobs / Job Requests
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/login/provider`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Explore Provider Dashboard/i }).click();
      await page.waitForURL(/\/provider/, { timeout: 10000 });
      await page.waitForTimeout(550);
      await clearFocusAndBanners(page, true);
      await checkImages(page, 'dash-provider');
      await shot(page, 'dash-provider.jpg', { quality: 86 });

      // Check My Jobs and Job Requests for matching #CU-xxx booking ref!
      await page.goto(`${BASE_URL}/provider/jobs`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);
      await clearFocusAndBanners(page, true);
      meta.providerJobsRefs = await page.evaluate(() => [...new Set(document.body.innerText.match(/#CU-\d+/g) || [])]);
      await shot(page, 'lifecycle-provider-jobs.jpg', { quality: 85 });

      await page.goto(`${BASE_URL}/provider/requests`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);
      await clearFocusAndBanners(page, true);
      meta.providerReqRefs = await page.evaluate(() => [...new Set(document.body.innerText.match(/#CU-\d+/g) || [])]);
      await shot(page, 'lifecycle-provider-requests.jpg', { quality: 85 });

      await ctx.close();
    }

    console.log('META:', JSON.stringify(meta, null, 2));
  } catch (err) {
    console.error('CAPTURE_ERROR:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    try { server.kill('SIGKILL'); } catch {}
    process.exit(process.exitCode || 0);
  }
})();
