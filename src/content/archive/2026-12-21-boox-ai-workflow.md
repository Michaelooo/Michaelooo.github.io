---
title: "把 AI 接进文石 BOOX：让 Mac 替墨水屏多长一个脑子"
date: 2026-12-21
categories: ["工具"]
tags: ["Boox", "AI", "Claude Code", "KOReader", "e-ink"]
readingMinutes: 10
---

![把 AI 接进文石 BOOX](/blog-assets/boox/00-cover.png)

> **一句话结论：别在 2GB 内存的墨水屏上折腾本地模型。把 Claude Code / Codex 留在 Mac 端，用 `boox` 命令加 ADB 当手，让 AI 管同步、编书、改阅读器、做复盘；文石只负责显示、翻页和记进度。**

我在 6 寸的 BOOX Poke5S（BOOX OS 4.0 / Android 11）上把这套流程跑通并稳定用了一段时间。这台机器只有四核 QCS2290 和 2GB 内存，系统 WebView 还是老版本——让它自己跑 AI App 不现实，但把它当成 Mac 的「第二块书屏」，再让 Mac 端的 AI 来做重活，反而把阅读体验拉满：

- **AI 管设备**：插线后一句「同步一下」，AI 自己跑 `boox status`、唤醒同步、等 100% 自动停机；
- **AI 管内容**：把 RSS、长文、PDF 整理成排版干净、带导读的中文 EPUB，丢进书库自动上屏；
- **AI 改阅读器**：读 KOReader 源码写用户补丁，把不顺手的手势、字号、刷新逻辑改掉；
- **AI 做复盘**：把划线笔记拉回 Mac，整理成摘要与卡片。

## 1. 为什么 AI 应该放在 Mac 端

墨水屏擅长的是「显示」和「专注」，不擅长算力、内存和复杂交互。把 AI 放在设备上有三个现实问题：Poke5S 这类小屏机跑不动本地模型；装一个聊天 App 会打断阅读；老 WebView 上很多现代网页能力也不可用。

反过来，Mac 端已经有完整环境：文件、shell、Syncthing、adb、scrcpy、Claude Code / Codex。让 AI 直接操作这些工具，墨水屏保持「哑终端」状态，反而最稳：

| 层 | 在哪 | 负责什么 |
| --- | --- | --- |
| AI 编辑 / 运维 | Mac | 筛选与编书、改 KOReader 配置与补丁、排障 |
| 控制面 | Mac + USB / Wi-Fi | `boox` 命令、adb、scrcpy |
| 同步面 | Syncthing | Mac 与文石之间双向镜像书库 |
| 阅读面 | 文石 | KOReader + ZenOS 显示、翻页、记进度 |

## 2. 先给 AI 造一个「设备控制台」

AI 能不能干活，取决于你有没有把设备操作封装成它看得懂、敢执行的命令。

### 2.1 三个底座装好

在 Mac 上装好 Syncthing、adb 和 scrcpy：

```bash
brew install syncthing android-platform-tools scrcpy
brew services start syncthing
```

在文石上打开「USB 调试模式」，插线授权后，把常用操作封成一个 `~/bin/boox` 脚本（核心逻辑是 `adb reverse tcp:22000 tcp:22000` 建 USB 隧道、`adb shell am broadcast` 唤醒/停止 Syncthing-Fork、以及 `scrcpy` 代操）：

| 命令 | 作用 |
| --- | --- |
| `boox status` | 看 Syncthing 健康状态、书库文件数、设备连接 |
| `boox sync` | 插线一键同步：唤醒文石端 → 等到 100% → 自动停机省电 |
| `boox screen` | 用 Mac 键鼠代操文石，装 APK、调设置、输密码 |
| `boox push` | 不走 Syncthing 的纯 USB 单向推送兜底 |

底层同步链路还是那套：Mac 的 `~/Books/Boox` 通过 Syncthing 双向同步到文石 `/sdcard/Books`，文石端用 Syncthing-Fork 的广播控制接口启停。

![Syncthing 三通道同步与一键同步闭环](/blog-assets/boox/01-sync-three-channels.png)

文石端把 Mac 设备地址设为 `tcp://127.0.0.1:22000,dynamic`，它会自动在 USB 离线隧道（公司插线）、局域网直连（家里）、公网发现与加密中继（手机热点）之间选路。Syncthing-Fork 相比已停更的原版安卓端，多了存储权限桥接、运行条件调度和广播控制接口三块壳层能力：

![Syncthing-Fork 核心原理与文石双层剖面](/blog-assets/boox/02-syncthing-fork-architecture.png)

