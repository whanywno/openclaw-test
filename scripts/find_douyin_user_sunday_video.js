const { chromium } = require('playwright');

const userUrl = process.argv[2];
if (!userUrl) {
  console.error('Usage: node scripts/find_douyin_user_sunday_video.js <douyin-user-url>');
  process.exit(1);
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0',
    locale: 'zh-CN',
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const awemeDetails = [];
  page.on('response', async (res) => {
    const url = res.url();
    if (!url.includes('/aweme/v1/web/aweme/post/')) return;
    try {
      const json = await res.json();
      const list = json?.aweme_list || [];
      for (const item of list) {
        awemeDetails.push({
          aweme_id: item.aweme_id,
          desc: item.desc,
          create_time: item.create_time,
          url: `https://www.douyin.com/video/${item.aweme_id}`,
        });
      }
    } catch {}
  });

  await page.goto(userUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(12000);
  await page.mouse.wheel(0, 5000);
  await page.waitForTimeout(8000);

  const uniq = [];
  const seen = new Set();
  for (const item of awemeDetails) {
    if (!item.aweme_id || seen.has(item.aweme_id)) continue;
    seen.add(item.aweme_id);
    uniq.push(item);
  }
  uniq.sort((a, b) => b.create_time - a.create_time);
  console.log(JSON.stringify(uniq, null, 2));
  await browser.close();
})();
