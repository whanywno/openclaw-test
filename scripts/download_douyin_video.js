const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const inputUrl = process.argv[2];
const outputDir = process.argv[3] || path.join(process.env.USERPROFILE || process.cwd(), 'Desktop');
if (!inputUrl) {
  console.error('Usage: node scripts/download_douyin_video.js <douyin-video-url> [outputDir]');
  process.exit(1);
}

function safeName(name) {
  return name.replace(/[<>:"/\\|?*\u0000-\u001F]+/g, ' ').replace(/\s+/g, ' ').trim();
}

(async () => {
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0',
    locale: 'zh-CN',
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });

  const page = await context.newPage();
  let detailJson = null;
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/aweme/v1/web/aweme/detail/')) {
      try {
        const data = await res.json();
        if (data && data.aweme_detail) detailJson = data;
      } catch {}
    }
  });

  await page.goto(inputUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(12000);

  if (!detailJson) throw new Error('未捕获到 aweme 详情请求');

  const aweme = detailJson.aweme_detail;
  const video = aweme.video || {};
  const bits = Array.isArray(video.bit_rate) ? video.bit_rate.filter(x => x && x.play_addr && Array.isArray(x.play_addr.url_list) && x.play_addr.url_list.length) : [];
  bits.sort((a, b) => {
    const aRes = Math.min(a.play_addr?.width || 0, a.play_addr?.height || 0);
    const bRes = Math.min(b.play_addr?.width || 0, b.play_addr?.height || 0);
    if (bRes !== aRes) return bRes - aRes;
    return (b.bit_rate || 0) - (a.bit_rate || 0);
  });

  let videoUrl = bits[0]?.play_addr?.url_list?.[0]
    || video.play_addr?.url_list?.[0]
    || video.download_addr?.url_list?.[0];
  if (!videoUrl) throw new Error('没有找到视频直链');

  const author = aweme.author?.nickname || '抖音';
  const desc = aweme.desc || aweme.aweme_id;
  const fileName = safeName(`${author} ${desc}`).slice(0, 120) + '.mp4';
  const outPath = path.join(outputDir, fileName);

  const resp = await page.request.get(videoUrl, {
    headers: {
      'referer': 'https://www.douyin.com/',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0'
    },
    timeout: 120000,
  });
  if (!resp.ok()) throw new Error(`下载失败: ${resp.status()}`);
  const buffer = await resp.body();
  fs.writeFileSync(outPath, buffer);

  const meta = {
    aweme_id: aweme.aweme_id,
    author,
    desc,
    outPath,
    videoUrl,
    size: buffer.length,
  };
  console.log(JSON.stringify(meta, null, 2));
  await browser.close();
})();
