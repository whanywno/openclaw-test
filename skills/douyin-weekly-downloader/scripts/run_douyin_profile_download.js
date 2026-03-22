const path = require('path');
const {
  createBrowser,
  createBrowserContextOptions,
  fetchUserPosts,
  selectPost,
  downloadAwemeByUrl,
} = require('./douyin_profile_lib');

const userUrl = process.argv[2];
const outputDir = process.argv[3] || path.join(process.env.USERPROFILE || process.cwd(), 'Desktop');
const mode = process.argv[4] || 'latest';
const now = process.argv[5] ? new Date(process.argv[5]) : new Date();

if (!userUrl) {
  console.error('Usage: node scripts/run_douyin_profile_download.js <douyin-user-url> [outputDir] [mode=latest|previous-sunday] [isoNow]');
  process.exit(1);
}

(async () => {
  const browser = await createBrowser();
  const context = await browser.newContext(createBrowserContextOptions());
  const page = await context.newPage();

  const posts = await fetchUserPosts(page, userUrl);
  const selection = selectPost(posts, mode, now);
  const target = selection.target;

  if (!target) {
    console.log(JSON.stringify({
      status: 'no-match',
      mode,
      checked: posts.length,
      userUrl,
      rangeStart: selection.rangeStart || null,
      rangeEnd: selection.rangeEnd || null,
    }, null, 2));
    await browser.close();
    return;
  }

  const result = await downloadAwemeByUrl(context, target.url, outputDir);
  console.log(JSON.stringify({
    status: 'ok',
    mode,
    userUrl,
    rangeStart: selection.rangeStart || null,
    rangeEnd: selection.rangeEnd || null,
    target,
    result,
  }, null, 2));
  await browser.close();
})();
