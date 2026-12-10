<template>
  <section class="studio-panel flex min-h-0 flex-col overflow-hidden">
    <!-- 走带条：多条成片切换 + 下载 / 分享 / 直发 -->
    <div v-if="playable" class="flex flex-wrap items-center gap-2 px-3 pt-3">
      <div v-if="!isRef && takes.length > 1" class="flex items-center gap-0.5 rounded-full border px-1 py-0.5" style="border-color: var(--app-surface-border)">
        <button
          v-for="(take, index) in takes"
          :key="take.id"
          type="button"
          class="inline-flex h-6 items-center rounded-full px-2.5 text-xs transition-colors"
          :class="index === takeIndex ? 'bg-[var(--app-accent-soft)] font-medium text-[var(--app-accent-strong)]' : 'opacity-65 hover:opacity-100'"
          @click="takeIndex = index"
        >
          第 {{ takes.length - index }} 条
        </button>
      </div>

      <span class="flex-1" />

      <a-tooltip :title="isRef ? '下载参考原片' : '下载成片'">
        <a-button size="small" type="text" @click="emit('download', currentSrc, downloadName)">
          <template #icon><DownloadOutlined /></template>
        </a-button>
      </a-tooltip>
      <a-button v-if="!isRef && script" size="small" type="text" @click="emit('share', script, currentSrc)">
        <template #icon><LinkOutlined /></template>
        分享看稿
      </a-button>
      <a-button v-if="!isRef && script" size="small" type="primary" ghost @click="emit('publish', script, currentSrc)">
        <template #icon><ShoppingCartOutlined /></template>
        带此成片直发挂车
      </a-button>
      <a-button v-if="readyCount >= 2" size="small" @click="emit('compare')">
        对比择优 {{ readyCount }}
      </a-button>
    </div>

    <div class="flex min-h-0 flex-1 items-center justify-center p-4">
      <!-- 可播放：按本轮平台画幅铺满 -->
      <div
        v-if="playable"
        class="studio-frame"
        :style="{ aspectRatio: `${aspect[0]} / ${aspect[1]}` }"
      >
        <video :key="currentSrc" :src="currentSrc" controls playsinline class="size-full bg-black object-contain" />
      </div>

      <!-- 原片 -->
      <div v-else-if="isRef" class="studio-state">
        <VideoCameraOutlined class="text-2xl opacity-40" />
        <b>本轮没有可播放的参考原片</b>
      </div>

      <!-- 脚本状态卡 -->
      <div v-else-if="script" class="studio-state">
        <template v-if="script.status === 'rendering'">
          <LoadingOutlined spin class="text-2xl text-[var(--app-accent-strong)]" />
          <b>出片中</b>
          <span class="text-xs text-[var(--app-text-muted)]">任务已提交，完成后自动出现在这里</span>
        </template>

        <template v-else-if="script.status === 'failed'">
          <CloseCircleOutlined class="text-2xl text-red-500" />
          <b>出片失败</b>
          <span class="max-w-xs text-xs text-[var(--app-text-muted)]">{{ latestTask?.error || '原因未知' }}</span>
          <a-button type="primary" shape="round" :loading="busyRenderId === script.id" :disabled="!videoModel" @click="emit('render', script)">
            <template #icon><ReloadOutlined /></template>
            重新出片 ✦{{ videoPoints }}
          </a-button>
        </template>

        <template v-else>
          <FileImageOutlined class="text-2xl opacity-40" />
          <b class="text-[15px]">{{ script.title || `脚本 #${script.id}` }}</b>
          <span class="max-w-sm text-xs leading-relaxed text-[var(--app-text-muted)]">{{ previewText }}</span>
          <a-button
            type="primary"
            shape="round"
            :loading="busyRenderId === script.id"
            :disabled="!videoModel"
            :title="videoModel ? '按当前脚本出片' : '请先在后台启用视频模型并选择'"
            @click="emit('render', script)"
          >
            <template #icon><PlayCircleOutlined /></template>
            出片 ✦{{ videoPoints }}
          </a-button>
          <span v-if="!videoModel" class="text-xs text-red-500">后台未启用视频模型，请先在「渠道与模型」启用</span>
        </template>
      </div>

      <!-- 轮次状态卡 -->
      <div v-else-if="round" class="studio-state">
        <template v-if="round.status === 'failed'">
          <CloseCircleOutlined class="text-2xl text-red-500" />
          <b>本轮写脚本失败</b>
          <span class="max-w-sm text-xs leading-relaxed text-[var(--app-text-muted)]">{{ round.error || '原因未知' }}</span>
          <a-button v-if="failedStep" shape="round" :loading="retryingStepId === failedStep.id" @click="emit('retry', failedStep.id)">
            <template #icon><ReloadOutlined /></template>
            重试失败环节
          </a-button>
        </template>

        <template v-else-if="round.status === 'running' || round.status === 'pending'">
          <LoadingOutlined spin class="text-2xl text-[var(--app-accent-strong)]" />
          <b>{{ pendingStepName || '写脚本中' }}</b>
          <span class="text-xs text-[var(--app-text-muted)]">四环节正在后台并行执行，完成后这里会出现脚本与成片</span>
        </template>

        <template v-else>
          <FileImageOutlined class="text-2xl opacity-40" />
          <b>本轮还没有成片</b>
          <span class="text-xs text-[var(--app-text-muted)]">在左侧选择一份脚本即可查看或提交出片</span>
        </template>
      </div>

      <div v-else class="studio-state">
        <LoadingOutlined spin class="text-2xl opacity-40" />
        <b>正在加载创作台</b>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  CloseCircleOutlined,
  DownloadOutlined,
  FileImageOutlined,
  LinkOutlined,
  LoadingOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  ShoppingCartOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { computed, ref, watch } from 'vue';
