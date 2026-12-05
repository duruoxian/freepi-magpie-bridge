# FreePi × Magpie 插件 — 会话交接文档（HANDOFF）

生成时间：2026-12-05 23:40 (UTC+8) · 上一会话结束时的实测快照

> 本文随仓库维护：`docs/HANDOFF.md`。状态变化时同步更新本文件，别只靠记忆。

---

## 0. 一句话现状

插件已发 npm、可短名安装、作者显示 duruoxian；但「在 Magpie 里被搜到」还卡在两个外部条件上：**npm 搜索索引未收录** + **Magpie 的 Discover 抓取任务被 GitHub Actions 限流（7–9 小时一次）**。registry PR 已提，CI 卡在需要维护者批准。

---

## 1. 资产与路径

| 项 | 值 |
|---|---|
| 插件源码 | `D:\study\项目\freepi-magpie-bridge`（git，分支 master，工作区干净） |
| 最新提交 | `2e8a7d9 release: 0.2.1 — 描述带上 OpenCode，便于 npm 搜索命中` |
| GitHub 仓库 | https://github.com/duruoxian/freepi-magpie-bridge （public，MIT，topics 含 `magpie-plugin`） |
| npm 包 | `magpie-freepi-bridge`，latest = **0.2.1**，author = `duruoxian`，maintainers = `duruoxian` |
| npm 版本历史 | `0.0.0-stage`（npm staged publishing 自动占位，删不掉，无害）、`0.2.0`、`0.2.1` |
| registry PR | https://github.com/magpie-community/plugins/pull/2079 （OPEN，`MERGEABLE`，`mergeStateStatus: UNSTABLE`） |
| 桌面 PDF 教程 | `D:\win_drx\Desktop\FreePi接入Magpie实践指南.pdf`（5 页，已同步为 github 安装方式） |
| 本机 Magpie 插件条目 | 仍是本地路径 `D:\study\项目\freepi-magpie-bridge`（测试装的 npm 版已卸） |
| 本机桥 | `curl http://127.0.0.1:18442/health` → `{"status":"ok","bridge":"freepi","version":"0.2.1","logged_in":true,"models":9}` |

**npm 凭证**：granular token（All packages 读写 + Bypass 2FA + 90 天）已写入 `~/.npmrc`，**2027-03-05 到期**。
npm 公告：这类 bypass-2FA 令牌 **2027 年 1 月起被平台吊销**，届时改用 Trusted Publishing 或带 2FA 的发布流程。

---

## 2. 已实测通过的（不要再重复验证）

```bash
# 短名安装（走过一次，成功）
magpie plugin add magpie-freepi-bridge
# → 打印 starting bridge on http://127.0.0.1:18442

# provider 命令语法（实测 id= 有效，测完已 rm 清理，providers.json 无残留）
magpie provider add FreePi id=freepi \
  url=http://127.0.0.1:18442/v1 key=free-pi-cli \
  models=deepseek-v4.1-flash,glm-5.3-flash,hy4-flash
```

- 同一 key 重复添加会被拦截并提示 `FreePi is already added with that key (freepi)`。
- 桥的 key 不校验，真 token 每次请求从 `~/.free-pi/agent/credentials.json` 现读。
- 桥只监听 `127.0.0.1`；图片输入会 403 `image_input_not_allowed`；积分模型默认不列（403 `model_requires_credits`）。
- 从干净 clone 跑 `node bridge.mjs` 可用（`/health`、`/v1/models`、真实对话 200 都验过）。

---

## 3. 三条发现通道的真实卡点（关键，别走弯路）

### 3.1 Magpie 搜索 = npm 搜索

官方文档 `usemagpie.ai/docs/plugins` → Publishing and listing → Search 原文：
> The search on Plugins asks npm for `<query> opencode`. It shows a package whose name or keywords hold `opencode` and one of `auth`, `plugin` or `provider`.

- keywords 已满足：`magpie, magpie-plugin, provider, freepi, free-pi, opencode, opencode-plugin, openai-compatible`。
- **但 npm 搜索索引没有收录本包**（实测）：
  - `text=freepi` → 13 条，本包 #13，score **0.0000**
  - `text=keywords:magpie-plugin` → 273 条，前 250 无本包（竞品 `magpie-freepi-auth` 在 #70）
  - `text=magpie-freepi-bridge`（精确包名）→ 前 20 无本包
  - `api.npms.io` → `total: 0`
- 索引本身在更新（最新收录是 14:25Z 的 `magpie-council-plugin`），说明是**新包收录延迟**，只能等。
- 另一个坑：Magpie 请求 npm 已被限流，你截图里是 `429 Too Many Requests`。**反复刷新会加重限流**。

### 3.2 Discover 列表 = GitHub topic 抓取

`magpie-community/plugins/scripts/tagged.mjs`：`q=topic:magpie-plugin archived:false fork:false`，**star 降序**，最多 10 页 × 100 = 1000 条。

