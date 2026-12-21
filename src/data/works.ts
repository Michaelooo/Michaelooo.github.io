export interface CoreWork {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  tagline: string;
  primaryHref: string;
  repoHref?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  keywords: string[];
  /** 首页卡头标「先玩这个」，用来打破卡片的等权 */
  lead?: boolean;
}

export interface LabItem {
  id: string;
  name: string;
  summary: string;
  primaryHref: string;
  repoHref: string;
  stack: string;
  keywords: string[];
}

export const PROFILE = {
  name: 'Michael Cheng',
  handle: '@Michaelooo',
  siteLabel: 'michaelooo.github.io',
  tagline: '全栈工程师 · AI Coding · 效率工具 · 永远保持好奇心',
  avatar: '/avatar.jpg',
  githubUrl: 'https://github.com/Michaelooo',
} as const;

export const CORE_WORKS: CoreWork[] = [
  {
    id: 'laugh-fm',
    name: '笑点电台',
    subtitle: 'Laugh FM · funny-datasets',
    category: '内容娱乐 · 中文幽默语料',
    tagline: '基于自建 5,194 条中文幽默语料仓的每日十条冷笑话评测电台与公开专题报告，Node 22 零依赖驱动。',
    primaryHref: 'http://39.107.251.207/laugh/',
    secondaryHref: 'http://39.107.251.207/laugh/report',
    secondaryLabel: '专题报告',
    repoHref: 'https://github.com/Michaelooo/funny-datasets',
    keywords: ['laugh', 'fm', 'radio', 'joke', 'funny-datasets', 'dataset', 'corpus', 'meme', '冷笑话', '电台', '语料', '数据集', '段子', '幽默', '评测'],
    lead: true,
  },
  {
    id: 'llm-usage',
    name: 'llm-usage',
    subtitle: 'Terminal LLM Quota Monitor',
    category: 'AI Coding · CLI',
    tagline: '终端一行盯紧 5 家大模型额度、工作日进度与本地 Token 消耗趋势，纯本地运行、凭据零上传。',
    primaryHref: 'https://michaelooo.github.io/llm-usage/',
    repoHref: 'https://github.com/Michaelooo/llm-usage',
    keywords: ['cli', 'tui', 'llm', 'claude', 'codex', 'kimi', 'glm', 'grok', 'quota', '额度', '配额', 'token', '用量'],
  },
  {
    id: 'chrome-rss',
    name: 'chrome-rss',
    subtitle: 'Modern MV3 Feed Reader',
    category: 'Chrome 扩展 · MV3',
    tagline: '灵感来自 Feedbro 的现代三栏 RSS 阅读器，内置 AI 摘要、双语对照翻译、每日简报与多服务商容错测速。',
    primaryHref: 'https://michaelooo.github.io/chrome-rss/',
    repoHref: 'https://github.com/Michaelooo/chrome-rss',
    keywords: ['chrome', 'rss', 'extension', 'mv3', 'feed', 'ai', '阅读器', '摘要', 'feedbro', '翻译', '双语', '简报', '订阅'],
  },
  {
    id: 'chrome-side-tabs',
    name: 'Sift',
    subtitle: 'chrome-side-tabs · AI 标签管家',
    category: 'Chrome 扩展 · AI',
    tagline: '不替你排标签，替你判断标签：揪出摸鱼和吃内存页，整理结果直写 Chrome 原生标签组。',
    primaryHref: 'https://michaelooo.github.io/chrome-side-tabs/',
    repoHref: 'https://github.com/Michaelooo/chrome-side-tabs',
    keywords: ['sift', 'tabs', 'chrome', 'side panel', 'ai', '标签', '分组', '摸鱼', '内存', '侧边栏', 'tab'],
  },
  {
    id: 'cc-notify',
    name: 'cc-notify',
    subtitle: 'Smart AI Coding Push via Bark',
    category: 'AI Coding · 防打扰通知',
    tagline: 'AI 写代码需要你拍板时推到手机；过三道在场关卡——盯着屏幕时安静，离开工位才响。',
    primaryHref: 'https://michaelooo.github.io/cc-notify/',
    repoHref: 'https://github.com/Michaelooo/cc-notify',
    keywords: ['notify', 'bark', 'claude code', 'codex', 'cursor', 'opencode', '通知', '提醒', '推送', '手机', '防打扰', '离开'],
  },
  {
    id: 'claude-certifications',
    name: 'Claude 认证答题卡',
    subtitle: 'awesome-claude-certifications · 151 题',
    category: 'AI 认证 · 中文模拟题库',
    tagline: '把 151 道 Claude 认证中文模拟题做成会自己批改的答题卡：覆盖 6 项认证模考、720 分估算、答对夸夸，错题附可直接交给 Agent 的追问提示词。',
    primaryHref: 'https://michaelooo.github.io/awesome-claude-certifications/',
    repoHref: 'https://github.com/Michaelooo/awesome-claude-certifications',
    keywords: ['ccdv', '刷题', '考试'],
  },
  {
    id: 'steel-dawn',
    name: '钢铁黎明',
    subtitle: 'Steel Dawn · HTML5 Canvas',
    category: '互动游戏 · 纯前端',
    tagline: '打开即玩的 HTML5 Canvas 经典坦克大战，桌面键盘与手机触控双适配，随时轰两炮解压。',
    primaryHref: 'http://39.107.251.207:3000/steel-dawn/',
    keywords: ['game', 'canvas', 'tank', 'steel dawn', '坦克大战', '小游戏', '坦克', '解压', 'html5'],
  },
];