> **BOOX OS 4.0 必踩坑**：系统默认「安装 APP 后自动启用冻结」。装完 Syncthing-Fork 和 KOReader 后，一定要进 `应用管理 → 冻结设置` 取消勾选；另外在 `设置 → 行为 → 通过广播控制服务` 打开广播。这两个开关一开，AI 才能通过 adb 把设备叫醒。

### 2.2 给 AI 写一份设备说明

在书库目录或你的工作目录放一份 `AGENTS.md`（Claude Code 认 `CLAUDE.md` 也行），把设备型号、命令和边界写死，AI 就不用每次猜：

```markdown
# 文石 BOOX 操作约定

设备：BOOX Poke5S（Android 11，USB 调试已授权），只在插线时执行 ADB 操作。

- 状态检查：`boox status`
- 插线同步：`boox sync`（完成后会自动停止 Syncthing-Fork）
- 电脑代操：`boox screen`
- 兜底推送：`boox push <文件>`

边界：
- 只读写 `~/Books/Boox` 和文石 `/sdcard/Books`，不要碰 `/sdcard` 其他目录。
- 不卸载、不停用文石系统应用；装 APK、改系统设置前先说明操作。
- 删除或覆盖文件前先确认；误删可以从 `~/Books/Boox/.stversions/` 找回。
- 不读取、不回显任何 API Key、Cookie 或账号凭据。
```

有了这份说明，日常就可以直接给 AI 下自然语言指令：

| 你想做的事 | 对 AI 说的话 | 它实际会调用 |
| --- | --- | --- |
| 同步新书 | 插线了，把 Mac 书库同步到文石，完成后告诉我错误数 | `boox status` → `boox sync` |
| 检查连接 | 文石连上了吗？没连上是什么状态？ | `adb devices`、`boox status` |
| 装个工具 App | 帮我装这个 APK，装完记得解冻并授权 | `adb install`、`appops`、`pm grant` |
| 修阅读器 | KOReader 里底边上滑老回桌面，帮我改个手势补丁 | 读 Lua 源码 → 写补丁 → `adb push` |
| 排障 | 同步卡住了，看下日志并定位问题 | `boox status`、`adb logcat -d` |

## 3. 让 AI 管内容：从信息源到文石的 EPUB 流水线

这是这套方案里最能拉开差距的一层：**把「找书、传书」变成「让 AI 把本周该读的东西编成一本书」。**

![AI 接进文石 BOOX 的四层工作流](/blog-assets/boox/03-ai-reading-pipeline.png)

### 3.1 信息怎么进来

在 Mac 上建一个待读目录，比如 `~/Inbox/reading/`，把来源都往里丢：

- RSS / 订阅工具导出的文章（Markdown 或 HTML 都行）；
- 浏览器里保存的长文、PDF 报告；
- 你自己收藏但一直没看的资料。

AI 每次只看这个目录，不碰全文库，边界清晰。

### 3.2 一句话让 AI 编成 EPUB

可以把这个提示词直接交给 Claude Code 或 Codex：

```text
你是我的阅读编辑。请扫描 ~/Inbox/reading/ 里本周新增的文章：

1. 按主题分成 2–3 组，每组挑最值得读的 3–5 篇，去掉重复和低信息量的内容；
2. 缩写成一本中文 EPUB，输出到 ~/Books/Boox/社科历史与纪实/未读/：
   - 书名：按本周主题起，文件名用「2026-W51-主题.epub」
   - 目录：封面、编者导读、每篇文章（保留原文链接和标题）、延伸阅读
   - 每篇文章前面写 150–250 字导读：它解决什么问题、值不值得读
3. 6 寸墨水屏排版：正文中文衬线、行距 1.5、段首不缩进、少用大表格、代码块自动换行；
4. 生成后先自检：mimetype 未压缩、目录和 spine 完整、图片都有替代文本；
5. 最后执行 boox sync，完成后汇总：选了哪些文章、生成了什么文件、同步是否 0 错误。

不要改动原始文章，不要访问待读目录以外的文件。
```

如果本机没装 pandoc / Calibre，直接让 AI 用 Python 标准库写一个最小 EPUB 生成器就行：EPUB 本质上是一个 ZIP，包含未压缩的 `mimetype`、`META-INF/container.xml`、OPF 包定义、NAV 目录和 XHTML 章节。一次任务写一个小脚本，比装一套重型工具更轻。

### 3.3 真正的好处在「自动归档」

读完的书在 Mac 上从 `未读/` 移到 `已读/`，Syncthing 会复用块级哈希同步，几乎不产生额外流量；KOReader 的进度和划线按文件内容哈希保存，移动目录、改文件名都不会丢。把这一步也交给 AI，书库就基本不需要手动整理：

