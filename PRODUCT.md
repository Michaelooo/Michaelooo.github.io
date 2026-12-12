# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

主要访客是从 GitHub 过来的同行：顺着仓库或主页链接点进来，想快速看清 Michael 做过哪些能用的工具，然后点进去试用或看代码。

次要访客未确认。

## Product Purpose

Michael Cheng 的个人作品主页。把做过的工具集中摆出来，让访客不离开首页就能动手试每个主打作品，再决定要不要点进线上地址或仓库；同时把 2016–2023 年的 52 篇技术博客归档收在同一站内，可筛选、可搜索、可订阅。

成功 = 访客在首页试完，就能判断每个工具做什么，并点进真实地址。

## Positioning

作品在首页就能动手试。6 个主打作品各带一个可交互的微缩演示：电台切台、额度面板切换服务商、阅读器三态切换、标签一键归类、通知在场判断、坦克小游戏。不点外链也能看懂它做什么；相邻的个人作品集通常只有截图和链接。

## Operating Context

- 访客在桌面或手机浏览器里打开；站点是纯静态页面，托管在 GitHub Pages。
- 内容维护：新增小实验只在 `src/data/works.ts` 的 `LAB_ITEMS` 追加一条，页面和搜索索引自动纳入；主打作品改 `CORE_WORKS`。
- 发布：push 到 `main` → GitHub Actions 依次跑 `npm test`、`npm run check`、`npm run build`、`npm run verify` → 部署 Pages。
- 本地：`npm run dev` 预览，`npm run preview` 看构建产物。

## Capabilities and Constraints

已有功能：

- 首页：自我介绍，6 个主打作品微缩器物（每行 2 张），「更多作品与小实验」3 列网格（当前 3 项），归档入口。
- 归档列表：52 篇按年份分组，标题、标签、年份即时筛选，分类胶囊，空结果可重置。
- 归档文章页：元信息，相邻篇导航；失效的早期外链图片降级为文字说明。
- 全站搜索：⌘K 命令面板，覆盖作品、实验、归档和两个动作（随机抽一条冷笑话、复制 `npx @michaelooo/llm-usage`），键盘上下选择。
- RSS：`/rss.xml` 输出全部归档。
- 404 页。

硬约束（`npm run verify` 在每次部署前强制）：

- 归档文章页必须正好 52 个。
- 首页 JS gzip < 15360 字节；`search-index.json` gzip < 4096 字节。
- 云地址只允许 `http://39.107.251.207/laugh/`、`http://39.107.251.207/laugh/report`、`http://39.107.251.207:3000/steel-dawn/`；不得出现疑似 token、CSRF 值、指向公开 IP 的 SSH 地址、内网 IP（归档旧文豁免内网 IP）。
- 首页这 3 个 HTTP 链接不得被升级成 HTTPS。
- 被排除的旧文《如何跳过 Gitlab 的权限拉代码》不得出现。
- 技术栈：Astro 5 静态输出，零前端框架运行时。

## Brand Commitments

- 名字 Michael Cheng；handle `@Michaelooo`；站点标签 `michaelooo.github.io`。
- 头像 `public/avatar.jpg`；favicon `public/favicon.svg`。
- 自我描述：「全栈工程师 · AI Coding · 效率工具 · 永远保持好奇心」。
- 语气：中文，第一人称，口语化，带自嘲式幽默（见 `src/data/works.ts` 的 `LAUGH_FM_JOKES`）。
- 作品 tagline 和归档原文是事实文案，改动前先问本人。

## Evidence on Hand

- 6 个主打作品都有线上地址：4 个在 `michaelooo.github.io` 子路径，2 个在 `39.107.251.207`（HTTP）；仓库在 `github.com/Michaelooo/*`。
- 3 个小实验条目，各有地址和仓库。
- 52 篇归档原文在 `src/content/archive/`。
- 头像、favicon。
- 卡片里的数字只是示意（本人确认）：额度百分比、41 个标签、680MB、语料分项条数、RSS 示例文章等，不得当作真实统计或成绩对外表述。
- 没有的：没有访客数据，没有用户评价或案例，没有联系方式（站内只有 GitHub 外链）。

## Product Principles

1. 先能试，再决定：每个主打作品都要在首页给出可动手的演示。
2. 只摆真实可访问的东西：每个条目必须有能打开的线上地址或仓库。
3. 示意数据不冒充成绩：演示数字读起来是示意，不写成真实统计。
4. 轻是硬约束：体积预算和零框架运行时是产品约束，不是优化项。
5. 隐私不放宽：白名单和凭据扫描是发布闸门，不为展示效果放宽。

## Accessibility & Inclusion

- 已有：跳到主内容链接，键盘可用的搜索与筛选，`aria-pressed` / `aria-live`，`prefers-reduced-motion` 分支。
- `src/styles/tokens.css` 注释标注正文对比度 ≥ 4.5:1（未复验）。

## Open Decisions

- 归档是否继续新增：未定。52 这个数字写死在 `scripts/verify-site.mjs`、`src/components/FloatingDock.astro`、`src/layouts/BaseLayout.astro`、`src/components/CommandPalette.astro`、`src/pages/404.astro`、`src/pages/archive/[slug].astro`；增删文章要同步改这些地方，否则 `npm run verify` 失败。
- 联系方式：是否加邮箱或社交账号未定；目前只有 GitHub 外链。
- 无障碍标准：是否以 WCAG AA 作为硬性验收未定。
- 次要访客：招聘方、老读者是否要兼顾未定。
