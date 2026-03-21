---
name: douyin-weekly-downloader
description: Download the target Douyin creator's latest video from the previous Sunday by mimicking browser page requests with Edge + Playwright, then save it to a local folder. Use when an OpenClaw instance needs to fetch weekly Douyin videos without Windows Task Scheduler, especially for recurring Monday-morning download workflows, saving to Desktop, or turning a verified local workflow into a reusable OpenClaw task.
---

# Douyin Weekly Downloader

Use the bundled Node scripts to fetch a creator's post list, identify the video published on the previous Sunday, and download it locally.

## Workflow

1. Ensure `playwright` is installed in the workspace dependencies.
2. Use `scripts/run_douyin_weekly_download.js` as the main entrypoint.
3. Pass:
   - creator profile URL
   - output directory
   - optional ISO timestamp to control which week counts as “previous Sunday”
4. Review the JSON result:
   - `status: ok` means a video was downloaded
   - `status: no-match` means no post fell inside the computed Sunday range

## Commands

Main command:

```bash
node scripts/run_douyin_weekly_download.js "<douyin-user-url>" "<output-dir>"
```

Example:

```bash
node scripts/run_douyin_weekly_download.js "https://www.douyin.com/user/MS4wLjABAAAAVmG_pTXp3pvTEwF7Cm3te2-s_RDjXsCMf3n4sgs-63u-0xRsmvBdm6gj3rjNKaR-" "C:\\Users\\41573\\Desktop"
```

## Bundled scripts

- `scripts/run_douyin_weekly_download.js`: unified workflow
- `scripts/download_douyin_video.js`: download a single verified video URL
- `scripts/find_douyin_user_sunday_video.js`: inspect a creator profile and list captured posts
- `scripts/capture_douyin.js`: debug raw browser/network capture if Douyin changes behavior

## Notes

- Do not rely on bare HTTP scraping first; open the Douyin page in Edge/Playwright and reuse real page requests.
- Prefer browser-mimic flow over cookie-only CLI extractors when Douyin blocks direct downloads.
- Keep this as a local task/skill. Do not create Windows Task Scheduler entries unless the user explicitly asks.
- If the workflow breaks, debug with `scripts/capture_douyin.js` and inspect `aweme/detail` and `aweme/post` network responses.
