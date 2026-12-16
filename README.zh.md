<p align="center">
  <img src="brand/banners/readme-banner.png" alt="SAVIMU — Telegram MTProto 代理采集器" width="100%">
</p>

<h1 align="center">SAVIMU</h1>

<p align="center"><b>Telegram MTProto 代理采集器。</b><br>自动扫描 · 真实握手存活检测 · 分级评分 · 每 30 分钟自动发布 — 配备实时网站、Telegram 机器人与 Mini App。</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><img alt="实时网站" src="https://img.shields.io/badge/site-live-2B7574?style=flat-square&labelColor=0E2931"></a>
  <img alt="流水线" src="https://img.shields.io/badge/pipeline-every%2030%20min-B3182B?style=flat-square&labelColor=0E2931">
  <img alt="存活代理" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive&label=alive&color=2B7574&labelColor=0E2931&style=flat-square">
  <img alt="存活率" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.alive_rate%25&label=alive%20rate&color=D9A441&labelColor=0E2931&style=flat-square">
  <img alt="来源" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FEPODONIOSz%2FSAVIMU%2Fdata%2Fstats.json&query=%24.sources_ok&label=sources%20ok&color=5FC7C0&labelColor=0E2931&style=flat-square">
  <img alt="语言" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20FA%20%C2%B7%20RU%20%C2%B7%20TR%20%C2%B7%20AR%20%C2%B7%20ZH-E2E2E0?style=flat-square&labelColor=0E2931">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.fa.md">فارسی</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.tr.md">Türkçe</a> ·
  <a href="README.ar.md">العربية</a> ·
  <a href="README.zh.md"><b>中文</b></a>
</p>

<p align="center">
  <a href="https://epodoniosz.github.io/SAVIMU/"><b>🌐 实时网站</b></a> ·
  <a href="https://epodoniosz.github.io/SAVIMU/miniapp.html"><b>📱 Mini App</b></a> ·
  <a href="https://t.me/SAVIMU_vbot"><b>🤖 @SAVIMU_vbot</b></a> ·
  <a href="https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json"><b>📊 stats.json</b></a>
</p>

<p align="center">
  <img src="brand/readme/01-hero.gif" alt="SAVIMU — 一次扫描，数千个存活代理" width="100%">
</p>

---

## 目录

