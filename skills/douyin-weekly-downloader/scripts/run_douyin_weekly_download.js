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
const now = process.argv[4] ? new Date(process.argv[4]) : new Date();

if (!userUrl) {
  console.error('Usage: node scripts/run_douyin_weekly_download.js <douyin-user-url> [outputDir] [isoNow]');
  process.exit(1);
}

(async () => {
  const browser = await createBrowser();
  const context = await browser.newContext(createBrowserContextOptions());
  const page = await context.newPage();

  const posts = await fetchUserPosts(page, userUrl);
  const selection = selectPost(posts, 'previous-sunday', now);
  const target = selection.target;

  if (!target) {
    console.log(JSON.stringify({
      status: 'no-match',
      mode: 'previous-sunday',
      checked: posts.length,
      rangeStart: selection.rangeStart,
      rangeEnd: selection.rangeEnd,
      userUrl,
    }, null, 2));
    await browser.close();
    return;
  }

  const result = await downloadAwemeByUrl(context, target.url, outputDir);
  console.log(JSON.stringify({
    status: 'ok',
    mode: 'previous-sunday',
    rangeStart: selection.rangeStart,
    rangeEnd: selection.rangeEnd,
    userUrl,
    target,
    result,
  }, null, 2));
  await browser.close();
})();
