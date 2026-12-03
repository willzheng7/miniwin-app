# MiniWin — 每一小步，都是胜利

> A gamified, local-first task app: break a big goal into tiny steps, time each step, run pomodoros, and earn points, levels and achievements. Runs entirely on your own Mac — data lives in a local JSON file, no account or cloud needed.

MiniWin 是一个游戏化的任务拆解 + 番茄钟 APP：把让人拖延的大目标拆成一小步一小步，每一步单独计时，完成就有积分、连击、升级和成就。
最初用 [Lovable](https://lovable.dev) 生成（React + Supabase），后来改成了**纯本地版**：不需要账号，数据存在本机的 `db.json` 里。

## 功能

- **目标 / 一小步**：每个目标下拆成若干小步，各自计时、勾选、写结论
- **番茄钟**：专注 / 休息循环，统计每天番茄数
- **游戏化**：积分、连击（combo）、等级、成就、烟花和音效
- **统计**：每日专注时长、完成数
- **本地优先**：浏览器 localStorage 只做缓存，真相源是本地服务上的 `db.json`；多窗口 / 外部脚本改了数据，APP 每 3 秒检查版本号自动重拉
- **命令行**（可选）：`server/miniwin` 可以从终端新建目标、加一小步、写结论（例如让 AI 编程助手把工作记进 MiniWin）

## 技术栈

- 前端：Vite + React 18 + TypeScript + Tailwind CSS + shadcn/ui
- 数据层：`src/lib/localdb.ts` —— 一个与 Supabase JS 客户端同形的本地实现（hooks 里的 `supabase.from(...)` 调用不用改）
- 本地服务：`server/spa_server.py`（Python 3 标准库，无第三方依赖），提供静态文件 + SPA 回退 + `/api/db` `/api/rev` `/api/mutate`
- macOS 外壳：launchd 常驻服务 + 一个用 Chrome app 模式打开的 `MiniWin.app`

## 目录结构

```
src/                       前端源码
server/spa_server.py       本地服务（静态文件 + 数据接口，数据写在同目录 db.json）
server/miniwin             命令行工具（new / step / done / conclude / list）
server/miniwin-session.py  可选：Claude Code 的 SessionStart hook 示例
packaging/macos/           .app 和 launchd 的模板 + 图标
scripts/install-macos.sh   一键构建并安装 .app
extras/hammerspoon/        可选：双击右 ⌘ 呼出 / 让位 MiniWin 窗口
design/                    三版游戏化改版设计稿（单文件 HTML 原型）
supabase/                  旧的云端版数据库迁移（本地版不用，留作表结构参考）
```

## 依赖

- Node.js 18+ 和 npm（或 bun）
- Python 3（macOS 自带 `/usr/bin/python3` 即可）
- macOS + Google Chrome（只有用 `.app` 外壳时需要；纯开发模式任何系统都行）

## 快速开始（开发模式）

```sh
npm install
npm run dev          # 前端开发服务器
npm test             # 跑 vitest 测试
```

开发模式下没有本地服务时，数据只存在浏览器 localStorage。要连上 `db.json`，先构建再用本地服务跑：

```sh
npm run build
mkdir -p ~/miniwin-data && cp -R dist server/spa_server.py ~/miniwin-data/
python3 ~/miniwin-data/spa_server.py 8091   # 打开 http://localhost:8091
```

## 安装成 macOS APP

```sh
cp config.example.env config.env   # 按需改端口、Chrome profile、安装目录等
scripts/install-macos.sh
```

脚本会：

1. `npm run build` 构建前端
2. 把 `dist/` 和 `spa_server.py` 同步到数据目录（默认 `~/Library/Application Support/miniwin/`，`db.json` 也在这里，不会被覆盖）
3. 写入 `~/Library/LaunchAgents/<MINIWIN_LABEL>.plist` 并加载，服务开机常驻
4. 生成 `~/Applications/MiniWin.app`（Spotlight / Raycast 搜 MiniWin 即可打开；已开着就直接拉到前台，不会重复开窗口）

改了前端代码后再跑一次 `scripts/install-macos.sh` 就行；只想重新生成 .app 用 `--app-only`，测试时不想碰 launchd 用 `--no-launchd`。

> 为什么数据目录不放在仓库里：launchd 启动的进程读不了 `~/Desktop`、`~/Documents` 等受保护目录（macOS TCC），所以服务和数据都放在 Application Support。

## 配置

| 变量 | 默认值 | 说明 |
|---|---|---|
| `MINIWIN_PORT` | `8091` | 本地服务端口 |
| `MINIWIN_LABEL` | `com.example.miniwin` | launchd 标签 & .app 的 Bundle ID |
| `MINIWIN_CHROME_PROFILE` | `Default` | 用哪个 Chrome profile 打开 |
| `MINIWIN_APP_DIR` | `~/Applications` | .app 安装位置 |
| `MINIWIN_DATA_DIR` | `~/Library/Application Support/miniwin` | 服务、前端产物和 `db.json` 的位置 |
| `MINIWIN_LOG` | `/tmp/miniwin-server.log` | 服务日志 |
| `MINIWIN_DB` | `<数据目录>/db.json` | （服务运行时）数据文件路径 |
| `MINIWIN_URL` | `http://127.0.0.1:8091` | （命令行工具）服务地址 |

这些写在仓库根目录的 `config.env` 里（已 gitignore），也可以直接用环境变量。
`.env` 只在想切回 Supabase 云端版时才需要，格式见 `.env.example`。

## 命令行

```sh
server/miniwin new "准备周五的产品演讲"          # 新建目标，输出 id
server/miniwin step <目标id> "列出 3 个核心卖点"  # 加一小步并开始计时
server/miniwin done <一小步id> "一句话结论"       # 停表、打勾、写结论
server/miniwin conclude <目标id> "整体结论"
server/miniwin list
```

id 可以只给前 8 位。

## 数据与隐私

- 所有数据只在本机：`<数据目录>/db.json` + 浏览器缓存
- 服务只监听 `127.0.0.1`，`/api/mutate` 只接受 `application/json`，挡掉跨站表单提交
- 备份：直接复制 `db.json`

## License

本项目采用 [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/)，全文见 [LICENSE](LICENSE)。

- **个人、学习、研究等非商业用途：免费**，可以使用、修改、分享
- **商业使用需要先联系作者获得授权**
- **MiniWin 名称和图标不得用于衍生产品**（fork 改出来的版本请换个名字和图标）

This project is licensed under the PolyForm Noncommercial License 1.0.0. Personal, educational and other noncommercial use is free; commercial use requires prior permission from the author. The MiniWin name and icon may not be used for derivative products.

Required Notice: Copyright (c) 2026 Will Zheng
