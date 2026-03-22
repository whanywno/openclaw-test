const {
  createBrowser,
  createBrowserContextOptions,
  fetchUserPosts,
  selectPost,
} = require('./douyin_profile_lib');

const userUrl = process.argv[2];
const now = process.argv[3] ? new Date(process.argv[3]) : new Date();

if (!userUrl) {
  console.error('Usage: node scripts/find_douyin_user_sunday_video.js <douyin-user-url> [isoNow]');
  process.exit(1);
}

(async () => {
  const browser = await createBrowser();
  const context = await browser.newContext(createBrowserContextOptions());
  const page = await context.newPage();

  const posts = await fetchUserPosts(page, userUrl);
  const selection = selectPost(posts, 'previous-sunday', now);

  console.log(JSON.stringify({
    userUrl,
    mode: 'previous-sunday',
    rangeStart: selection.rangeStart || null,
    rangeEnd: selection.rangeEnd || null,
    target: selection.target || null,
    posts,
  }, null, 2));

  await browser.close();
})();
