<template>
  <div class="flex h-[calc(100vh-88px)] flex-col gap-4 p-4 lg:flex-row">
    <!-- 左栏：三步表单 -->
    <aside
      class="flex w-full shrink-0 flex-col rounded-2xl border p-4 lg:w-[400px]"
      style="border-color: var(--app-surface-border); background: var(--app-surface-bg)"
    >
      <div class="mb-4 flex items-center gap-1.5">
        <button
          v-for="(item, index) in steps"
          :key="item.key"
          type="button"
          class="flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs transition-colors"
          :style="
            step === item.key
              ? { background: 'var(--app-text-title)', color: 'var(--app-surface-bg)' }
              : { background: 'rgba(127, 127, 127, 0.08)', color: 'var(--app-text-muted)' }
          "
          @click="step = item.key"
        >
          <span class="tabular-nums">{{ index + 1 }}</span>
          {{ item.label }}
        </button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto pr-1">
        <CopyStep
          v-if="step === 'copy'"
          ref="copyStepRef"
          :platforms="options.platforms"
          :product-id="linkedProductId"
          :loading="copyLoading"
          :points="pricing.copyGenerate"
          @submit="handleOptimize"
        />
        <ImageStep
          v-else-if="step === 'image'"
          :points="pricing.toolGenerate"
          :default-prompt="defaultPrompt"
          :submitting="submitting === 'image'"
          @submit="handleImageSubmit"
        />
        <VideoStep
          v-else
          :points="pricing.toolGenerate"
          :first-frame-url="selectedImageUrl || undefined"
          :first-frame-asset-id="selectedImageAssetId"
          :default-prompt="defaultPrompt"
          :video-models="options.videoModels"
          :submitting="submitting === 'video'"
          @submit="handleVideoSubmit"
        />
      </div>

      <div class="mt-3 flex items-center justify-between gap-2 border-t pt-3" style="border-color: var(--app-surface-border)">
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs disabled:opacity-30"
          style="background: rgba(127, 127, 127, 0.1)"
          :disabled="step === 'copy'"
          @click="goPrev"
        >
          上一步
        </button>
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs disabled:opacity-30"
          style="background: rgba(127, 127, 127, 0.1)"
          :disabled="step === 'video'"
          @click="goNext"
        >
          下一步
        </button>
      </div>
    </aside>

    <!-- 中栏：结果预览 -->
    <section
      class="flex min-h-[420px] min-w-0 flex-1 flex-col rounded-2xl border p-5"
      style="border-color: var(--app-surface-border); background: var(--app-surface-bg)"
    >
      <div class="mb-4 flex items-center gap-2">
        <span class="text-[15px] font-semibold">{{ stepTitle }}</span>
        <span v-if="runningCount > 0" class="text-[11px] text-[var(--app-text-muted)]">
          · {{ runningCount }} 个任务进行中
        </span>
        <a-button size="small" class="ml-auto" @click="refresh">刷新</a-button>
        <a-button size="small" @click="handleReset">新建创作</a-button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto pr-1">
        <!-- 文案版本对比 -->
        <template v-if="step === 'copy'">
          <div v-if="copyVersions.length === 0" class="grid h-full min-h-[320px] place-items-center text-center">
            <div class="text-sm text-[var(--app-text-muted)]">
              <FileTextOutlined class="mb-2 text-3xl opacity-30" />
              <div>在左侧粘贴原文案，AI 会优化出 3 个不同角度的版本</div>
            </div>
          </div>
          <div v-else class="space-y-3">
            <div class="flex items-center gap-2 text-xs text-[var(--app-text-muted)]">
              <span>{{ copyVersions.length }} 个版本</span>
              <span>· 点选一版用于后续图片与视频</span>
              <a-button size="small" type="link" class="!ml-auto" @click="step = 'image'">
                用这版去做图
                <ArrowRightOutlined />
              </a-button>
            </div>
            <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <button
                v-for="(version, index) in copyVersions"
                :key="version.copyId ?? index"
                type="button"
                class="relative flex h-full flex-col rounded-xl border p-3 text-left"
                :style="{
                  borderColor: index === selectedCopyIndex ? 'var(--app-text-title)' : 'var(--app-surface-border)'
                }"
                @click="selectCopy(index)"
              >
                <div class="flex items-center gap-2 text-[11px] text-[var(--app-text-muted)]">
                  <span>版本 {{ index + 1 }}</span>
                  <span class="ml-auto tabular-nums">{{ version.score }} 分</span>
                </div>
                <div class="mt-1.5 text-sm font-semibold">{{ version.title || '未命名版本' }}</div>
                <p class="mt-1 max-h-44 overflow-hidden whitespace-pre-line text-[13px] leading-relaxed">{{ version.body }}</p>
                <div v-if="version.hashtags" class="mt-2 text-[11px] text-[var(--app-text-muted)]">{{ version.hashtags }}</div>
                <div class="mt-auto flex flex-wrap gap-1 pt-2">
                  <span
                    v-for="flag in version.flags"
                    :key="flag.word"
                    class="rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] text-red-500"
                  >
                    {{ flag.word }}
                  </span>
                  <span v-if="version.flags.length === 0" class="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-600">
                    合规通过
                  </span>
                </div>
              </button>
            </div>
          </div>
        </template>

        <!-- 图片结果 -->
        <template v-else-if="step === 'image'">
          <div v-if="imageTasks.length === 0" class="grid h-full min-h-[320px] place-items-center text-center">
            <div class="text-sm text-[var(--app-text-muted)]">
              <PictureOutlined class="mb-2 text-3xl opacity-30" />
              <div>在左侧上传底图或描述画面，生成后在这里挑选</div>
            </div>
          </div>
          <div v-else class="grid grid-cols-2 gap-3 md:grid-cols-3">
            <div
              v-for="task in imageTasks"
              :key="task.genTaskId"
              class="overflow-hidden rounded-xl border"
              :style="{
                borderColor: task.resultUrl && task.resultUrl === selectedImageUrl ? 'var(--app-text-title)' : 'var(--app-surface-border)'
              }"
            >
              <img
                v-if="task.resultUrl"
                :src="task.resultUrl"
                alt=""
                class="aspect-square w-full cursor-pointer object-cover"
                @click="handleUseImage(task)"
              />
              <div v-else class="grid aspect-square place-items-center" style="background: rgba(127, 127, 127, 0.08)">
                <TaskBadge :status="task.status" :error="task.error" />
              </div>
              <div class="flex items-center justify-between gap-2 px-2 py-1.5 text-[11px]">
                <span class="truncate text-[var(--app-text-muted)]">{{ shortText(task.prompt) }}</span>
                <button type="button" class="shrink-0" style="color: var(--app-accent-strong)" @click="openUrl(task.resultUrl)">
                  下载
                </button>
              </div>
            </div>
          </div>
        </template>

        <!-- 视频结果 -->
        <template v-else>
          <div v-if="videoTasks.length === 0" class="grid h-full min-h-[320px] place-items-center text-center">
            <div class="text-sm text-[var(--app-text-muted)]">
              <VideoCameraOutlined class="mb-2 text-3xl opacity-30" />
              <div>用选中的图片作为首帧，或直接文生视频</div>
            </div>
          </div>
          <div v-else class="grid grid-cols-2 gap-3 md:grid-cols-3">
            <div
              v-for="task in videoTasks"
              :key="task.genTaskId"
              class="overflow-hidden rounded-xl border"
              style="border-color: var(--app-surface-border)"
            >
              <video
                v-if="task.resultUrl"
                :src="task.resultUrl"
                controls
                class="aspect-[9/16] w-full bg-black object-contain"
              />
              <div v-else class="grid aspect-[9/16] place-items-center" style="background: rgba(127, 127, 127, 0.08)">
                <TaskBadge :status="task.status" :error="task.error" />
              </div>
              <div class="flex items-center justify-between gap-2 px-2 py-1.5 text-[11px]">
                <span class="truncate text-[var(--app-text-muted)]">{{ shortText(task.prompt) }}</span>
                <button type="button" class="shrink-0" style="color: var(--app-accent-strong)" @click="openUrl(task.resultUrl)">
                  下载
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>
    </section>

    <!-- 右栏：资产轨 -->
    <aside
      class="flex w-full shrink-0 flex-col rounded-2xl border p-3 lg:w-[280px]"
      style="border-color: var(--app-surface-border); background: var(--app-surface-bg)"
    >
      <CreationRail
        :assets="assets"
        :tasks="tasks"
        :selected-image-url="selectedImageUrl"
        @use-image="handleUseImageFromRail"
        @preview="openUrl"
      />
    </aside>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowRightOutlined,
  FileTextOutlined,
  PictureOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getAiStudioOptions, type AiStudioOptionsVO } from '@/api/mkt/ai';
