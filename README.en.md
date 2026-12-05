# magpie-freepi-bridge

> Author: [duruoxian](https://github.com/duruoxian) · questions welcome in [Issues](https://github.com/duruoxian/freepi-magpie-bridge/issues)

[简体中文](README.md) · **English**

A [Magpie](https://usemagpie.ai) plugin that brings [FreePi](https://freepi.ai)'s free model allowance into every agent on your machine — Claude Code, Codex, opencode, and the rest.

```
agent ──► Magpie ──► local bridge 127.0.0.1:18442/v1 ──► api.freepi.ai/v1
```

- The plugin only does one thing: **start the local bridge with Magpie and stop it when Magpie exits**. Nothing to babysit in a terminal.
- The provider is a **native Magpie custom provider** — name, icon and model selection are edited in Magpie's settings page, just like any other vendor.
- The bridge reads your FreePi token from the free-pi-cli sign-in **on every request**, so re-logging in takes effect immediately. No key to paste into the plugin.
- Listens on `127.0.0.1` only. Request bodies and responses (streaming, `tool_calls`, `reasoning_content`) are passed through untouched.

## Requirements

| Dependency | Notes |
| --- | --- |
| Node.js ≥ 22.19 | `node -v` |
| Magpie | installed, settings page reachable |
| free-pi-cli | signed in: `npx -y free-pi-cli@latest`, able to start a chat |

## Install

```bash
# 1. Install the plugin (it starts the local bridge with Magpie)
magpie plugin add github:duruoxian/freepi-magpie-bridge
```

```bash
# 2. Register it as a provider (one command, backslash continues the line)
magpie provider add FreePi id=freepi \
  url=http://127.0.0.1:18442/v1 key=free-pi-cli \
  models=deepseek-v4.1-flash,glm-5.3-flash,hy4-flash
```

Prefer clicking? Use **Magpie Settings › Providers › Add › Custom**:

| Field | Value |
| --- | --- |
| Name | `FreePi` |
| Base URL | `http://127.0.0.1:18442/v1` |
| API key | anything, e.g. `free-pi-cli` (the bridge ignores it and reads the real token itself) |
| Models | tick what you need, e.g. `deepseek-v4.1-flash` |

## Verify

```bash
magpie providers                      # FreePi should be listed
magpie models                         # should show freepi/deepseek-v4.1-flash and friends
curl http://127.0.0.1:18442/v1/models # the bridge's own model list
```

Point an agent at a model:

```bash
magpie opencode freepi/deepseek-v4.1-flash
magpie claude freepi/glm-5.3-flash
```

## Models

Only models inside the **daily free allowance** are listed by default. The list changes — trust `curl http://127.0.0.1:18442/v1/models`.
Credit-only models such as `kimi-k3.1-pro` are hidden and answer `403 model_requires_credits`. To list them too:

```bash
FREEPI_BRIDGE_INCLUDE_PREMIUM=1 node bridge.mjs
```

## Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `FREEPI_BRIDGE_PORT` | `18442` | Port the bridge listens on |
| `FREEPI_BASE_URL` | `https://api.freepi.ai` | Upstream base URL |
| `FREEPI_BRIDGE_MODELS` | empty | Comma-separated model ids; set it to skip the automatic catalog |
| `FREEPI_BRIDGE_INCLUDE_PREMIUM` | empty | `1` lists credit-only models too |
| `FREEPI_BRIDGE_INCLUDE_DEFENSE` | empty | `1` lists models in the defense group |
| `FREEPI_BRIDGE_CREDENTIALS` | `~/.free-pi/agent/credentials.json` | Where the sign-in lives |
| `FREEPI_BRIDGE_LOG` | `bridge.log` in the plugin data dir | Log file |

## Run it by hand (no plugin needed)

```bash
git clone https://github.com/duruoxian/freepi-magpie-bridge
cd freepi-magpie-bridge
node bridge.mjs
```

Close the window and the bridge is gone — handy for debugging. Register the provider with the same URL as in step 2.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `503 free-pi 未登录` from the bridge | free-pi-cli is not signed in | run `npx -y free-pi-cli@latest` once |
| `401 invalid or expired token` | sign-in expired | sign in again; the bridge picks up the new token by itself |
| `403 model_requires_credits` | that model needs credits | switch to a flash model |
| `403 image_input_not_allowed` | FreePi is text-only | drop images and attachments |
| Magpie cannot reach 18442 | bridge is not running | make sure the plugin is on (`magpie plugin list`), or run `node bridge.mjs` |
| `provider add` says `already added` | the same key is registered | it is already set up; change the URL with `magpie provider set freepi url=…` |
| A model is missing from the list | not exposed by the provider | `magpie provider models freepi +model-name` |

## Notes

- This plugin does **not** render ads and does **not** impersonate a client — it forwards requests to the official FreePi API as they are.
- Allowances, terms and data handling are FreePi's: <https://freepi.ai>.
- The bridge reads `~/.free-pi/agent/credentials.json` on your machine. Treat it like a password: never commit it, never share it.

## Maintenance

Status, blockers and the release procedure live in [`docs/HANDOFF.md`](docs/HANDOFF.md).

## License

MIT
