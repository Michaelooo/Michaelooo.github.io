<div align="center">

<a href="https://michaelooo.github.io">
  <img src="public/favicon.svg" width="56" height="56" alt="michaelooo.github.io" />
</a>

# michaelooo.github.io

**Michael Cheng 的个人作品桌面与技术归档**

作品不离首页就能动手试玩，同时收录 2016–2026 年 54 篇技术笔记。

<p>
  <a href="https://michaelooo.github.io"><img src="https://img.shields.io/badge/Live-michaelooo.github.io-181715?style=flat-square" alt="Live Site" /></a>
  <a href="https://github.com/Michaelooo/Michaelooo.github.io/actions/workflows/pages.yaml"><img src="https://img.shields.io/github/actions/workflow/status/Michaelooo/Michaelooo.github.io/pages.yaml?branch=main&style=flat-square&label=Deploy" alt="Deploy Pages" /></a>
  <a href="https://astro.build/"><img src="https://img.shields.io/badge/Astro-7.5-1d5bff?style=flat-square" alt="Astro 7.5" /></a>
  <img src="https://img.shields.io/badge/Runtime-Zero%20Framework-1f8a5b?style=flat-square" alt="Zero Framework Runtime" />
  <a href="https://michaelooo.github.io/archive/"><img src="https://img.shields.io/badge/Archive-54%20Posts%20(2016--2026)-7c4f0d?style=flat-square" alt="54 Archive Posts" /></a>
</p>

