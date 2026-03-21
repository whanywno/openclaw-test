const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const targetUrl = process.argv[2];
if (!targetUrl) {
  console.error('Usage: node scripts/capture_douyin.js <url>');
  process.exit(1);
}

(async () => {
  const outDir = path.join(process.cwd(), 'artifacts');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0',
    locale: 'zh-CN',
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const hits = [];
  page.on('request', req => {
    const url = req.url();
    if (url.includes('/aweme/v1/web/')) {
      hits.push({ type: 'request', url, method: req.method(), headers: req.headers() });
      console.log('REQ', url);
    }
  });
  page.on('response', async res => {
    const url = res.url();
    if (url.includes('/aweme/v1/web/')) {
      let text = '';
      try { text = await res.text(); } catch {}
      hits.push({ type: 'response', url, status: res.status(), bodySample: text.slice(0, 2000) });
      console.log('RESP', res.status(), url, text.slice(0,120).replace(/\s+/g,' '));
    }
  });

  await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(15000);
  const html = await page.content();
  fs.writeFileSync(path.join(outDir, 'douyin_page.html'), html);
  fs.writeFileSync(path.join(outDir, 'douyin_hits.json'), JSON.stringify(hits, null, 2));
  console.log('Saved hits:', hits.length);
  await browser.close();
})();