import type { AiGenTaskVO, AiProjectVO, AiStepRunVO } from '@/api/mkt/ai';
import {
  latestTaskOfScript,
  REF_SELECTION,
  stepKeyOf,
  STEP_NAME,
  takesOfScript,
  type RoundView,
  type ScriptView
} from './workbench';

const props = defineProps<{
  project: AiProjectVO | null;
  round: RoundView | null;
  script: ScriptView | null;
  selection: string;
  tasks: AiGenTaskVO[];
  steps: AiStepRunVO[];
  aspect: [number, number];
  videoModel: string;
  videoPoints: number;
  busyRenderId: number | null;
  readyCount: number;
  retryingStepId: number | null;
}>();

const emit = defineEmits<{
  (e: 'render', script: ScriptView): void;
  (e: 'retry', stepRunId: number): void;
  (e: 'publish', script: ScriptView, url: string): void;
  (e: 'share', script: ScriptView, url: string): void;
  (e: 'download', url: string, name: string): void;
  (e: 'compare'): void;
}>();

const takeIndex = ref(0);

const isRef = computed(() => props.selection === REF_SELECTION);
const takes = computed(() => (props.script ? takesOfScript(props.tasks, props.script.id) : []));
const latestTask = computed(() => (props.script ? latestTaskOfScript(props.tasks, props.script.id) : undefined));
const currentTake = computed(() => takes.value[Math.min(takeIndex.value, Math.max(takes.value.length - 1, 0))]);

const currentSrc = computed(() => {
  if (isRef.value) return props.round?.refVideo ?? '';
  return currentTake.value?.outputUrl ?? '';
});

const playable = computed(() => Boolean(currentSrc.value));

const previewText = computed(() => {
  const voice = props.script?.voice ?? '';
  return voice.length > 90 ? `${voice.slice(0, 90)}…` : voice;
});

const downloadName = computed(() => {
  const title = props.project?.title || '成片';
  if (isRef.value) return `${title}-参考原片.mp4`;
  return `${title}-${props.script?.title || '脚本'}-第${takes.value.length - takeIndex.value}条.mp4`;
});

const failedStep = computed(() => props.steps.find((step) => step.status === 'failed'));

const pendingStepName = computed(() => {
  const step = props.steps.find((item) => item.status === 'running' || item.status === 'pending');
  return step ? `${STEP_NAME[stepKeyOf(step.stepKey)] || step.stepKey}进行中` : '';
});

// 切换选中脚本 / 新成片完成时回到最新一条
watch([() => props.selection, () => takes.value.length], () => {
  takeIndex.value = 0;
});
</script>

<style scoped>
.studio-frame {
  height: 100%;
  max-height: 100%;
  max-width: 100%;
  overflow: hidden;
  border-radius: 20px;
  background: #000;
  box-shadow: 0 18px 44px -22px rgba(0, 0, 0, 0.65);
}
</style>
