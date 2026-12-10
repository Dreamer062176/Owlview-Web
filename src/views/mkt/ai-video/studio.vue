<template>
  <div
    class="flex h-[calc(100vh-88px)] min-h-0 flex-col gap-2.5 p-2.5 max-lg:h-auto max-lg:min-h-0 max-lg:overflow-visible"
  >
    <!-- 顶栏：返回 / 商品名 / 轮次 / 参数 / 环节进度 / 全部出片 / 直发 -->
    <StudioTopBar
      :project="project"
      :rounds="rounds"
      :round="activeRound"
      :steps="roundSteps"
      :platform-name="platformName"
      :ref-duration="refDuration"
      :language="settings.language"
      :video-models="options.videoModels"
      :video-model="videoModel"
      :pending-count="pendingCount"
      :video-points="videoPoints"
      :ready-count="readyCount"
      :refreshing="loading"
      :rendering-all="renderingAll"
      @back="router.push('/mkt/ai-video')"
      @facts="factsOpen = true"
      @round="handleRoundChange"
      @update:video-model="handleVideoModelChange"
      @refresh="loadDetail()"
      @compare="compareOpen = true"
      @render-all="handleRenderAll"
      @publish="goPublish"
    />

    <!-- 三栏：素材与成片 / 舞台 / 检查器（对照 owlviewpro 创作台） -->
    <div class="grid min-h-0 flex-1 gap-2.5 lg:grid-cols-[248px_minmax(0,1fr)_400px] max-lg:grid-cols-1">
      <StudioAssetList
        :project="project"
        :round="activeRound"
        :scripts="roundScripts"
        :steps="roundSteps"
        :tasks="roundTasks"
        :selection="selection"
        :angle-map="angleMap"
        :scripting="scripting"
        :ref-duration="refDuration"
        :retrying-step-id="retryingStepId"
        class="max-lg:order-2 max-lg:max-h-[46vh]"
        @select="handleSelect"
        @retry="handleRetry"
        @edit-facts="factsOpen = true"
      />

      <StudioStage
        :project="project"
        :round="activeRound"
        :script="selectedScript"
        :selection="selection"
        :tasks="roundTasks"
        :steps="roundSteps"
        :aspect="aspect"
        :video-model="videoModel"
        :video-points="videoPoints"
        :busy-render-id="busyRenderId"
        :ready-count="readyCount"
        :retrying-step-id="retryingStepId"
        class="max-lg:order-1 max-lg:min-h-[62vh]"
        @render="handleRender"
        @retry="handleRetry"
        @publish="goPublishWithVideo"
        @share="handleShareScriptVideo"
        @download="handleDownload"
        @compare="compareOpen = true"
      />

      <StudioInspector
        :round="activeRound"
        :script="selectedScript"
        :selection="selection"
        :steps="roundSteps"
        :tasks="roundTasks"
        :angle-map="angleMap"
        :ref-duration="refDuration"
        :video-model="videoModel"
        :video-points="videoPoints"
        :busy-render-id="busyRenderId"
        :saving-script="savingScript"
        :retrying-step-id="retryingStepId"
        class="max-lg:order-3 max-lg:min-h-[52vh]"
        @save-script="handleSaveScript"
        @render="handleRender"
        @download="(script, url) => handleDownload(url, buildFileName(script))"
        @share="handleShareScriptVideo"
        @retry="handleRetry"
      />
    </div>

    <!-- 商品信息编辑 -->
    <FactsDrawer
      v-model:open="factsOpen"
      :project="project"
      :saving="savingFacts"
      @save="handleSaveFacts"
    />

    <!-- 直发挂车 -->
    <QuickPublishDrawer
      v-model:visible="publishDrawerVisible"
      :default-product-id="project?.productId"
      :default-asset-id="publishAssetId"
      :default-title="publishTitle || project?.title"
      :default-body="publishBody"
      :default-video-url="publishVideoUrl"
    />

    <!-- 一品多片 · 横向对比择优 -->
    <a-modal v-model:open="compareOpen" title="一品多片 · 成片横向对比择优" width="900px" :footer="null" destroy-on-close>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <a-card v-for="item in compareVideos" :key="item.script.id" :bordered="false" class="border" :body-style="{ padding: '12px' }">
          <div class="mb-2 flex items-center justify-between gap-2">
            <div class="truncate text-sm font-medium">
              <a-tag class="!mr-1">{{ item.script.angle || item.script.kind }}</a-tag>
              {{ item.script.title || `脚本 #${item.script.id}` }}
            </div>
          </div>
          <video :src="item.url" controls class="max-h-64 w-full rounded-lg bg-black" />
          <div class="mt-2 line-clamp-2 text-xs text-[var(--app-text-muted)]">{{ item.script.voice }}</div>
          <div class="mt-3 flex justify-end gap-2">
            <a-button size="small" @click="handleDownload(item.url, buildFileName(item.script))">下载</a-button>
            <a-button
              size="small"
              type="primary"
              @click="compareOpen = false; goPublishWithVideo(item.script, item.url)"
            >
              选此条直发挂车
            </a-button>
          </div>
        </a-card>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { message, Modal } from 'ant-design-vue';
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { createShareReviewLink } from '@/api/mkt/m2';
import {
  getAiStudioDetail,
  getAiStudioOptions,
  quoteAiGeneration,
  renderAiScript,
  retryAiStepRun,
  updateAiProjectFacts,
  updateAiScript,
  type AiGenTaskVO,
  type AiStudioDetailVO,
  type AiStudioOptionsVO
} from '@/api/mkt/ai';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';
import StudioAssetList from './StudioAssetList.vue';
import StudioInspector from './StudioInspector.vue';
import StudioStage from './StudioStage.vue';
import StudioTopBar from './StudioTopBar.vue';
import FactsDrawer from './FactsDrawer.vue';
import {
  defaultSelection,
  parseAspect,
  parseSettings,
  REF_SELECTION,
  resolveSelection,
  takesOfScript,
  type RoundView,
  type ScriptView
} from './workbench';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const detail = ref<AiStudioDetailVO | null>(null);
const options = reactive<AiStudioOptionsVO>({
  platforms: [],
  angles: [],
  textModels: [],
  videoModels: []
});

