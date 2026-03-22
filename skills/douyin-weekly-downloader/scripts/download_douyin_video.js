const path = require('path');
const {
  createBrowser,
  createBrowserContextOptions,
  downloadAwemeByUrl,
} = require('./douyin_profile_lib');

const inputUrl = process.argv[2];
const outputDir = process.argv[3] || path.join(process.env.USERPROFILE || process.cwd(), 'Desktop');

if (!inputUrl) {
  console.error('Usage: node scripts/download_douyin_video.js <douyin-video-url> [outputDir]');
  process.exit(1);
}

(async () => {
  const browser = await createBrowser();
  const context = await browser.newContext(createBrowserContextOptions());
  const meta = await downloadAwemeByUrl(context, inputUrl, outputDir);
  console.log(JSON.stringify(meta, null, 2));
  await browser.close();
})();
