import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  DEFAULT_LANDING_SETTINGS,
  getPublicLandingShowcase,
  type LandingSettings,
  type LandingShowcaseItem
} from '@/api/mkt/landing';

const LOAD_TIMEOUT_MS = 4000;
const DISSOLVE_MS = 900;

function readSaveData(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return nav.connection?.saveData === true;
}

function readReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/**
 * 首页与登录页展示轮播播放器（参考 OwlviewPro useShowcasePlayer）：
 * 支持图片与视频混排、封面先行无缝淡入、4s 加载超时兜底、切页自动暂停、省流量/减少动态自动降级。
 */
export function useLandingShowcase() {
  const loaded = ref(false);
  const settings = ref<LandingSettings>({ ...DEFAULT_LANDING_SETTINGS });
  const items = ref<LandingShowcaseItem[]>([]);

  const rawIndex = ref(0);
  const prevIndex = ref<number | null>(null);
  const paused = ref(false);
  const hidden = ref(typeof document !== 'undefined' ? document.hidden : false);
  const reducedMotion = ref(readReducedMotion());
  const settledId = ref<string | number | null>(null);

  let dissolveTimer: number | undefined;
  let loadTimer: number | undefined;

  const activeItems = computed(() => (settings.value.enabled ? items.value.filter((i) => i.enabled !== false && i.mediaUrl) : []));
  const count = computed(() => activeItems.value.length);
  const index = computed(() => (count.value === 0 ? 0 : ((rawIndex.value % count.value) + count.value) % count.value));
  const current = computed(() => (count.value > 0 ? activeItems.value[index.value] : undefined));
  const nextIdx = computed(() => (count.value > 1 ? (index.value + 1) % count.value : null));

  const playVideo = computed(() => {
    if (reducedMotion.value) return false;
    if (settings.value.posterOnlyOnSaveData && readSaveData()) return false;
    return true;
  });

  const autoAdvance = computed(() => !reducedMotion.value && count.value > 1);

  const settled = computed(() => {
    const cur = current.value;
    if (!cur) return false;
    if (cur.mediaType === 'image' || !playVideo.value) return true;
    return settledId.value === cur.id;
  });

  const currentDurationMs = computed(() => {
    const cur = current.value;
    const sec = cur && cur.durationSec > 0 ? cur.durationSec : settings.value.defaultDurationSec || 7;
    return Math.max(4, Math.min(30, sec)) * 1000;
  });

  const running = computed(() => autoAdvance.value && !paused.value && !hidden.value && settled.value);

  const goTo = (target: number) => {
    if (count.value <= 1) return;
    const normalized = ((target % count.value) + count.value) % count.value;
    if (normalized === index.value) return;
    prevIndex.value = index.value;
    rawIndex.value = normalized;
    window.clearTimeout(dissolveTimer);
    dissolveTimer = window.setTimeout(
      () => {
        prevIndex.value = null;
      },
      reducedMotion.value ? 0 : DISSOLVE_MS
    );
  };

  const advance = () => {
    if (count.value > 1) {
      goTo((index.value + 1) % count.value);
    }
  };

  const settle = (id: string | number) => {
    settledId.value = id;
  };

  const togglePause = () => {
    paused.value = !paused.value;
  };

  watch(
    () => [current.value?.id, current.value?.mediaType, playVideo.value] as const,
    ([id, mediaType, canVideo]) => {
      window.clearTimeout(loadTimer);
      if (id === undefined) return;
      if (mediaType === 'image' || !canVideo) {
        settledId.value = id;
        return;
      }
      loadTimer = window.setTimeout(() => {
        settledId.value = id;
      }, LOAD_TIMEOUT_MS);
    },
    { immediate: true }
  );

  const onVisibilityChange = () => {
    hidden.value = document.hidden;
  };

  onMounted(async () => {
    document.addEventListener('visibilitychange', onVisibilityChange);
    try {
      const res = await getPublicLandingShowcase();
      if (res.data?.settings) {
        settings.value = { ...DEFAULT_LANDING_SETTINGS, ...res.data.settings };
      }
      if (Array.isArray(res.data?.items)) {
        items.value = res.data.items;
      }
    } catch {
      // 接口失败时静默回退默认深蓝主题，绝不阻断登录或访问
    } finally {
      loaded.value = true;
    }
  });

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.clearTimeout(dissolveTimer);
    window.clearTimeout(loadTimer);
  });

  return {
    loaded,
    settings,
    items: activeItems,
    count,
    index,
    prevIndex,
    nextIdx,
    current,
    paused,
    hidden,
    playVideo,
    reducedMotion,
    running,
    currentDurationMs,
    goTo,
    advance,
    settle,
    togglePause
  };
}

export type LandingShowcasePlayer = ReturnType<typeof useLandingShowcase>;
