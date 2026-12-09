/**
 * 错误调试开关（调试态错误拦截）
 *
 * 由环境变量 VITE_APP_ERROR_DEBUG 控制：
 * - true  : 调试模式，异常弹窗展示来源 / 请求地址 / 状态码 / 业务码 / 原始信息，便于联调与自测
 * - false : 生产模式，仅展示统一友好提示，详细信息只写控制台
 * - 未配置: 跟随开发模式（dev 打开，build 关闭）
 */
const STORAGE_KEY = 'owlview:error-debug';

function normalizeFlag(value: unknown): boolean | undefined {
  const flag = String(value ?? '')
    .replace(/^['"]|['"]$/g, '')
    .trim()
    .toLowerCase();
  if (flag === 'true' || flag === '1' || flag === 'on') return true;
  if (flag === 'false' || flag === '0' || flag === 'off') return false;
  return undefined;
}

/** 读取 URL 查询参数；兼容 history 与 hash 两种路由写法 */
function readUrlFlag(name: string): boolean | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const pick = (search: string) =>
      new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get(name);
    const fromSearch = pick(window.location.search);
    if (fromSearch !== null) return normalizeFlag(fromSearch);
    const hash = window.location.hash;
    const hashQueryIndex = hash.indexOf('?');
    if (hashQueryIndex >= 0) return normalizeFlag(pick(hash.slice(hashQueryIndex + 1)));
  } catch {
    /* 非法 URL 忽略 */
  }
  return undefined;
}

function writeRuntimeFlag(value: '1' | '0') {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* 隐私模式忽略持久化 */
  }
}

let runtimeOverride: boolean | undefined;
let runtimeOverrideLoaded = false;

/** 运行时覆盖：已部署的生产包无需重新构建即可临时开启调试 */
function loadRuntimeOverride(): boolean | undefined {
  if (runtimeOverrideLoaded) return runtimeOverride;
  runtimeOverrideLoaded = true;

  const fromUrl = readUrlFlag('errorDebug');
  if (fromUrl !== undefined) {
    writeRuntimeFlag(fromUrl ? '1' : '0');
    runtimeOverride = fromUrl;
    return runtimeOverride;
  }

  try {
    runtimeOverride = normalizeFlag(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    runtimeOverride = undefined;
  }
  return runtimeOverride;
}

/**
 * 是否开启调试态错误拦截，优先级：
 * 1. URL ?errorDebug=1/0（会写入 localStorage，生产部署后可直接用）
 * 2. localStorage 'owlview:error-debug'（控制台 owlviewErrorDebug.on()/off()）
 * 3. 环境变量 VITE_APP_ERROR_DEBUG
 * 4. 开发模式兜底
 */
export function isErrorDebugEnabled(): boolean {
  const runtime = loadRuntimeOverride();
  if (runtime !== undefined) return runtime;
  const envFlag = normalizeFlag(import.meta.env.VITE_APP_ERROR_DEBUG);
  if (envFlag !== undefined) return envFlag;
  return import.meta.env.DEV || import.meta.env.MODE === 'development';
}

export interface ErrorDebugMeta {
  /** 异常来源：Vue / Promise / Runtime / Router / Http */
  source?: string;
  /** 请求方法 */
  method?: string;
  /** 请求地址 */
  url?: string;
  /** HTTP 状态码 */
  status?: number | string;
  /** 业务状态码 */
  code?: number | string;
  /** 当前页面路由 */
  path?: string;
  /** 附加原始信息（响应体、参数、组件名等） */
  detail?: unknown;
}

const MAX_DETAIL_LENGTH = 800;

function safeStringify(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  try {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return text.length > MAX_DETAIL_LENGTH ? `${text.slice(0, MAX_DETAIL_LENGTH)}...` : text;
  } catch {
    return String(value);
  }
}

/** 组装调试弹窗文本，每行一个关键字段 */
export function formatErrorDebugDetail(message: string, meta: ErrorDebugMeta = {}): string {
  const lines = [message];
  if (meta.source) lines.push(`来源: ${meta.source}`);
  const request = [meta.method, meta.url].filter(Boolean).join(' ');
  if (request) lines.push(`请求: ${request}`);
  if (meta.status !== undefined && meta.status !== '') lines.push(`HTTP 状态: ${meta.status}`);
  if (meta.code !== undefined && meta.code !== '') lines.push(`业务码: ${meta.code}`);
  if (meta.path) lines.push(`页面: ${meta.path}`);
  const detailText = safeStringify(meta.detail);
  if (detailText) lines.push(`详情: ${detailText}`);
  return lines.join('\n');
}

/** 调试模式下输出完整异常对象到控制台 */
export function logErrorDebug(source: string, error: unknown, meta?: ErrorDebugMeta) {
  if (!isErrorDebugEnabled()) return;
  console.error(`[ErrorDebug][${source}]`, error, meta ?? '');
}

/** 安装时打印一次开关状态，便于确认当前环境口径 */
export function logErrorDebugBanner(scene: string) {
  if (!isErrorDebugEnabled()) return;
  const source = loadRuntimeOverride() !== undefined ? '运行时开关' : 'VITE_APP_ERROR_DEBUG';
  console.info(`[ErrorDebug] ${scene} 调试错误拦截已开启（来源：${source}）`);
}

interface ErrorDebugConsoleApi {
  on(): void;
  off(): void;
  reset(): void;
  status(): boolean;
}

type ErrorDebugWindow = Window & { owlviewErrorDebug?: ErrorDebugConsoleApi };

/** 控制台入口：生产环境可执行 owlviewErrorDebug.on() / off() / reset() / status() */
export function installErrorDebugConsole() {
  if (typeof window === 'undefined') return;
  const api: ErrorDebugConsoleApi = {
    on() {
      writeRuntimeFlag('1');
      runtimeOverride = true;
      runtimeOverrideLoaded = true;
      console.info('[ErrorDebug] 调试错误拦截已开启，刷新页面后生效；关闭请执行 owlviewErrorDebug.off()');
    },
    off() {
      writeRuntimeFlag('0');
      runtimeOverride = false;
      runtimeOverrideLoaded = true;
      console.info('[ErrorDebug] 调试错误拦截已关闭，刷新页面后生效');
    },
    reset() {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* 忽略持久化异常 */
      }
      runtimeOverride = undefined;
      runtimeOverrideLoaded = false;
      console.info('[ErrorDebug] 已恢复默认开关（跟随环境变量）');
    },
    status: () => isErrorDebugEnabled()
  };
  (window as ErrorDebugWindow).owlviewErrorDebug = api;
}