```text
检查 ~/Books/Boox 里这周新增的书：
- 已读完的书（有划线或进度 100%）移到对应分类的「已读/」；
- 还没读的保留在「未读/」；
- 用一句话总结每本已读书的划线主题，追加到 ~/Books/Boox/已读笔记.md；
- 不要删除任何文件，最后运行 boox sync。
```

## 4. 让 AI 改阅读器：读源码写 KOReader 补丁

Poke5S 上我换掉了自带 NeoReader，用 KOReader + ZenOS 做主力：KOReader 是 C++/LuaJIT 原生直绘，实测内存约 138 MB，比自带 NeoReader 的约 267 MB 轻不少，源码还对 Poke5S 有 `ONYX_POKE5S` 的刷新与前光适配。

但真正让 AI 派上用场的，是 **KOReader 的用户补丁机制**。它的源码和配置都是 Lua，AI 读起来毫无障碍，可以按你的手感写补丁，而不必等上游更新。

### 4.1 一个真实例子：正中轻点呼出菜单

BOOX OS 4.0 的全局「底边上滑回桌面」手势会和 ZenOS 默认的「底边上滑呼出菜单」打架。把下面脚本存到 `/sdcard/koreader/patches/2-center-tap-zenos-menu.lua`，改成轻点屏幕正中呼出 ZenOS 阅读总控：

```lua
local Device = require("device")
local Event = require("ui/event")
local ReaderMenu = require("apps/reader/modules/readermenu")

local orig_initGesListener = ReaderMenu.initGesListener
function ReaderMenu:initGesListener()
    orig_initGesListener(self)
    if not Device:isTouchDevice() then return end
    self.ui:registerTouchZones({
        {
            id = "zen_center_tap_page_browser",
            ges = "tap",
            screen_zone = {
                ratio_x = 0.28,
                ratio_y = 0.22,
                ratio_w = 0.44,
                ratio_h = 0.56,
            },
            overrides = {
                "tap_forward",
                "tap_backward",
                "readermenu_tap",
                "readermenu_ext_tap",
            },
            handler = function()
                if self.ui:handleEvent(Event:new("ShowZenUIPageBrowser")) then
                    return true
                end
                return self:onTapShowMenu()
            end,
        },
    })
end
```

对应的指令可以直接说：

```text
读一下 KOReader 源码里 ReaderMenu 的手势注册逻辑，以及 /sdcard/koreader/patches 下的现有补丁。
帮我写一个用户补丁：屏幕正中 44%×56% 区域轻点呼出 ZenOS 阅读总控，左右边缘仍然翻页。
改完先用 adb push 到 /sdcard/koreader/patches/，重启 KOReader 后告诉我怎么验证。
```

### 4.2 让 AI 调参数，而不是自己背配置

KOReader 的配置在 `/sdcard/koreader/settings.reader.lua`，ZenOS 在 `/sdcard/koreader/settings/ZenOS/config.lua`。与其手动翻菜单，不如让 AI 改配置前先备份、改完做 diff：

| 配置项 | 推荐值 | 作用 |
| --- | --- | --- |
| `language` / `text_lang_fallback` | `zh_CN` / `zh-CN` | 简体中文界面 + 中文标点压缩与断行 |
| `home_dir` | `/storage/emulated/0/Books` | 打开直接进书库目录 |
| `document_metadata_folder` | `hash` | 进度与划线按内容哈希保存，移目录不丢进度、无 `.sdr` 文件 |
| `start_with` | `last` | 重启或切回 KOReader 直接续读上次那页 |
| `cre_font` / `fallback_font` | `Noto Serif CJK SC` / `Noto Sans CJK SC` | 中文排版更稳；6 寸屏可配字号 22、行距 130、左右边距 18 |
| `full_refresh_frequency` | `12` | 每 12 页全刷一次，其余局部快刷，减少残影 |
| ZenOS `dict_quick_lookup.show_labels` / `highlight_lookup.show_labels` | `true` | 长按正文弹出的查词/划线栏显示中文文字标签 |

```text
先 adb pull /sdcard/koreader/settings.reader.lua 备份一份，再帮我把中文排版改成：
思源宋体为主、思源黑体回退、字号 22、行距 130、左右边距 18、每 12 页全刷。
ZenOS 的查词和划线工具栏显示中文标签。改完对比 diff，并提醒我重启 KOReader。
```

字体也不用一股脑全搬过去：只保留文石系统里 7 个高质量中文字体（思源宋体/黑体、方正字体等）推到 `/sdcard/koreader/fonts/`，避免 150 多个外语系统字体把选单撑爆。