import {
  generateCreationAsset,
  getCreationTasks,
  optimizeCopyByAi,
  type CopyAction,
  type CopyLength,
  type CopyVersionVO,
  type CreationGenerateBO,
  type CreationTaskItem
} from '@/api/mkt/creation';
import type { AssetVO } from '@/api/mkt/m2';
import { getQuotaPricing } from '@/api/mkt/quota';
import CopyStep from './CopyStep.vue';
import CreationRail from './CreationRail.vue';
import ImageStep from './ImageStep.vue';
import TaskBadge from './TaskBadge.vue';
import VideoStep from './VideoStep.vue';

const steps = [
  { key: 'copy', label: '文案' },
  { key: 'image', label: '图片' },
  { key: 'video', label: '视频' }
] as const;
type StepKey = (typeof steps)[number]['key'];

const DRAFT_KEY = 'mkt:free-creation';

const route = useRoute();

const step = ref<StepKey>('copy');
const sessionId = ref('');
const options = ref<AiStudioOptionsVO>({ platforms: [], angles: [], textModels: [], videoModels: [] });
const pricing = ref({ copyGenerate: 5, toolGenerate: 15 });
const copyLoading = ref(false);
const copyVersions = ref<CopyVersionVO[]>([]);
const selectedCopyIndex = ref(0);
const tasks = ref<CreationTaskItem[]>([]);
const assets = ref<AssetVO[]>([]);
const selectedImageUrl = ref('');
const selectedImageAssetId = ref<number | undefined>(undefined);
const submitting = ref<'' | 'image' | 'video'>('');

