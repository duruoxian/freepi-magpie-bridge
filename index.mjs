// FreePi bridge for Magpie
//
//   Agent ─► Magpie（原生供应商 freepi）─► 本地桥 127.0.0.1:18442 ─► api.freepi.ai/v1
//
// 这个插件只做一件事：随 Magpie 的插件宿主启动/回收本地桥（bridge.mjs），并在桥
// 掉线时把它重新拉起来。供应商本身用的是 Magpie 原生的自定义供应商（providers.json
// 里的 freepi，指向 http://127.0.0.1:18442/v1），所以名称、图标、模型列表都和别的
// 供应商一样，直接在 Magpie 的设置页里改。桥的逻辑都在 bridge.mjs。

import { DEFAULT_PORT } from "./src/providers.mjs";
import { ensureBridge, watchBridge } from "./src/sidecar.mjs";

const isPlainObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const clampInt = (value, fallbackValue, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.trunc(n))) : fallbackValue;
};

// 一个端口一个桥：模块级 promise，避免并发启动多个进程。
const bridges = new Map();
function sharedBridge(key, factory) {
  let p = bridges.get(key);
  if (!p) {
    p = factory();
    bridges.set(key, p);
    p.catch(() => bridges.delete(key));
  }
  return p;
}

// 宿主一加载插件就把桥拉起来（只开 Magpie 即可用）；宿主退出时由 sidecar 的
// 退出钩子回收。不声明供应商、不声明登录——供应商是 Magpie 原生的，见文件头。
export const FreePi = (input, options = {}) => {
  const magpieOpts = isPlainObject(input?.magpie?.options) ? input.magpie.options : {};
  const port = clampInt(
    Number(options.port ?? magpieOpts.port) || DEFAULT_PORT,
    DEFAULT_PORT,
    1024,
    65535,
  );
  const log = (msg) => {
    try {
      input?.client?.app?.log?.({ service: "freepi", level: "info", message: msg });
    } catch {
      // 日志失败不影响启动
    }
  };
  const directory = input?.directory || process.cwd();
  const args = { directory, options: { port }, fetchImpl: options.fetchImpl, log };
  sharedBridge(`${directory}|${port}`, () => ensureBridge(args)).catch(() => {});
  watchBridge(args);
  return {};
};

export default FreePi;
