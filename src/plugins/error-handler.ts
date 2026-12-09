import type { App } from 'vue';
import type { Router } from 'vue-router';
import { ElMessage } from 'element-plus';
import { isHandledRequestError } from '@/utils/request';

const IGNORED_PATTERNS = [/ResizeObserver loop/i, /Script error\.?/i, /NavigationDuplicated/i];
const CHUNK_LOAD_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /Loading chunk [\d]+ failed/i
];

const RECENT_ERROR_TTL_MS = 3000;
const recentErrors = new Map<string, number>();

function extractReadableMessage(error: unknown): string {
  if (!error) return '页面发生未知异常';
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message || error.name || '页面运行异常';
  if (typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    if (typeof obj.msg === 'string' && obj.msg) return obj.msg;
    if (typeof obj.message === 'string' && obj.message) return obj.message;
  }
  return '页面发生未知异常';
}

function shouldIgnore(message: string): boolean {
  return IGNORED_PATTERNS.some((pattern) => pattern.test(message));
}

function isChunkLoadError(message: string): boolean {
  return CHUNK_LOAD_PATTERNS.some((pattern) => pattern.test(message));
}

function notifyErrorOnce(message: string) {
  const now = Date.now();
  const lastAt = recentErrors.get(message) ?? 0;
  if (now - lastAt < RECENT_ERROR_TTL_MS) return;
  recentErrors.set(message, now);

  // 定期清理过期记录，避免长期运行内存增长
  if (recentErrors.size > 50) {
    for (const [key, ts] of recentErrors.entries()) {
      if (now - ts >= RECENT_ERROR_TTL_MS) recentErrors.delete(key);
    }
  }

  ElMessage.error({
    message,
    duration: 4000,
    grouping: true
  });
}

function reportError(source: string, error: unknown, extra?: Record<string, unknown>) {
  if (isHandledRequestError(error)) {
    return;
  }

  const rawMsg = extractReadableMessage(error);
  if (shouldIgnore(rawMsg)) {
    return;
  }

  console.error(`[WebErrorInterceptor][${source}]`, error, extra ?? '');

  if (isChunkLoadError(rawMsg)) {
    const reloadKey = 'owlview_chunk_reloaded';
    if (!sessionStorage.getItem(reloadKey)) {
      sessionStorage.setItem(reloadKey, '1');
      notifyErrorOnce('检测到版本更新，正在自动刷新页面...');
      window.location.reload();
      return;
    }
    notifyErrorOnce('页面资源加载失败，请手动刷新浏览器');
    return;
  }

  const displayMsg = import.meta.env.DEV ? `[${source}] ${rawMsg}` : '页面操作异常，请稍后重试';
  notifyErrorOnce(displayMsg);
}

/**
 * 安装 Web 端全局报错拦截器（Vue 组件错误 / 未捕获 Promise / 全局 JS 运行时 / 路由分包加载失败）
 */
export function installGlobalErrorInterceptor(app: App, router: Router) {
  // 1. Vue 组件渲染、生命周期、事件回调异常
  app.config.errorHandler = (err, instance, info) => {
    const opts = instance?.$options as Record<string, unknown> | undefined;
    const compName = String(opts?.name || opts?.['__name'] || 'AnonymousComponent');
    reportError('Vue', err, { component: compName, info, path: router.currentRoute.value.fullPath });
  };

  // 2. 未捕获的 Promise Rejection（已由 request.ts 提示过的接口异常仅静默吞掉，避免重复弹窗）
  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    if (isHandledRequestError(reason)) {
      event.preventDefault();
      return;
    }
    if (typeof reason === 'string' && reason.includes('会话已过期')) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    reportError('Promise', reason, { path: router.currentRoute.value.fullPath });
  });

  // 3. 全局同步 JS 运行时异常
  window.addEventListener('error', (event: ErrorEvent) => {
    const err = event.error || event.message;
    if (!err) return;
    reportError('Runtime', err, {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      path: router.currentRoute.value.fullPath
    });
  });

  // 4. 路由跳转 / 懒加载分包异常
  router.onError((err, to) => {
    reportError('Router', err, { to: to?.fullPath });
  });
}