- 实测分页：本仓库在 **page5**（page1 star 47533→4，page8 只有 86 条收尾），**在抓取范围内**。
- 收录条件逐条模拟通过：包名合法、npm latest 0.2.1、有 `main: ./index.mjs`、npm `repository` 指向本仓库 → `spec` 会用 npm 包名。
- **但定时任务实际不是每 30 分钟**（yml 写 `7,37 * * * *`，实际运行）：
  ```
  12-05 10:29Z → 12-05 01:41Z → 12-04 18:54Z → 12-04 09:53Z → 12-03 18:43Z
  ```
  间隔 7–9 小时，GitHub Actions 对不活跃仓库限流。
- `gh workflow run tagged.yml` → **403 Must have admin rights**，我们无权手动触发。
- 上一会话结束时 `dist` 分支 `tagged.json` 生成时间仍是 `2026-12-05T10:30:04Z`，764 条，**无本仓库**。

### 3.3 registry 推荐列表（最稳）

PR #2079 在 `registry.json` 末尾加了一条（+6 行，格式与上游一致，169 条）：

```json
{ "package": "magpie-freepi-bridge", "name": "FreePi",
  "icon": "https://raw.githubusercontent.com/duruoxian/freepi-magpie-bridge/master/icon.png",
  "providers": ["freepi"],
  "summary": { "en": "...", "zh": "..." } }
```

- **不写 `community: true`**（独立仓库包，写了只会进社区分区且卡片不显示自己的发布者）。
- CI 状态：`pr` 和 `bumped` 两个 workflow 都是 **`action_required`**（GitHub 要求维护者批准首次贡献者的 CI），不是代码错误。
- 合并后 Magpie 每 6 小时拉一次 `registry.json`，那时出现在推荐列表，**完全不依赖 npm 搜索**。

---

## 4. 下一会话可以直接做的四件事

1. **查 Discover 是否已收录**（最可能已生效）：
   ```bash
   curl -sL https://raw.githubusercontent.com/magpie-community/plugins/dist/tagged.json \
     | python -c "import json,sys;d=json.load(sys.stdin);print(d['generated']);print([p for p in d['plugins'] if 'freepi-magpie-bridge' in p.get('repo','')])"
   ```
2. **查 PR 状态**：`gh pr view 2079 --repo magpie-community/plugins --json state,mergeStateStatus,statusCheckRollup`
   - 仍是 `action_required` → 在 PR 留评论请维护者批准（需用户同意，公开发言）。
3. **查 npm 索引**（注意别刷太勤，会 429）：
   ```bash
   curl -s "https://registry.npmjs.org/-/v1/search?text=freepi&size=30" | grep -c magpie-freepi-bridge
   ```
4. **在 Magpie 里复验**：插件 → 发现 → 搜 `freepi`。搜索区 429 就等冷却；Discover 区看是否有 `FreePi / duruoxian / v0.2.1`。

---

## 5. 发新版流程

```bash
cd "D:\study\项目\freepi-magpie-bridge"
# 改 package.json version；同步改 bridge.mjs 顶部的 const VERSION（两处必须一致）
npm publish
git add -A && git commit -m "release: x.y.z" && git push
```
Magpie 按 npm 的 `latest` 拉包，用户 `magpie plugin update` 即可升级。

---

## 6. 已知的坑（踩过，别再踩）

| 坑 | 事实 |
|---|---|
| npm 网页登录令牌不能发包 | session token 一律 `403 ... Two-factor authentication or granular access token with bypass 2fa enabled is required`，即使带 `--otp` 也一样。必须用 Bypass 2FA 的 granular token。 |
| 首次发布变占位包 | `npm publish` 会先建 `0.0.0-stage`（"awaiting a staged release"），随后正式版才落位；占位版删不掉（`--force` 也 403），不影响安装。 |
| 640KB 的 `package.json` | 插件图标内联成 base64 data URI，导致 `npm pack` 的 package.json 有 11.9KB～640KB（`magpie` 字段里那张大图）。想瘦身就把图标改成 URL 引用。 |
| registry.json 格式 | 上游是 **CRLF + 紧凑单行条目**（不是 2 空格缩进）。用 `json.dumps(indent=2)` 整文件重写会产生 1800+ 行 diff，维护者会拒。正确做法：字符串插入到最后一条 `} }` 之后。 |
| npm 搜索 429 | Magpie 和我们自己都在打 `registry.npmjs.org/-/v1/search`，会触发 IP 级限流。 |
| reportlab（做 PDF 时） | `fillAlpha` 会泄漏到后续 shading；Consolas 无中文字形，代码块里的中文要回落 YaHei。 |

---

## 7. 相关文件

- 项目记忆：`C:\Users\drx\.zcode\cli\memories\projects\study-d6651688d80cac49\memory\freepi-magpie-bridge-published.md`
- 教程 PDF 生成脚本：`C:\Users\drx\AppData\Local\Temp\freepi_guide\build_body.py`（临时目录，可能被清理）
- 浏览器里还开着 npm 包页面（`npmjs.com/package/magpie-freepi-bridge`）