// 后续新增工具直接在这里追加一项，首页「更多作品与小实验」网格会自动按 3 列往下续排
export const LAB_ITEMS: LabItem[] = [
  {
    id: 'macbook-migrate',
    name: 'macbook-migrate',
    summary: '系统化、可复现的 macOS 开发环境迁移指南与自动化备份恢复脚本。',
    primaryHref: 'https://michaelooo.github.io/macbook-migrate/',
    repoHref: 'https://github.com/Michaelooo/macbook-migrate',
    stack: 'Shell · VitePress',
    keywords: ['mac', 'macos', 'migrate', '迁移', '环境'],
  },
  {
    id: 'sqllite-view',
    name: 'sqllite-view',
    summary: '轻量级现代 SQLite 桌面数据库查看工具，打开即查表结构与记录。',
    primaryHref: 'https://github.com/Michaelooo/sqllite-view',
    repoHref: 'https://github.com/Michaelooo/sqllite-view',
    stack: 'Tauri 2 · React · TS',
    keywords: ['sqlite', 'db', 'tauri', 'database', '数据库'],
  },
  {
    id: 'cognitive-100',
    name: '100-Day Cognitive Plan',
    summary: '100 天硬核技术认知提升学习笔记，用 AI 辅助归纳可落地的工程概念。',
    primaryHref: 'https://michaelooo.github.io/100-Day-Cognitive-Improvement-Plan/',
    repoHref: 'https://github.com/Michaelooo/100-Day-Cognitive-Improvement-Plan',
    stack: 'Notes · Pages',
    keywords: ['100', 'learning', 'cognitive', '认知', '学习计划'],
  },
];

export const LLM_PROVIDERS = [
  {
    id: 'claude',
    name: 'Claude',
    plan: 'Pro / Max',
    used: 68,
    windowLabel: '5h 滚动窗口',
    resetHint: '1h 42m 后回满',
    delta: '+4.2%',
    detail: 'config.yaml 热重载就绪 · 本地 Token 统计',
    tone: '#146340',
  },
  {
    id: 'codex',
    name: 'Codex',
    plan: 'ChatGPT Plus',
    used: 41,
    windowLabel: '周额度池',
    resetHint: '余量充裕',
    delta: '+1.8%',
    detail: '支持多账号实例 · 凭据 600 权限脱敏',
    tone: '#1D5BFF',
  },
  {
    id: 'kimi',
    name: 'Kimi',
    plan: 'Coding',
    used: 24,
    windowLabel: '5h / 周 / 月三闸',
    resetHint: '低负载待命',
    delta: '+0.6%',
    detail: '三道额度闸门同屏展示 · 实时变化量',
    tone: '#2A7A68',
  },
  {
    id: 'glm',
    name: 'GLM',
    plan: 'Coding Pro',
    used: 53,
    windowLabel: '套餐端点',
    resetHint: '本地 Cookie 脱敏',
    delta: '+2.5%',
    detail: '仅本机直查接口 · 绝不上传云端',
    tone: '#8A5200',
  },
  {
    id: 'grok',
    name: 'Grok',
    plan: 'SuperGrok',
    used: 15,
    windowLabel: '按需启用',
    resetHint: '随时热重载',
    delta: '+0.0%',
    detail: '按需开关 · 支持 --update 安全自更新',
    tone: '#5F5B53',
  },
] as const;

export const LAUGH_FM_JOKES = [
  { freq: 'FM 91.4', text: '为什么程序员总分不清万圣节和圣诞节？因为 Oct 31 == Dec 25。' },
  { freq: 'FM 94.2', text: '我问 AI 会不会取代程序员，它说放心，客户先把需求说清楚再说。' },
  { freq: 'FM 96.8', text: '删掉一行“看着没用”的注释，线上立刻挂了——原来那是宇宙加载顺序的承重墙。' },
  { freq: 'FM 98.1', text: '买了十本效率书想治拖延症，现在它们整整齐齐压在 Kindle 最底层。' },
  { freq: 'FM 100.3', text: '如果“我电脑上能跑”能申请专利，这行业一半人早就财务自由了。' },
  { freq: 'FM 101.7', text: '世界上只有 10 种人：懂二进制的，和不懂二进制的。' },
  { freq: 'FM 103.5', text: '早睡早起身体好，道理我都懂，但凌晨两点改完的 bug 格外顺眼。' },
  { freq: 'FM 104.9', text: '给变量起名字花了二十分钟，写逻辑花了三分钟，最后还是叫 data2。' },
  { freq: 'FM 106.2', text: '同事说这个需求很小，就加一个按钮——通常这意味着要动三个微服务。' },
  { freq: 'FM 107.6', text: '每次说“这次重构完就不折腾了”，都像极了健身房办卡那天的誓言。' },
  { freq: 'FM 108.4', text: '真正的效率控：花三小时写自动化脚本，省下每天三十秒的重复点击。' },
  { freq: 'FM 109.1', text: '刚把 41 个浏览器标签全关了，脑子一瞬间轻了二两，下一秒又打开了 12 个。' },
] as const;