**[在线访问](https://michaelooo.github.io)** &nbsp;·&nbsp;
**[技术归档](https://michaelooo.github.io/archive/)** &nbsp;·&nbsp;
**[RSS 订阅](https://michaelooo.github.io/rss.xml)** &nbsp;·&nbsp;
**[主打作品](#主打作品首页直接试玩)** &nbsp;·&nbsp;
**[维护与开发](#维护与本地开发)**

<br />

<a href="https://michaelooo.github.io">
  <img src="docs/preview.jpg" width="100%" alt="michaelooo.github.io 桌面作品墙预览" />
</a>

</div>

---

## 主打作品（首页直接试玩）

不同于常规只摆截图和链接的作品集，首页为 7 个主打作品各做了一张**可交互微缩器物卡**，先动手试，再决定要不要点进线上地址或源码仓库。

| 作品 | 分类 | 首页交互演示 | 直达 |
| --- | --- | --- | --- |
| **笑点电台** · `Laugh FM` | 内容娱乐 · 中文幽默语料 | 复古调频收音机切台、频率指针联动、5,194 条语料分卷一览 | [收听](http://39.107.251.207/laugh/) · [报告](http://39.107.251.207/laugh/report) · [GitHub](https://github.com/Michaelooo/funny-datasets) |
| **llm-usage** | AI Coding · CLI | 实时工作日进度条、5 家大模型渠道配额切换、一键复制 `npx` 命令 | [介绍页](https://michaelooo.github.io/llm-usage/) · [GitHub](https://github.com/Michaelooo/llm-usage) |
| **chrome-rss** | Chrome 扩展 · MV3 | 原文 / AI 摘要 / 双语三态瞬切阅读器示意 | [介绍页](https://michaelooo.github.io/chrome-rss/) · [GitHub](https://github.com/Michaelooo/chrome-rss) |
| **Sift** · `chrome-side-tabs` | Chrome 扩展 · AI | 「一键判断」FLIP 动效归类工作页、摸鱼页与高内存标签 | [介绍页](https://michaelooo.github.io/chrome-side-tabs/) · [GitHub](https://github.com/Michaelooo/chrome-side-tabs) |
| **cc-notify** | AI Coding · 防打扰通知 | 拨动在场开关，演示三道关卡如何决定 Bark 静默或推送 | [介绍页](https://michaelooo.github.io/cc-notify/) · [GitHub](https://github.com/Michaelooo/cc-notify) |
| **Claude 认证答题卡** | AI 认证 · 中文模拟题库 | 2B 铅笔气泡填涂、红笔即时批改（答对夸夸 / 错题解析）与换题 | [模拟刷题](https://michaelooo.github.io/awesome-claude-certifications/) · [GitHub](https://github.com/Michaelooo/awesome-claude-certifications) |
| **钢铁黎明** · `Steel Dawn` | 互动游戏 · 纯前端 | 掌机橄榄绿像素 LCD 迷你坦克，支持开炮清场与暂停降级 | [进入战场](http://39.107.251.207:3000/steel-dawn/) |

> 卡片中的百分比、标签数、示例文章等均标注为示意数据或非官方模拟题，不作为真实运行统计对外表述。

---

## 更多作品与小实验

数据驱动的 3 列作品架，集中收录其他工具与学习沉淀：

| 项目 | 技术栈 | 简介 | 链接 |
| --- | --- | --- | --- |
| **macbook-migrate** | `Shell · VitePress` | 系统化、可复现的 macOS 开发环境迁移指南与自动化备份恢复脚本 | [线上](https://michaelooo.github.io/macbook-migrate/) · [GitHub](https://github.com/Michaelooo/macbook-migrate) |
| **sqllite-view** | `Tauri 2 · React · TS` | 轻量级现代 SQLite 桌面数据库查看工具，打开即查表结构与记录 | [GitHub](https://github.com/Michaelooo/sqllite-view) |
| **100-Day Cognitive Plan** | `Notes · Pages` | 100 天硬核技术认知提升学习笔记，用 AI 辅助归纳可落地的工程概念 | [线上](https://michaelooo.github.io/100-Day-Cognitive-Improvement-Plan/) · [GitHub](https://github.com/Michaelooo/100-Day-Cognitive-Improvement-Plan) |

---

## 设计与工程亮点

- **纯静态与零框架运行时**：基于 [Astro 7](https://astro.build/) 构建，无 React / Vue 等前端运行时，单页 JS gzip 硬性控制在 `< 15 KB`（实测约 `10.5 KB`）。
- **多屏适配与容器查询**：首页按屏宽切换 `1 / 2 / 3` 列（大屏封顶 3 列、容器递进至 `1920px`），卡片内部通过 CSS `@container` 按自身列宽调整排版；归档列表与单篇博客独立维持 `1160px / 780px` 舒适阅读宽度。
- **全站 `⌘K` 命令面板与博客归档**：原生 `<dialog>` 驱动的即时搜索，覆盖全部作品、实验、54 篇归档笔记及快捷动作；`/archive/` 支持按年份分组、分类筛选与关键词检索，并自动降级历史失效外链图片。
- **自动化发布门禁**：每次推送 `main` 由 GitHub Actions 串联执行单测、类型检查、静态构建与 `scripts/verify-site.mjs`（校验归档篇数、凭据/内网 IP 扫描、外链白名单与体积预算）后发布至 GitHub Pages。

---

## 项目结构

```text
.
├── src/
│   ├── data/works.ts              # 作品、小实验与首页微缩演示数据（单一数据源）
│   ├── components/
│   │   ├── widgets/               # 7 张主打作品的可交互微缩器物组件
│   │   ├── CommandPalette.astro   # ⌘K / / 原生 <dialog> 全站命令面板
│   │   ├── FloatingDock.astro     # 底部智能避让悬浮导航
│   │   └── LabShelf.astro         # 「更多作品与小实验」数据驱动网格
│   ├── content/archive/           # 54 篇 Markdown 技术博客归档（2016–2026）
│   ├── pages/                     # 首页、归档列表/文章页、RSS、search-index.json
│   └── styles/                    # tokens / base / desk / archive 样式分层
├── scripts/verify-site.mjs        # 构建产物校验（篇数、隐私边界、体积预算）
├── tests/                         # Node 原生单元测试
└── .github/workflows/pages.yaml   # CI 门禁与 GitHub Pages 自动部署
```

---

## 维护与本地开发

### 新增小实验

在 `src/data/works.ts` 的 `LAB_ITEMS` 追加一条即可，首页 3 列网格与 `⌘K` 搜索索引会自动纳入，无需改动 HTML 或 CSS：

```ts
{
  id: 'new-tool',
  name: 'new-tool',
  summary: '一句话说明它解决什么问题。',
  primaryHref: 'https://michaelooo.github.io/new-tool/',
  repoHref: 'https://github.com/Michaelooo/new-tool',
  stack: 'TypeScript · CLI',
  keywords: ['tool', 'cli'],
}
```

<details>
<summary>新增主打作品或博客归档文章的步骤</summary>

- **新增主打作品**：在 `src/data/works.ts` 的 `CORE_WORKS` 追加元数据 → 在 `src/components/widgets/` 新建对应微缩演示组件 → 在 `src/pages/index.astro` 挂载。注意控制关键词精简，保持 `search-index.json` gzip 小于 `4 KB`。
- **新增博客归档**：在 `src/content/archive/` 添加带标准 frontmatter 的 Markdown 文件（本地配图放 `public/blog-assets/`），并同步更新 `scripts/verify-site.mjs` 中的归档篇数校验值。

</details>

### 本地命令

要求 **Node.js `>= 22.23.4`**（见 `package.json` 的 `engines`）。

| 命令 | 说明 |
| --- | --- |
| `npm install` | 安装项目依赖 |
| `npm run dev` | 启动本地开发服务器 |
| `npm test` | 运行 `tests/*.test.mjs` 单元测试 |
| `npm run check` | 运行 Astro / TypeScript 类型与模板检查 |
| `npm run build` | 生成静态站点到 `dist/` |
| `npm run verify` | 校验归档篇数、隐私边界、HTTP 外链与 JS/索引体积预算 |
| `npm run preview` | 本地预览 `dist/` 构建产物 |

---

<div align="center">
  <sub>Made by <a href="https://github.com/Michaelooo">Michael Cheng</a> · Powered by <a href="https://astro.build/">Astro</a> &amp; GitHub Pages</sub>
</div>