const videoModel = ref('');
const videoPoints = ref(20);
const activeRoundId = ref<number | null>(null);
const selection = ref<string>('');

const factsOpen = ref(false);
const savingFacts = ref(false);
const savingScript = ref(false);
const busyRenderId = ref<number | null>(null);
const renderingAll = ref(false);
const retryingStepId = ref<number | null>(null);
const compareOpen = ref(false);

const publishDrawerVisible = ref(false);
const publishVideoUrl = ref('');
const publishAssetId = ref<number | undefined>(undefined);
const publishTitle = ref('');
const publishBody = ref('');

let pollTimer: ReturnType<typeof setInterval> | null = null;

const projectId = () => String(route.params.id ?? '');

const project = computed(() => detail.value?.project ?? null);
const rounds = computed<RoundView[]>(() => (detail.value?.rounds ?? []) as RoundView[]);
const activeRound = computed(
  () => rounds.value.find((round) => round.id === activeRoundId.value) ?? rounds.value[0] ?? null
);

const roundScripts = computed<ScriptView[]>(() =>
  ((detail.value?.scripts ?? []) as ScriptView[]).filter((script) => script.roundId === activeRound.value?.id)
);
const roundSteps = computed(() => (detail.value?.stepRuns ?? []).filter((step) => step.roundId === activeRound.value?.id));
const roundTasks = computed<AiGenTaskVO[]>(() =>
  (detail.value?.genTasks ?? []).filter((task) => roundScripts.value.some((script) => String(script.id) === String(task.bizId)))
);
const selectedScript = computed<ScriptView | null>(() =>
  selection.value === REF_SELECTION
    ? null
    : roundScripts.value.find((script) => String(script.id) === selection.value) ?? null
);

const settings = computed(() => parseSettings(activeRound.value));
const platformName = computed(() => {
  const key = settings.value.platform;
  return options.platforms.find((platform) => platform.platformKey === key)?.name ?? key ?? '';
});
const aspect = computed<[number, number]>(() => {
  const key = settings.value.platform;
  return parseAspect(options.platforms.find((platform) => platform.platformKey === key)?.aspectRatio);
});
const angleMap = computed<Record<string, string>>(() =>
  Object.fromEntries(options.angles.map((angle) => [angle.key, angle.name]))
);
const refDuration = computed(() => settings.value.refVideoDurationSec);
const scripting = computed(() => activeRound.value?.status === 'running' || activeRound.value?.status === 'pending');
const readyCount = computed(() => roundScripts.value.filter((script) => script.status === 'ready').length);
const pendingCount = computed(
  () => roundScripts.value.filter((script) => script.status === 'draft' || script.status === 'failed').length
);

const compareVideos = computed(() =>
  roundScripts.value
    .map((script) => ({ script, url: takesOfScript(roundTasks.value, script.id)[0]?.outputUrl ?? '' }))
    .filter((item) => Boolean(item.url))
);

