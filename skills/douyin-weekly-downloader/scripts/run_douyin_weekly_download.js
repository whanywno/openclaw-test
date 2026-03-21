const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const userUrl = process.argv[2];
const outputDir = process.argv[3] || path.join(process.env.USERPROFILE || process.cwd(), 'Desktop');
const now = process.argv[4] ? new Date(process.argv[4]) : new Date();

if (!userUrl) {
  console.error('Usage: node scripts/run_douyin_weekly_download.js <douyin-user-url> [outputDir] [isoNow]');
  process.exit(1);
}

function safeName(name) {
  return name.replace(/[<>:"/\\|?*\u0000-\u001F]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function getTargetSundayRange(baseDate) {
  const d = new Date(baseDate);
  const day = d.getUTCDay();
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const daysSinceMonday = (day + 6) % 7;
  start.setUTCDate(start.getUTCDate() - daysSinceMonday - 1); // last Sunday
  start.setUTCHours(0,0,0,0);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

async function fetchUserPosts(page, userUrl) {
  const posts = [];
  page.on('response', async (res) => {
    const url = res.url();
    if (!url.includes('/aweme/v1/web/aweme/post/')) return;
    try {
      const json = await res.json();
      const list = json?.aweme_list || [];
      for (const item of list) {
        posts.push({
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
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 5000);
    await page.waitForTimeout(5000);
  }

  const seen = new Set();
  return posts.filter(p => p.aweme_id && !seen.has(p.aweme_id) && seen.add(p.aweme_id))
    .sort((a,b) => b.create_time - a.create_time);
}

async function downloadAweme(context, videoUrl, outputDir) {
  const page = await context.newPage();
  let detailJson = null;
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/aweme/v1/web/aweme/detail/')) {
      try {
        const data = await res.json();
        if (data?.aweme_detail) detailJson = data;
      } catch {}
    }
  });

  await page.goto(videoUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(12000);
  if (!detailJson) throw new Error('未捕获到 aweme 详情请求');

  const aweme = detailJson.aweme_detail;
  const video = aweme.video || {};
  const bits = Array.isArray(video.bit_rate) ? video.bit_rate.filter(x => x?.play_addr?.url_list?.length) : [];
  bits.sort((a, b) => {
    const aRes = Math.min(a.play_addr?.width || 0, a.play_addr?.height || 0);
    const bRes = Math.min(b.play_addr?.width || 0, b.play_addr?.height || 0);
    if (bRes !== aRes) return bRes - aRes;
    return (b.bit_rate || 0) - (a.bit_rate || 0);
  });
  const directUrl = bits[0]?.play_addr?.url_list?.[0] || video.play_addr?.url_list?.[0] || video.download_addr?.url_list?.[0];
  if (!directUrl) throw new Error('没有找到视频直链');

  fs.mkdirSync(outputDir, { recursive: true });
  const author = aweme.author?.nickname || '抖音';
  const desc = aweme.desc || aweme.aweme_id;
  const fileName = safeName(`${author} ${desc}`).slice(0, 120) + '.mp4';
  const outPath = path.join(outputDir, fileName);

  const resp = await page.request.get(directUrl, {
    headers: {
      'referer': 'https://www.douyin.com/',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0'
    },
    timeout: 120000,
  });
  if (!resp.ok()) throw new Error(`下载失败: ${resp.status()}`);
  const buffer = await resp.body();
  fs.writeFileSync(outPath, buffer);
  return { aweme_id: aweme.aweme_id, author, desc, outPath, size: buffer.length };
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0',
    locale: 'zh-CN',
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();
  const posts = await fetchUserPosts(page, userUrl);
  const { start, end } = getTargetSundayRange(now);
  const target = posts.find(p => {
    const ms = p.create_time * 1000;
    return ms >= start.getTime() && ms < end.getTime();
  });

  if (!target) {
    console.log(JSON.stringify({ status: 'no-match', checked: posts.length, rangeStart: start.toISOString(), rangeEnd: end.toISOString() }, null, 2));
    await browser.close();
    return;
  }

  const result = await downloadAweme(context, target.url, outputDir);
  console.log(JSON.stringify({ status: 'ok', rangeStart: start.toISOString(), rangeEnd: end.toISOString(), target, result }, null, 2));
  await browser.close();
})();
