# Setup

## Runtime assumptions
- Node.js is available
- Microsoft Edge is installed
- `playwright` dependency is installed in the workspace where the skill runs

## Quick test

```bash
node scripts/run_douyin_weekly_download.js "<douyin-user-url>" "<output-dir>"
```

## Expected output
The script prints JSON.
- `status: ok` => download succeeded
- `status: no-match` => no previous-Sunday post was found

## Known strategy
Use real browser page loads and capture Douyin `aweme/post` and `aweme/detail` requests. Avoid relying on direct yt-dlp extraction for this workflow.
