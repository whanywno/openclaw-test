# 抖音产品君每周下载任务

## 目标
每周一执行一次：
1. 打开“产品君”主页
2. 抓取作品列表
3. 找到“上周日”发布的视频
4. 下载到桌面

## 当前已验证
- 可通过 Edge + Playwright 模仿页面/插件请求方式下载单条抖音视频
- 可从产品君主页抓取作品列表
- 已确认主页：
  - https://www.douyin.com/user/MS4wLjABAAAAVmG_pTXp3pvTEwF7Cm3te2-s_RDjXsCMf3n4sgs-63u-0xRsmvBdm6gj3rjNKaR-

## 输入
- 用户主页链接
- 目标日期（默认：上周日，Asia/Shanghai）
- 输出目录（默认：桌面）

## 现有脚本
- `scripts/download_douyin_video.js`：下载单条视频
- `scripts/find_douyin_user_sunday_video.js`：抓取主页作品列表
- `scripts/capture_douyin.js`：调试抓包用

## 待补全
- 合并成一个统一入口脚本
- 产出适合给另一个 OpenClaw 使用的 skill 包

## 约束
- 不使用 Windows 任务计划
- 保留为本地任务/技能，不直接注册系统级定时器
