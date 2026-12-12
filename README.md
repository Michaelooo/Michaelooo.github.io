# michaelooo.github.io

Michael Cheng 的个人作品主页，基于 [Astro 5](https://astro.build/) 静态构建，零前端框架运行时，搭配 52 篇历史博客归档（2016–2023）。

- 线上地址：[https://michaelooo.github.io](https://michaelooo.github.io)

## 后续如何新增作品

首页采用两层结构：上方是 6 个主打作品的定制微缩器物（每行 2 张），下方是数据驱动的「更多作品与小实验」3 列网格。

以后每写一个新工具，只需在 `src/data/works.ts` 的 `LAB_ITEMS` 数组里追加一条对象，页面和搜索索引都会自动纳入，无需改 HTML 或 CSS：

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

## 本地命令

```sh
npm install
npm run dev      # 本地开发预览
npm run test     # 运行单元测试
npm run check    # Astro / TypeScript 类型检查
npm run build    # 生成静态站点到 dist/
npm run verify   # 校验归档数量、隐私边界、HTTP 外链与 JS 体积预算
npm run preview  # 本地预览构建产物
```
