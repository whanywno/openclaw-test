# Setup

## Runtime assumptions
- Node.js is available
- Microsoft Edge is installed
- `playwright` dependency is installed in the workspace where the skill runs

## Quick tests

Download the latest video from any creator profile:

```bash
node scripts/run_douyin_profile_download.js "<douyin-user-url>" "<output-dir>" latest
```

Download the previous Sunday's video from any creator profile:

```bash
node scripts/run_douyin_profile_download.js "<douyin-user-url>" "<output-dir>" previous-sunday
```

## Expected output
The script prints JSON.
- `status: ok` => download succeeded
- `status: no-match` => no matching post was found for the selected mode

## Known strategy
Use real browser page loads and capture Douyin `aweme/post` and `aweme/detail` requests. Avoid relying on direct yt-dlp extraction for this workflow.

## Customization guidance
- Keep the skill generic: pass the creator homepage URL at runtime.
- For recurring automation, put the target homepage URL in the calling task, not in the skill source.
- Use `latest` for a generic “grab newest upload” workflow.
- Use `previous-sunday` for weekly Monday-morning workflows.