const linkedProductId = computed(() => {
  const id = Number(route.query.productId);
  return Number.isFinite(id) && id > 0 ? id : undefined;
});

const stepTitle = computed(() => {
  if (step.value === 'copy') return '文案版本';
  if (step.value === 'image') return '图片结果';
  return '视频结果';
});

const selectedCopy = computed(() => copyVersions.value[selectedCopyIndex.value]);
const defaultPrompt = computed(() => {
  if (!selectedCopy.value) return '';
  return `${selectedCopy.value.title}；${selectedCopy.value.body}`.replace(/\s*\n+\s*/g, ' ');
});

const isRunning = (status: string) => ['pending', 'running'].includes(status);
const imageTasks = computed(() =>
  tasks.value.filter((task) => (task.mode ?? '').startsWith('image.') || task.toolKey.includes('img2img') || task.toolKey.includes('txt2img'))
);
const videoTasks = computed(() => tasks.value.filter((task) => (task.mode ?? '').startsWith('video.')));
const runningCount = computed(() => tasks.value.filter((task) => isRunning(task.status)).length);

let pollTimer: ReturnType<typeof setInterval> | null = null;

const syncPolling = () => {
  const active = tasks.value.some((task) => isRunning(task.status));
  if (active && !pollTimer) {
    pollTimer = setInterval(() => {
      if (document.hidden) return;
      void refresh();
    }, 3000);
  } else if (!active && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const refresh = async () => {
  if (!sessionId.value) return;
  try {
    const res = await getCreationTasks(sessionId.value);
    tasks.value = res.data?.tasks ?? [];
    assets.value = res.data?.assets ?? [];
  } catch {
    // 轮询失败静默，等待下一次重试
  }
  syncPolling();
};

const persistDraft = () => {
  try {
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        sessionId: sessionId.value,
        step: step.value,
        versions: copyVersions.value,
        selectedIndex: selectedCopyIndex.value,
        selectedImageUrl: selectedImageUrl.value,
        selectedImageAssetId: selectedImageAssetId.value
      })
    );
  } catch {
    // 忽略存储失败（隐私模式等）
  }
};

const restoreDraft = () => {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    const draft = JSON.parse(raw);
    sessionId.value = typeof draft.sessionId === 'string' ? draft.sessionId : '';
    step.value = ['copy', 'image', 'video'].includes(draft.step) ? draft.step : 'copy';
    copyVersions.value = Array.isArray(draft.versions) ? draft.versions : [];
    selectedCopyIndex.value = Number.isInteger(draft.selectedIndex) ? draft.selectedIndex : 0;
    selectedImageUrl.value = typeof draft.selectedImageUrl === 'string' ? draft.selectedImageUrl : '';
    selectedImageAssetId.value = typeof draft.selectedImageAssetId === 'number' ? draft.selectedImageAssetId : undefined;
  } catch {
    // 草稿损坏时从空态开始
  }
};