/** 出片点位随视频模型变化（不同模型 quotaWeight 不同） */
const refreshQuote = async () => {
  try {
    const res = await quoteAiGeneration({
      videoModel: videoModel.value || undefined,
      textModel: settings.value.textModel || undefined,
      angleCount: 1
    });
    if (res.data?.videoPointsPerScript) videoPoints.value = res.data.videoPointsPerScript;
  } catch {
    // 保持默认报价
  }
};

const syncPolling = () => {
  const stepActive = (detail.value?.stepRuns ?? []).some((step) => ['pending', 'running'].includes(step.status));
  const taskActive = (detail.value?.genTasks ?? []).some((task) =>
    ['pending', 'running', 'submitted', 'polling'].includes(task.status)
  );
  if (stepActive || taskActive) {
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        void loadDetail(true);
      }, 4000);
    }
  } else if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const loadDetail = async (silent = false) => {
  if (!silent) loading.value = true;
  try {
    const [detailRes, optionsRes] = await Promise.all([getAiStudioDetail(projectId()), getAiStudioOptions()]);
    detail.value = detailRes.data ?? null;
    if (optionsRes.data) Object.assign(options, optionsRes.data);

    // 轮次：当前轮不存在时回到最新一轮
    if (!rounds.value.some((round) => round.id === activeRoundId.value)) {
      activeRoundId.value = rounds.value[0]?.id ?? null;
    }

    // 出片模型：优先本轮创建时选的，其次第一项
    if (!videoModel.value) {
      const preferred = settings.value.videoModel;
      videoModel.value = options.videoModels.some((model) => model.modelKey === preferred)
        ? preferred
        : options.videoModels[0]?.modelKey ?? '';
      void refreshQuote();
    }

    // 选中项：脚本被替换 / 轮次切换后回落
    selection.value = resolveSelection(activeRound.value, roundScripts.value, selection.value) ?? '';
    syncPolling();
  } finally {
    if (!silent) loading.value = false;
  }
};

const handleRoundChange = (roundId: number) => {
  activeRoundId.value = roundId;
  const nextRound = rounds.value.find((round) => round.id === roundId) ?? null;
  const nextScripts = ((detail.value?.scripts ?? []) as ScriptView[]).filter((script) => script.roundId === roundId);
  selection.value = defaultSelection(nextRound, nextScripts) ?? '';
  const preferred = parseSettings(nextRound).videoModel;
  if (preferred && options.videoModels.some((model) => model.modelKey === preferred)) {
    videoModel.value = preferred;
  }
  window.scrollTo({ top: 0 });
};

const handleSelect = (key: string) => {
  selection.value = key;
};

const handleVideoModelChange = (value: string) => {
  videoModel.value = value;
};

watch(videoModel, () => {
  void refreshQuote();
});

const handleSaveFacts = async (facts: Record<string, unknown>) => {
  savingFacts.value = true;
  try {
    await updateAiProjectFacts(projectId(), facts);
    message.success('商品信息已保存，之后出片按新的商品信息');
    factsOpen.value = false;
    await loadDetail(true);
  } finally {
    savingFacts.value = false;
  }
};

const handleSaveScript = async (script: ScriptView, patch: Record<string, unknown>) => {
  savingScript.value = true;
  try {
    await updateAiScript(script.id, patch as Partial<ScriptView>);
    message.success('脚本已保存');
    await loadDetail(true);
  } finally {
    savingScript.value = false;
  }
};

const handleRender = async (script: ScriptView) => {
  if (!videoModel.value) {
    message.warning('请先在后台启用视频模型并在此选择');
    return;
  }
  busyRenderId.value = script.id;
  try {
    await renderAiScript(script.id, videoModel.value, script.promptEdit);
    message.success('已提交出片任务并冻结对应额度点');
    await loadDetail(true);
  } finally {
    busyRenderId.value = null;
  }
};