- [SAVIMU 是什么？](#savimu-是什么)
- [当前实时数据](#当前实时数据)
- [实时列表](#实时列表)
- [分级系统](#分级系统)
- [工作原理 — 流水线](#工作原理--流水线)
- [Telegram 机器人](#telegram-机器人)
- [Mini App](#mini-app)
- [3 步连接](#3-步连接)
- [来源](#来源)
- [品牌规范](#品牌规范)
- [语言](#语言)
- [仓库结构](#仓库结构)
- [路线图](#路线图)

---

## SAVIMU 是什么？

**SAVIMU** 是一条自动化流水线：从数百个来源采集公开的 Telegram MTProto 代理配置，对每一个进行**真实的 MTProto 握手**验证，用连续成功次数与隔离机制评分，并每 30 分钟把存活的代理以干净的 JSON 发布 — 全程无需人工干预。

项目由四部分组成：

| 部分 | 位置 | 功能 |
|---|---|---|
| **流水线** | GitHub Actions + `scripts/` | 采集 → 规范化 → 验证 → 评分 → 发布到 `data` 分支 |
| **实时网站** | [epodoniosz.github.io/SAVIMU](https://epodoniosz.github.io/SAVIMU/) | 赛博粗野主义实时面板：筛选、搜索、复制、连接 |
| **Telegram 机器人** | [@SAVIMU_vbot](https://t.me/SAVIMU_vbot) | `/best`、内联搜索、投票、收藏、每日摘要、完整管理面板 |
| **Mini App** | `/app` 或 [miniapp.html](https://epodoniosz.github.io/SAVIMU/miniapp.html) | 领奖台、个人列表与管理工具，直接在 Telegram 内使用 |

<p align="center"><img src="brand/logo/mark-on-dark.png" alt="SAVIMU 标志" width="96"></p>

## 当前实时数据

以下数字全部来自流水线每次运行都会重写的 [`data`](../../tree/data) 分支。页面顶部的徽章实时读取同一个 `stats.json`。

| 指标 | 数值 |
|---|---:|
| 已检测的唯一候选 | **4,997** |
| 存活代理（握手通过） | **2,034** |
| 存活率 | **40.7 %** |
| RTT 中位数 | **661 ms** |
| 健康来源 | **580 / 615** |
| 金 · 银 · 铜 | **794 · 1,240 · 0** |
| 已隔离（连续失败） | 2,418 |
| 本次运行恢复 | 2 |

> 快照取自撰写时的 `data/stats.json`（2026-12-16）。流水线在每小时的第 **:07** 与 **:37** 分运行，实时数字会变化 — 请以徽章和 [`stats.json`](https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/stats.json) 为准。

## 实时列表

网站是深色赛博粗野主义面板：直角、2px 边框、硬偏移阴影、等宽小标签，严格使用品牌色。代理按速度从快到慢排列；筛选标签（最快 / 金 / FakeTLS）、搜索与一键复制均无需刷新页面。

<p align="center"><img src="brand/readme/02-live-list.gif" alt="带筛选、搜索和复制的实时代理列表" width="100%"></p>

- 🔎 按服务器名**搜索**，按 **FASTEST**、**GOLD**、**FAKETLS** **筛选**
- 📋 一键**复制**可用的 `tg://proxy?...` 链接
- 🔁 数据优先从网站自身读取（`data/*.json`），`data` 分支作为后备

## 分级系统

评分完全确定（`scripts/score.py`）— 没有人工修改。

| 级别 | 规则 | 含义 |
|---|---|---|
| 🥇 **金** | 存活，连续 **≥ 3** 次检测成功，**RTT ≤ 600 ms** | 经证实的快速稳定 |
| 🥈 **银** | 存活，连续 **≥ 1** 次 | 多次运行均确认可用 |
| 🥉 **铜** | 存活，连续 **= 0**（首次成功） | 刚发现，尚未验证 |

- **连续次数**：每次检测成功加一，失败则清零。
- **隔离**：连续 3 次失败后代理被隔离并停止发布 — 若再次响应则自动解除隔离（**自动恢复**）。
- 阈值（金级 RTT、最低连续次数、隔离次数等）可在机器人管理面板中实时调整。

<p align="center"><img src="brand/readme/03-tiers.gif" alt="金、银、铜三个级别" width="100%"></p>

## 工作原理 — 流水线

<p align="center"><img src="brand/readme/04-pipeline.gif" alt="流水线：采集、规范化、验证、评分、发布" width="100%"></p>

```mermaid
flowchart LR
    S["615 个来源<br/>Telegram · GitHub · 列表"] --> C["01 采集<br/>collector.py"]
    C --> N["02 规范化<br/>normalize.py"]
    N --> V["03 验证<br/>validate.py"]
    V --> SC["04 评分<br/>score.py"]
    SC --> P["05 发布<br/>data 分支"]
    P --> W["网站 · 机器人 · Mini App"]
```

| 阶段 | 脚本 | 说明 |
|---|---|---|
| **01 采集** | `scripts/collector.py` | 并行抓取 615 个来源 → 候选配置 |
| **02 规范化** | `scripts/normalize.py` | 解析、去重并统一为标准记录 |
| **03 验证** | `scripts/validate.py` | 对每个候选执行**真实 MTProto 握手**并测量 RTT |
| **04 评分** | `scripts/score.py` | 连续次数、隔离、自动恢复、分级（金/银/铜） |
| **05 发布** | 工作流 | 写入 `best.json`、`links.json`、`stats.json`、`heartbeat.json`、`sources-health.json` 到 `data` 分支 |

工作流按 `7,37 * * * *` 定时运行（每 30 分钟，[`pipeline.yml`](.github/workflows/pipeline.yml)），也可手动触发。另有 [`heartbeat.yml`](.github/workflows/heartbeat.yml) 监控停滞的运行。

## Telegram 机器人

**[@SAVIMU_vbot](https://t.me/SAVIMU_vbot)** 是一个 Cloudflare Worker（`bot/worker.js`），同时提供机器人、Mini App、网页管理面板和公共数据 API。

| 命令 | 功能 |
|---|---|
| `/start` | 主菜单 |
| `/best [gold\|silver\|bronze]` | 分页展示最佳存活代理，支持 👍/👎 投票与 ⭐ 收藏 |
| `/my` | 你收藏的代理 — 失效的会自动清除 |
| `/status` | 流水线状态：存活、级别、RTT、隔离/恢复、来源、运行时间 |
| `/subscribe` / `/unsubscribe` | 每日摘要（德黑兰时间 24:00） |
| `/lang fa\|en` | 切换机器人语言 |
| `/app` | 打开 Mini App |
| `/help` | 帮助 |
| `/panel` | 管理面板 — 仅限 `cfg:admin` 中的 ID |
| `/digest` `/post` `/channel` `/broadcast` `/audit` | 仅限管理员 |

**内联搜索**：在任何 Telegram 聊天中输入 `@SAVIMU_vbot gold faketls`（或“نقره”或服务器名），最多返回 20 张带一键连接按钮的卡片。

**管理面板**（机器人内 `/panel` 或网页 `/panel`）：实时统计、来源健康、订阅者、审计日志、摘要与频道卡片、测试通知、清除缓存、消息广播和完整设置 — 流水线参数（13 个真实值，下次运行生效）、通知、管理员、用户、只读 KV 浏览器、设置导出/导入。设置与 Ariston 管理面板完全一致，两个机器人可统一管理。

## Mini App

单一自包含文件 — [`docs/miniapp.html`](docs/miniapp.html) — 也可独立运行于 GitHub Pages。

<p align="center"><img src="brand/readme/06-miniapp.gif" alt="SAVIMU Mini App — 列表、我的与管理标签" width="100%"></p>

- 🏆 **列表** — 最快代理领奖台、筛选标签、搜索、复制
- 👤 **我的** — 收藏的代理、成功连接、个人统计
- 🛠️ **管理** — 向所有用户群发消息、活跃用户计数
- 🌍 六种语言，完整 RTL 支持，`docs/data/*.json` 离线后备数据

## 3 步连接

<p align="center"><img src="brand/readme/05-connect.gif" alt="三步连接：选择、复制、在 Telegram 中打开" width="100%"></p>

1. **选择一个代理** — 来自网站、机器人或 Mini App。
2. **复制链接** — 现成的 `tg://proxy?server=…&port=…&secret=…` 链接。
3. **在 Telegram 中打开** — *添加代理* → *连接*。支持 Android、iOS 与桌面端。

也可以跳过复制：机器人每张卡片都有**一键连接**按钮。

## 来源

`sources.json` 是采集器读取的唯一来源登记表。

| 类型 | 数量 |
|---|---:|
| 文本验证的 Telegram 频道 | 220 |
| 实时按钮订阅（button-feed）频道 | 280 |
| GitHub 仓库 / 列表文件 | 115 个仓库 · 204 个文件 |
| **来源总计** | **615** |

每个来源的健康状况记录在 `sources-health.json` 中，最新健康数量显示在页面顶部徽章。

## 品牌规范

配色（`brand/palette.json`、`brand/tokens.css`）：

| 颜色 | 名称 | Hex |
|---|---|---|
| ⬛ | Ink | `#0E2931` |
| 🟩 | Teal deep | `#12484C` |
| 🟦 | Teal | `#2B7574` |
| 🟥 | Crimson deep | `#861211` |
| 🟥 | Crimson | `#B3182B` |
| ⬜ | Mist | `#E2E2E0` |
| 🟨 | Gold | `#D9A441` |

<p>
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU 标志" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/lockup-on-dark.png" alt="SAVIMU 组合标" height="72">
  &nbsp;&nbsp;
  <img src="brand/logo/bot-profile-1024.png" alt="SAVIMU 机器人头像" height="72" style="border-radius:50%">
</p>

- 标志与头像：`brand/logo/` · 横幅：`brand/banners/`
- 品牌规则：[`brand/BRAND.md`](brand/BRAND.md) · 字体：Montserrat、Vazirmatn、JetBrains Mono
- 本 README 的动画素材：`brand/readme/*.gif`

## 语言

网站、机器人和 Mini App 支持六种语言 — 英语、波斯语、俄语、土耳其语、阿拉伯语和中文；波斯语与阿拉伯语支持 RTL。

<p align="center"><img src="brand/readme/07-languages.gif" alt="六种语言：EN, RU, TR, AR, ZH, FA" width="100%"></p>

| 语言 | 文件 |
|---|---|
| English | [README.md](README.md) |
| فارسی | [README.fa.md](README.fa.md) |
| Русский | [README.ru.md](README.ru.md) |
| Türkçe | [README.tr.md](README.tr.md) |
| العربية | [README.ar.md](README.ar.md) |
| 中文 | [README.zh.md](README.zh.md) |

## 仓库结构

```text
SAVIMU/
├── .github/workflows/      pipeline.yml（每 30 分钟定时）· heartbeat.yml
├── brand/                  banners/ · gifs/ · logo/ · readme/ · BRAND.md · palette.json · tokens.css
├── bot/                    Cloudflare Worker：机器人 + Mini App + 管理面板
├── docs/                   GitHub Pages 网站（index.html、miniapp.html、data/）
├── scripts/                collector.py · normalize.py · validate.py · score.py · publish_data.sh
├── sources.json            615 个来源登记表
└── heartbeat.json          最近一次运行心跳
```

`data` 分支保存已发布输出：`best.json`、`links.json`、`stats.json`、`heartbeat.json`、`sources-health.json`。

## 路线图

- [x] **阶段 1–4** — 采集器、规范化器、真实握手验证器、评分器、发布器、GitHub Actions 定时任务
- [x] **阶段 5** — 赛博粗野主义实时网站、品牌规范、六种语言
- [x] **阶段 6** — `@SAVIMU_vbot` 机器人、Mini App、网页与机器人内管理面板、615 个来源
- [ ] **下一步** — 排名加入社区投票、更多语言、公共 API 文档

---

<p align="center">
  <img src="brand/logo/mark-on-dark.png" alt="SAVIMU" width="42"><br>
  <b>SAVIMU</b> — 基于 GitHub Actions、GitHub Pages 与 Cloudflare Workers 构建。<br>
  <sub>请负责任地使用，并遵守当地法律与 Telegram 条款。</sub>
</p>