const handleOptimize = async (payload: {
  sourceText: string;
  platform: string;
  action: CopyAction;
  tone: string;
  length: CopyLength;
}) => {
  copyLoading.value = true;
  try {
    const res = await optimizeCopyByAi({
      ...payload,
      versions: 3,
      productId: linkedProductId.value,
      sessionId: sessionId.value || undefined
    });
    const data = res.data;
    if (data?.sessionId) {
      sessionId.value = data.sessionId;
    }
    copyVersions.value = data?.versions ?? [];
    selectedCopyIndex.value = 0;
    message.success(`已优化出 ${copyVersions.value.length} 个版本`);
    await refresh();
    persistDraft();
  } finally {
    copyLoading.value = false;
  }
};

const handleImageSubmit = async (payload: CreationGenerateBO) => {
  submitting.value = 'image';
  try {
    const res = await generateCreationAsset({ ...payload, sessionId: sessionId.value || undefined });
    if (res.data?.sessionId) {
      sessionId.value = res.data.sessionId;
    }
    message.success('已提交图片生成，完成后自动进入右侧资产轨');
    await refresh();
    persistDraft();
  } finally {
    submitting.value = '';
  }
};

const handleVideoSubmit = async (payload: CreationGenerateBO) => {
  submitting.value = 'video';
  try {
    const res = await generateCreationAsset({ ...payload, sessionId: sessionId.value || undefined });
    if (res.data?.sessionId) {
      sessionId.value = res.data.sessionId;
    }
    message.success('已提交视频生成，可在右侧查看进度');
    await refresh();
    persistDraft();
  } finally {
    submitting.value = '';
  }
};

const assetIdOf = (genTaskId: number) => assets.value.find((item) => item.refId === genTaskId)?.id;

const handleUseImage = (task: CreationTaskItem) => {
  if (!task.resultUrl) return;
  selectedImageUrl.value = task.resultUrl;
  selectedImageAssetId.value = assetIdOf(task.genTaskId);
  persistDraft();
};

const handleUseImageFromRail = (url: string, assetId?: number) => {
  selectedImageUrl.value = url;
  selectedImageAssetId.value = assetId;
  step.value = 'video';
  persistDraft();
};

const selectCopy = (index: number) => {
  selectedCopyIndex.value = index;
  persistDraft();
};

const goPrev = () => {
  const index = steps.findIndex((item) => item.key === step.value);
  if (index > 0) {
    step.value = steps[index - 1].key;
  }
};

const goNext = () => {
  const index = steps.findIndex((item) => item.key === step.value);
  if (index >= 0 && index < steps.length - 1) {
    step.value = steps[index + 1].key;
  }
};

const handleReset = () => {
  sessionId.value = '';
  copyVersions.value = [];
  selectedCopyIndex.value = 0;
  tasks.value = [];
  assets.value = [];
  selectedImageUrl.value = '';
  selectedImageAssetId.value = undefined;
  step.value = 'copy';
  sessionStorage.removeItem(DRAFT_KEY);
};

const shortText = (text?: string) => {
  if (!text) return '';
  return text.length > 24 ? `${text.slice(0, 24)}…` : text;
};

const openUrl = (url: string) => {
  if (url) {
    window.open(url, '_blank');
  }
};

watch(step, () => persistDraft());

onMounted(async () => {
  restoreDraft();
  const [optionsRes, pricingRes] = await Promise.all([
    getAiStudioOptions().catch(() => null),
    getQuotaPricing().catch(() => null)
  ]);
  if (optionsRes?.data) {
    options.value = {
      platforms: optionsRes.data.platforms ?? [],
      angles: optionsRes.data.angles ?? [],
      textModels: optionsRes.data.textModels ?? [],
      videoModels: optionsRes.data.videoModels ?? []
    };
  }
  if (pricingRes?.data) {
    pricing.value = {
      copyGenerate: pricingRes.data.copyGenerate ?? 5,
      toolGenerate: pricingRes.data.toolGenerate ?? 15
    };
  }
  if (sessionId.value) {
    await refresh();
  }
});

onBeforeUnmount(() => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});
</script>
