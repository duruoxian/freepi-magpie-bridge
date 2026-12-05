# magpie-freepi-bridge

> 作者：[duruoxian](https://github.com/duruoxian) · 有问题请开 [Issue](https://github.com/duruoxian/freepi-magpie-bridge/issues)

**简体中文** · [English](README.en.md)

把 [FreePi](https://freepi.ai) 的免费额度接进 [Magpie](https://usemagpie.ai)，让 Claude Code、Codex、opencode 等任何 agent 都能选到 FreePi 的模型。

```
agent ──► Magpie ──► 本地桥 127.0.0.1:18442/v1 ──► api.freepi.ai/v1
```

- 插件只负责**随 Magpie 启停本地桥**：打开 Magpie 就有，退出就收，不用守着终端。
- 供应商是 Magpie 的**原生自定义供应商**，名字、图标、模型勾选都在 Magpie 设置页里改，和别的供应商一样。
- 桥每次请求都从 free-pi-cli 的登录态现读 token：**重新登录后自动生效**，插件里不需要填任何密钥。
- 只监听 `127.0.0.1`，不对外暴露；请求体和响应（流式、`tool_calls`、`reasoning_content`）原样透传。

## 需要什么

| 依赖 | 说明 |
| --- | --- |
| Node.js ≥ 22.19 | `node -v` |
| Magpie | 已安装并能打开设置页 |
| free-pi-cli | 已登录：`npx -y free-pi-cli@latest`，能进对话即可 |

## 安装

```bash
# 1. 装插件（会随 Magpie 拉起本地桥）
magpie plugin add github:duruoxian/freepi-magpie-bridge
```

```bash
# 2. 注册成供应商（一条命令；反斜杠续行）
magpie provider add FreePi id=freepi \
  url=http://127.0.0.1:18442/v1 key=free-pi-cli \
  models=deepseek-v4.1-flash,glm-5.3-flash,hy4-flash
```

不想用命令行，就在 **Magpie 设置 › 供应商 › 添加 › 自定义** 里填：

| 字段 | 填什么 |
| --- | --- |
| 名称 | `FreePi` |
| 地址 / Base URL | `http://127.0.0.1:18442/v1` |
| 密钥 | 随便填，例如 `free-pi-cli`（桥不校验，真正的 token 它自己读） |
| 模型 | 从列表里勾选要用的，例如 `deepseek-v4.1-flash` |

## 验证

```bash
magpie providers                      # 应看到 FreePi 一行
magpie models                         # 应列出 freepi/deepseek-v4.1-flash 等
curl http://127.0.0.1:18442/v1/models # 桥直接返回模型列表
```

给某个 agent 用：

```bash
magpie opencode freepi/deepseek-v4.1-flash
magpie claude freepi/glm-5.3-flash
```

## 模型

默认只列**每日免费额度**内的模型（以 `curl http://127.0.0.1:18442/v1/models` 为准，模型会变）。
需要积分的模型（例如 `kimi-k3.1-pro`）默认不列出，直接请求会返回 `403 model_requires_credits`。
想连积分模型一起列出：

```bash
FREEPI_BRIDGE_INCLUDE_PREMIUM=1 node bridge.mjs
```

## 配置

| 环境变量 | 默认值 | 作用 |
| --- | --- | --- |
| `FREEPI_BRIDGE_PORT` | `18442` | 桥监听的端口 |
| `FREEPI_BASE_URL` | `https://api.freepi.ai` | 上游地址 |
| `FREEPI_BRIDGE_MODELS` | 空 | 逗号分隔的模型 id，设置后不再自动取目录 |
| `FREEPI_BRIDGE_INCLUDE_PREMIUM` | 空 | `1`：连需要积分的模型一起列出 |
| `FREEPI_BRIDGE_INCLUDE_DEFENSE` | 空 | `1`：列出 defense 分组的模型 |
| `FREEPI_BRIDGE_CREDENTIALS` | `~/.free-pi/agent/credentials.json` | 登录态文件位置 |
| `FREEPI_BRIDGE_LOG` | 插件数据目录下的 `bridge.log` | 日志文件 |

## 手动运行（不装插件也能用）

```bash
git clone https://github.com/duruoxian/freepi-magpie-bridge
cd freepi-magpie-bridge
node bridge.mjs
```

窗口关掉桥就断，适合临时调试；供应商照上面第 2 步填同样的地址即可。

## 排错

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 桥返回 `503 free-pi 未登录` | free-pi-cli 没有登录态 | 跑一次 `npx -y free-pi-cli@latest` 登录 |
| `401 invalid or expired token` | 登录过期 | 同上，重新登录后桥会自动用新 token |
| `403 model_requires_credits` | 该模型要积分 | 换 flash 系列免费模型 |
| `403 image_input_not_allowed` | FreePi 只收纯文本 | 去掉图片、附件 |
| Magpie 连不上 18442 | 桥没起来 | 确认插件是 on（`magpie plugin list`），或手动 `node bridge.mjs` |
| `provider add` 提示 `already added` | 同一个密钥已注册过 | 说明装过了；改地址用 `magpie provider set freepi url=…` |
| 模型列表里没有想要的 | 供应商没勾选 | `magpie provider models freepi +模型名` |

## 说明

- 这个插件**不代理广告、不伪造客户端身份**，只把请求原样转发给 FreePi 官方接口。
- 账号额度、条款、数据处理规则都以 FreePi 为准：<https://freepi.ai>。
- 桥读的是你本机的 `~/.free-pi/agent/credentials.json`，等同密码，别提交、别外发。

## 维护

状态、卡点与发版流程见 [`docs/HANDOFF.md`](docs/HANDOFF.md)。

## License

MIT