// 语料分卷在卡片上只作为一行静态说明，不占交互
export const FUNNY_DATASET_VOLUMES = [
  { short: '主语料', count: '4,409' },
  { short: '梗图', count: '326' },
  { short: '微博采样', count: '459' },
] as const;

export const CHROME_RSS_MODES = [
  {
    id: 'original',
    label: '原文',
    headline: 'Designing Tactile Interfaces That Feel Instant',
    body: 'Good tools disappear under your fingers. Local IndexedDB caching plus 3-pane keyboard navigation keeps every feed at 0ms.',
    meta: '38 unread · Local IndexedDB · 后台自动刷新',
  },
  {
    id: 'summary',
    label: 'AI 摘要',
    headline: '核心洞察：好工具要“零延迟、不抢戏”',
    body: '① 本地存储消除加载等待；② 三栏 + 快捷键把阅读变肌肉记忆；③ 主备多服务商容错测速，超时限流自动无缝切换。',
    meta: 'AI 摘要示例 · 3 条要点 · 多服务商基准测速',
  },
  {
    id: 'bilingual',
    label: '双语',
    headline: 'Designing Tactile Interfaces / 设计有手感的界面',
    body: 'Good tools disappear under your fingers. 趁手的工具会在指尖隐身，只留下顺滑的阅读节奏。',
    meta: 'AI 分段对照 · 支持原文 / 中译 / 双语瞬切',
  },
] as const;

export const SIFT_DEMO_TABS = [
  { title: 'Astro 5 Content Layer Docs', group: 'keep', groupLabel: '保留', hint: '正在用' },
  { title: '10分钟看完冷门悬疑片', group: 'slack', groupLabel: '摸鱼', hint: '开了 3 天' },
  { title: 'Figma Design System', group: 'heavy', groupLabel: '释放内存', hint: '吃内存 · 680MB' },
  { title: 'PR #128 · Diff Review', group: 'keep', groupLabel: '保留', hint: '活跃工作' },
  { title: '双十一机械键盘横评', group: 'slack', groupLabel: '摸鱼', hint: '逛完可关' },
  { title: 'localhost:4321 · Preview', group: 'keep', groupLabel: '保留', hint: '本地调试' },
] as const;

// 精选自 awesome-claude-certifications 的 4 道中文模拟题，用于首页答题卡试玩
export const CLAUDE_CERT_QUESTIONS = [
  {
    exam: 'CCDV-F · Claude Code',
    stem: '哪个选项能让 Claude Code 在 CI 任务里运行时不用等待输入？',
    options: ['交互模式', '-p（print）参数', '/memory', 'Plan 模式'],
    answer: 1,
    reason: '无头运行用 -p，这样任务不会因为等人而卡住。',
    praise: '稳。这题在你手里就是个送分题。',
  },
  {
    exam: 'CCAR-F · Skills',
    stem: '一个 Skill 产生大量探索输出，把主对话弄得一团乱。哪个 frontmatter 设置有帮助？',
    options: ['argument-hint', 'paths', 'context: fork', 'allowed-tools'],
    answer: 2,
    reason: 'context: fork 让 Skill 隔离运行，保持主上下文干净。',
    praise: '这题你都会，我直接原地转圈。',
  },
  {
    exam: 'CCDV-F · 应用与集成',
    stem: '客户端对每个失败请求都立即重试三次。哪些错误完全不应该重试？',
    options: ['429 限流', '超时', '400 无效请求', '过载错误'],
    answer: 2,
    reason: '400 每次都会以同样方式失败，应直接修请求；限流和过载用退避重试。',
    praise: '这个坑你没踩，说明是真懂，不是蒙的。',
  },
  {
    exam: 'CCAR-F · 代码审查',
    stem: '谁应该审查一个 Claude 会话刚写的代码？',
    options: ['一个拥有全新上下文的独立实例', '同一个会话', '同一个会话，提高 temperature', '没有人'],
    answer: 0,
    reason: '同一会话里的自我审查很弱，因为它保留着自己的推理。',
    praise: '漂亮，这种细节题都能拿下，正式考试对你只是走个流程。',
  },
] as const;