## 5. 让 AI 做设备运维与排障

这套链路里最常见的坑都很适合直接丢给 AI，因为它能连着读命令输出、改配置、再验证：

| 现象 | 原因 | 让 AI 怎么查 / 怎么修 |
| --- | --- | --- |
| 新装 APK 打不开，`resolve-activity` 报 `No activity found` | BOOX OS 4.0 默认安装后自动冻结 | 进 `应用管理 → 冻结设置` 取消冻结；让 AI 提醒你这一步 |
| 文石不响应 `adb shell am broadcast` | 没开「通过广播控制服务」 | 核对 `设置 → 行为 → 通过广播控制服务` |
| `adb devices` 显示 `unauthorized` | 屏幕授权弹窗没确认或被锁屏挡住 | 解锁勾选「一律允许」；让 AI 执行 `adb kill-server` 后重试 |
| `syncthing-app` Cask 首次启动卡死 | macOS 签名应用策略阻塞 | 不装 Cask，用 `brew install syncthing` + `brew services` |
| 误删书 | 双向同步会传播删除 | 从 `~/Books/Boox/.stversions/` 拖回（保留 30 天） |
| 两端同时改同一 PDF 产生 `.sync-conflict-*` | 双向冲突保护保留两份 | 保留新版删冲突副本；只需单向传书时把 Mac 端改成「仅发送」 |
| 同步完成但书库看不到新目录 | 文石书库索引未刷新 | 书库右上角「扫描书籍」或切换一次视图 |

给 AI 的排障指令可以很直接：

```text
文石插线了。依次运行 boox status 和 adb devices，把输出里的异常找出来：
- 如果是 unauthorized，告诉我怎么在屏幕确认授权；
- 如果是 Syncthing 没连上，检查 Mac 端服务和文石端广播开关；
- 不要删除任何书或配置，先给结论和修复命令，我确认后再执行。
```

## 6. 让 AI 陪读：划线回传与复盘

KOReader 的划线、批注和阅读进度都在 `/sdcard/koreader/hashdocsettings/`，读完后可以让 AI 通过 `adb pull` 把对应数据拉回 Mac，转成 Markdown 摘要：

```text
把这周读完的书的 KOReader 划线拉回 ~/Books/Boox/notes/：
- 按书生成一个 Markdown，保留章节、划线原文和页码；
- 在每章后面用 3–5 条总结提炼这章观点；
- 最后生成一篇本周阅读周报，追加到 ~/Books/Boox/已读笔记.md；
- 原始数据只读，不要修改文石上的文件。
```

这样文石只负责「划线」这个最轻的动作，整理、归档、二次检索都交给 Mac 端 AI。下周再读同主题的书时，可以让 AI 带上这份笔记一起做导读。

## 7. 一天怎么用

| 场景 | 你要做的 | AI / 脚本做的 |
| --- | --- | --- |
| 早上 | 把文章丢进 `~/Inbox/reading/` | 筛选、生成 EPUB、校验后 `boox sync` |
| 通勤 / 午休 | 抱起文石看书、划线 | 设备离线，零打扰 |
| 晚上回家 | 插一次线 | `boox sync` 合并进度与书库；`adb pull` 拉回划线 |
| 读完一本书 | 说「整理这本」 | 移到 `已读/`，生成划线摘要 |
| 折腾新功能 | 描述想要的手感 | 读 KOReader 源码 → 写补丁 → `adb push` → 验证 |

## 8. 边界与安全

让 AI 管设备很爽，但必须提前划底线：

1. **只给最小目录权限**：只镜像 `/sdcard/Books`，不要同步整个 `/sdcard/`；Mac 端只让 AI 读 `~/Books/Boox` 和待读目录。
2. **破坏性操作先确认**：删除文件、覆盖配置、改系统设置、装 APK，先让 AI 给出命令和影响范围。
3. **留好回滚**：Syncthing 打开 `trashcan` 版本控制保留 30 天；改 KOReader 配置前备份原文件；补丁放用户补丁目录，升级不丢。
4. **凭据不进上下文**：不在提示词、AGENTS.md 或文章里放 API Key、Cookie、账号密码。
5. **电量与冻结**：文石端不常驻同步服务，同步完自动 `STOP`；Wi-Fi 同步按需「强制启动」，避免待机耗电。

做到这些之后，AI 在文石这套流程里更像一个随叫随到的「Mac 端书童」：帮你把信息变成书、把书送到屏上、把不顺手的地方改顺。墨水屏不用变聪明，它只要继续安静地显示就够了。