const handleRenderAll = async () => {
  if (!videoModel.value) {
    message.warning('请先选择视频模型');
    return;
  }
  const pending = roundScripts.value.filter((script) => script.status === 'draft' || script.status === 'failed');
  if (pending.length === 0) {
    message.info('本轮所有脚本均已出片或正在渲染中');
    return;
  }
  const totalPoints = pending.length * videoPoints.value;
  try {
    await new Promise<void>((resolve, reject) => {
      Modal.confirm({
        title: '全部出片确认',
        content: `即将提交 ${pending.length} 条脚本出片，预计冻结 ${totalPoints} 额度点（失败自动退点），确认继续？`,
        okText: '确认出片',
        cancelText: '取消',
        onOk: () => resolve(),
        onCancel: () => reject(new Error('cancel'))
      });
    });
  } catch {
    return;
  }
  renderingAll.value = true;
  const failed: string[] = [];
  try {
    for (const script of pending) {
      try {
        await renderAiScript(script.id, videoModel.value, script.promptEdit);
      } catch {
        failed.push(script.title || `脚本 #${script.id}`);
      }
    }
    if (failed.length > 0) {
      message.warning(`已提交 ${pending.length - failed.length} 条；${failed.length} 条失败（${failed.join('、')}）`);
    } else {
      message.success(`已提交 ${pending.length} 条出片任务`);
    }
    await loadDetail(true);
  } finally {
    renderingAll.value = false;
  }
};

const handleRetry = async (stepRunId: number) => {
  retryingStepId.value = stepRunId;
  try {
    await retryAiStepRun(stepRunId);
    message.success('已重新入队重试该环节');
    await loadDetail(true);
  } finally {
    retryingStepId.value = null;
  }
};

const buildFileName = (script: ScriptView) => {
  const takes = takesOfScript(roundTasks.value, script.id);
  return `${project.value?.title || '成片'}-${script.title || `脚本${script.id}`}-第${Math.max(takes.length, 1)}条.mp4`;
};

const handleDownload = (url: string, name: string) => {
  if (!url) return;
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.target = '_blank';
  link.rel = 'noopener';
  link.click();
};

const assetIdForUrl = (url?: string): number | undefined =>
  detail.value?.assets?.find((asset) => asset.url && asset.url === url)?.id;

const goPublish = () => {
  const first = compareVideos.value[0];
  publishVideoUrl.value = first?.url ?? '';
  publishAssetId.value = assetIdForUrl(first?.url);
  publishTitle.value = project.value?.title ?? '';
  publishBody.value = first?.script.voice ?? roundScripts.value[0]?.voice ?? '';
  publishDrawerVisible.value = true;
};

const goPublishWithVideo = (script: ScriptView, url: string) => {
  publishVideoUrl.value = url ?? '';
  publishAssetId.value = assetIdForUrl(url);
  publishTitle.value = script?.title || project.value?.title || '';
  publishBody.value = script?.voice ?? '';
  publishDrawerVisible.value = true;
};

const handleShareScriptVideo = async (script: ScriptView, url: string) => {
  if (!url) return;
  const res = await createShareReviewLink({
    title: script?.title || project.value?.title || 'AI 成片审稿',
    kind: 'video',
    mediaUrl: url,
    scriptText: script?.voice ?? '',
    expireDays: 7
  });
  const fullUrl = `${window.location.origin}${res.data?.sharePath ?? ''}`;
  try {
    await navigator.clipboard.writeText(fullUrl);
    message.success('已生成 7 天有效免登录看稿链接并复制到剪贴板');
  } catch {
    message.info(`看稿链接：${fullUrl}`);
  }
};

onMounted(() => {
  void loadDetail();
});

onBeforeUnmount(() => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});
</script>

<style>
/* 创作台面板（对照 owlviewpro 的 chrome panel：浅底 + 细描边 + 大圆角） */
.studio-panel {
  background: var(--app-surface-bg);
  border: 1px solid var(--app-surface-border);
  border-radius: 20px;
  min-height: 0;
}

.studio-chip {
  display: inline-flex;
  height: 28px;
  align-items: center;
  gap: 4px;
  padding: 0 10px;
  border: 1px solid var(--app-surface-border);
  border-radius: 999px;
  font-size: 12px;
  white-space: nowrap;
}

.studio-item {
  position: relative;
  display: flex;
  width: 100%;
  align-items: center;
  gap: 10px;
  padding: 8px 10px 8px 12px;
  border-radius: 16px;
  text-align: left;
  transition: background-color 0.15s ease;
}

.studio-item:hover {
  background: rgba(127, 127, 127, 0.1);
}

.studio-item--active {
  background: var(--app-accent-soft);
}

.studio-item--active::before {
  content: '';
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: 0;
  width: 3px;
  border-radius: 999px;
  background: var(--app-accent-strong);
}

.studio-mini {
  position: relative;
  display: block;
  height: 60px;
  width: 36px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 8px;
  background: rgba(127, 127, 127, 0.16);
}

.studio-state {
  display: grid;
  max-width: 24rem;
  justify-items: center;
  gap: 10px;
  padding: 0 24px;
  text-align: center;
  font-size: 13px;
}
</style>
