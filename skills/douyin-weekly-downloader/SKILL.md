---
name: douyin-weekly-downloader
description: Download videos from any Douyin creator profile by opening the public profile page in Edge + Playwright, capturing real Douyin web API responses, selecting a target post, and saving the video locally. Use when an OpenClaw instance needs a reusable Douyin profile downloader skill for arbitrary creator homepages, especially for workflows like downloading the latest post, downloading the previous Sunday's post, validating whether a profile published on a target week, or turning a verified manual workflow into a reusable local task.
---

# Douyin Profile Downloader

Use the bundled Node scripts to inspect any Douyin creator homepage, list captured posts, choose a target video, and download it locally.

## Workflow

1. Ensure `playwright` is installed in the workspace dependencies.
2. Use `scripts/run_douyin_profile_download.js` as the generic entrypoint.
3. Pass:
   - creator profile URL
   - output directory
   - selection mode: `latest` or `previous-sunday`
   - optional ISO timestamp to control which week counts as “previous Sunday”
4. Review the JSON result:
   - `status: ok` means a video was downloaded
   - `status: no-match` means no post matched the requested rule

## Commands

Download the latest video from any profile:

```bash
node scripts/run_douyin_profile_download.js "<douyin-user-url>" "<output-dir>" latest
```

Download the previous Sunday's video from any profile:

```bash
node scripts/run_douyin_profile_download.js "<douyin-user-url>" "<output-dir>" previous-sunday
```

Backward-compatible weekly command:

```bash
node scripts/run_douyin_weekly_download.js "<douyin-user-url>" "<output-dir>"
```

Inspect captured posts before downloading:

```bash
node scripts/find_douyin_user_sunday_video.js "<douyin-user-url>"
```

Download a known single Douyin video URL directly:

```bash
node scripts/download_douyin_video.js "<douyin-video-url>" "<output-dir>"
```

## Bundled scripts

- `scripts/run_douyin_profile_download.js`: generic profile-based downloader for arbitrary creators
- `scripts/run_douyin_weekly_download.js`: compatibility wrapper for the previous-Sunday workflow
- `scripts/download_douyin_video.js`: download one verified video URL directly
- `scripts/find_douyin_user_sunday_video.js`: inspect captured posts and identify the previous-Sunday target
- `scripts/capture_douyin.js`: debug raw browser/network capture if Douyin changes behavior
- `scripts/douyin_profile_lib.js`: shared helper library for profile scraping and downloading

## Notes

- Accept any public Douyin creator homepage URL; do not hardcode a creator.
- Prefer browser-mimic flow over cookie-only CLI extractors when Douyin blocks direct downloads.
- Keep this as a local task/skill. Do not create Windows Task Scheduler entries unless the user explicitly asks.
- If the workflow breaks, debug with `scripts/capture_douyin.js` and inspect `aweme/detail` and `aweme/post` network responses.
- If the user wants recurring downloads for a specific creator, store that creator URL outside the skill itself (for example in a cron job payload or a local task config), not in the skill code.
