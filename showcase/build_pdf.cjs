const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const WORKSPACE_ROOT = 'c:\\Users\\himan\\OneDrive\\Desktop\\OniT-React';
const APP_DIR = path.join(WORKSPACE_ROOT, 'OniT-React');
const SHOWCASE_DIR = path.join(WORKSPACE_ROOT, 'showcase');
const PREVIEW_DIR = path.join(SHOWCASE_DIR, 'page_previews');
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

const { chromium } = require(path.join(APP_DIR, 'node_modules', 'playwright'));

(async () => {
  // Inline crisp vector QR SVG into editable HTML source
  const qrSvg = fs.readFileSync(path.join(SHOWCASE_DIR, 'qr-live.svg'), 'utf8');
  const htmlPath = path.join(SHOWCASE_DIR, 'index.html');
  let html = fs.readFileSync(htmlPath, 'utf8');
  const updatedHtml = html.replace(/<!--QR_SVG_PLACEHOLDER-->/g, qrSvg);
  const builtHtmlPath = path.join(SHOWCASE_DIR, 'showcase_built.html');
  fs.writeFileSync(builtHtmlPath, updatedHtml, 'utf8');

  const pdfOut = path.join(WORKSPACE_ROOT, 'OniT_Services_Product_Showcase_Himanshu_Sengar.pdf');

  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();

    await page.goto(pathToFileURL(builtHtmlPath).href, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await Promise.all(
        Array.from(document.querySelectorAll('img')).map((img) => {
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

    // Check for broken images or overflow on every slide
    const slideAudit = await page.evaluate(() => {
      const broken = Array.from(document.querySelectorAll('img'))
        .filter((img) => img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'));
      const slides = Array.from(document.querySelectorAll('.slide')).map((s) => ({
        id: s.id,
        width: Math.round(s.getBoundingClientRect().width),
        height: Math.round(s.getBoundingClientRect().height),
        scrollH: s.scrollHeight,
        scrollW: s.scrollWidth,
        wordCount: (s.innerText || '').trim().split(/\s+/).filter(Boolean).length,
      }));
      const links = Array.from(document.querySelectorAll('a[href]')).map((a) => ({
        text: a.textContent.trim(),
        href: a.getAttribute('href'),
      }));
      return { broken, slides, links };
    });

    // Screenshot each slide individually for visual inspection
    for (let i = 1; i <= 5; i++) {
      await page.locator(`#page-${i}`).screenshot({
        path: path.join(PREVIEW_DIR, `page-${i}.png`),
        type: 'png',
      });
    }

    // Export exact 16:9 PDF
    await page.pdf({
      path: pdfOut,
      width: '1280px',
      height: '720px',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      preferCSSPageSize: true,
    });

    // Verify raw PDF metadata: page count, file size, and clickable URI annotations!
    const pdfBuf = fs.readFileSync(pdfOut);
    const pdfStr = pdfBuf.toString('latin1');
    const pageMatches = pdfStr.match(/\/Type\s*\/Page\b/g) || [];
    const uriMatches = pdfStr.match(/\/URI\s*\(([^)]+)\)/g) || [];

    console.log(JSON.stringify({
      pdfPath: pdfOut,
      sizeMB: Math.round((pdfBuf.length / (1024 * 1024)) * 100) / 100,
      sizeKB: Math.round(pdfBuf.length / 1024),
      pdfPageCount: pageMatches.length,
      pdfLinks: uriMatches,
      slideAudit,
    }, null, 2));
  } catch (err) {
    console.error('BUILD_PDF_ERROR:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
  }
})();
