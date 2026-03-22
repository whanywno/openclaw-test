const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const EDGE_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0';

function safeName(name) {
  return String(name || '')
    .replace(/[<>:"/\\|?*\u0000-\u001F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function createBrowserContextOptions() {
  return {
    userAgent: EDGE_UA,
    locale: 'zh-CN',
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  };
}

async function createBrowser() {
  return chromium.launch({ channel: 'msedge', headless: true });
}

function uniquePosts(posts) {
  const seen = new Set();
  return posts
    .filter((item) => item.aweme_id && !seen.has(item.aweme_id) && seen.add(item.aweme_id))
    .sort((a, b) => b.create_time - a.create_time);
}

async function fetchUserPosts(page, userUrl, scrollRounds = 3) {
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
          author: item.author?.nickname || '',
        });
      }
    } catch {}
  });

  await page.goto(userUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(12000);
  for (let i = 0; i < scrollRounds; i++) {
    await page.mouse.wheel(0, 5000);
    await page.waitForTimeout(5000);
  }

  return uniquePosts(posts);
}

function getPreviousSundayRange(baseDate) {
  const d = new Date(baseDate);
  const day = d.getUTCDay();
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const daysSinceMonday = (day + 6) % 7;
  start.setUTCDate(start.getUTCDate() - daysSinceMonday - 1);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

function selectPost(posts, mode, baseDate = new Date()) {
  if (!Array.isArray(posts) || !posts.length) return { target: null };
  if (mode === 'latest') {
    return { target: posts[0] };
  }
  if (mode === 'previous-sunday') {
    const { start, end } = getPreviousSundayRange(baseDate);
    const target = posts.find((p) => {
      const ms = Number(p.create_time) * 1000;
      return ms >= start.getTime() && ms < end.getTime();
    });
    return { target, rangeStart: start.toISOString(), rangeEnd: end.toISOString() };
  }
  throw new Error(`不支持的 mode: ${mode}`);
}

async function captureAwemeDetail(page, videoUrl) {
  let detailJson = null;
  page.on('response', async (res) => {
    const url = res.url();
    if (!url.includes('/aweme/v1/web/aweme/detail/')) return;
    try {
      const data = await res.json();
      if (data?.aweme_detail) detailJson = data;
    } catch {}
  });

  await page.goto(videoUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(12000);
  if (!detailJson?.aweme_detail) throw new Error('未捕获到 aweme 详情请求');
  return detailJson.aweme_detail;
}

function pickBestVideoUrl(aweme) {
  const video = aweme?.video || {};
  const bits = Array.isArray(video.bit_rate)
    ? video.bit_rate.filter((x) => x?.play_addr?.url_list?.length)
    : [];

  bits.sort((a, b) => {
    const aRes = Math.min(a.play_addr?.width || 0, a.play_addr?.height || 0);
    const bRes = Math.min(b.play_addr?.width || 0, b.play_addr?.height || 0);
    if (bRes !== aRes) return bRes - aRes;
    return (b.bit_rate || 0) - (a.bit_rate || 0);
  });

  return bits[0]?.play_addr?.url_list?.[0]
    || video.play_addr?.url_list?.[0]
    || video.download_addr?.url_list?.[0]
    || null;
}

async function downloadAwemeByUrl(context, videoUrl, outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  const page = await context.newPage();
  const aweme = await captureAwemeDetail(page, videoUrl);
  const directUrl = pickBestVideoUrl(aweme);
  if (!directUrl) throw new Error('没有找到视频直链');

  const author = aweme.author?.nickname || '抖音';
  const desc = aweme.desc || aweme.aweme_id;
  const fileName = `${safeName(`${author} ${desc}`).slice(0, 120)}.mp4`;
  const outPath = path.join(outputDir, fileName);

  const resp = await page.request.get(directUrl, {
    headers: {
      referer: 'https://www.douyin.com/',
      'user-agent': EDGE_UA,
    },
    timeout: 120000,
  });
  if (!resp.ok()) throw new Error(`下载失败: ${resp.status()}`);

  const buffer = await resp.body();
  fs.writeFileSync(outPath, buffer);

  return {
    aweme_id: aweme.aweme_id,
    author,
    desc,
    outPath,
    size: buffer.length,
    videoUrl: directUrl,
  };
}

module.exports = {
  EDGE_UA,
  safeName,
  createBrowser,
  createBrowserContextOptions,
  fetchUserPosts,
  getPreviousSundayRange,
  selectPost,
  captureAwemeDetail,
  pickBestVideoUrl,
  downloadAwemeByUrl,
};
