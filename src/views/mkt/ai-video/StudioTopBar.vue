<template>
  <header class="studio-panel flex min-h-[52px] flex-wrap items-center gap-2 px-2.5 py-2">
    <a-tooltip title="返回 AI 成片">
      <a-button type="text" size="small" @click="emit('back')">
        <template #icon><ArrowLeftOutlined /></template>
      </a-button>
    </a-tooltip>

    <button
      type="button"
      class="max-w-[220px] truncate rounded-lg px-2 py-1 text-[15px] font-semibold transition-colors hover:bg-[var(--app-accent-soft)]"
      title="编辑商品事实卡"
      @click="emit('facts')"
    >
      {{ project?.title || '成片工作台' }}
    </button>

    <div
      v-if="rounds.length > 0"
      class="flex items-center gap-0.5 rounded-full border px-1 py-0.5"
      style="border-color: var(--app-surface-border)"
    >
      <button
        v-for="item in rounds"
        :key="item.id"
        type="button"
        class="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs transition-colors"
        :class="item.id === round?.id ? 'bg-[var(--app-accent-soft)] font-medium text-[var(--app-accent-strong)]' : 'opacity-65 hover:opacity-100'"
        @click="emit('round', item.id)"
      >
        <LoadingOutlined v-if="item.status === 'running' || item.status === 'pending'" spin />
        <CloseCircleOutlined v-else-if="item.status === 'failed'" class="text-red-500" />
        第 {{ item.roundNo }} 轮
      </button>
    </div>

    <template v-if="round">
      <span class="studio-chip">
        <GlobalOutlined />
        {{ platformName || '平台' }}
      </span>

      <a-select
        :value="videoModel"
        size="small"
        class="w-[200px]"
        placeholder="出片视频模型"
        :options="modelOptions"
        :dropdown-match-select-width="false"
        @change="(value: string) => emit('update:videoModel', String(value))"
      />

      <span class="studio-chip">{{ language === 'en' ? 'English 旁白' : '中文旁白' }}</span>
      <span v-if="round.refVideo" class="studio-chip">
        <VideoCameraOutlined />
        参考 {{ formatSeconds(refDuration) }}
      </span>

      <span class="mx-0.5 h-5 w-px" style="background: var(--app-surface-border)" />

      <div class="flex items-center gap-1 text-xs">
        <template v-for="(group, index) in stepGroups" :key="index">
          <span v-if="index > 0" class="opacity-40">›</span>
          <span
            v-for="step in group"
            :key="step.id"
            class="inline-flex items-center gap-1 px-0.5"
            :title="`${STEP_NAME[stepKeyOf(step.stepKey)] || step.stepKey}：${STEP_STATUS_LABEL[step.status] || step.status}`"
          >
            <LoadingOutlined v-if="step.status === 'running'" spin class="text-[var(--app-accent-strong)]" />
            <CheckCircleOutlined v-else-if="step.status === 'succeeded'" class="text-emerald-500" />
            <CloseCircleOutlined v-else-if="step.status === 'failed'" class="text-red-500" />
            <MinusCircleOutlined v-else class="opacity-40" />
            {{ STEP_SHORT[stepKeyOf(step.stepKey)] || step.stepKey }}
          </span>
        </template>
        <span v-if="round.status === 'running' || round.status === 'pending'" class="ml-1 opacity-60">生成中…</span>
        <span v-else-if="round.status === 'failed'" class="ml-1 text-red-500">本轮失败</span>
      </div>
    </template>

    <span class="flex-1" />

    <a-tooltip title="刷新状态">
      <a-button size="small" :loading="refreshing" @click="emit('refresh')">
        <template #icon><ReloadOutlined /></template>
      </a-button>
    </a-tooltip>

    <a-button v-if="readyCount >= 2" size="small" @click="emit('compare')">
      <template #icon><AppstoreOutlined /></template>
      成片对比 {{ readyCount }}
    </a-button>

    <a-button
      v-if="pendingCount > 0"
      size="small"
      type="primary"
      :loading="renderingAll"
      :disabled="!videoModel"
      :title="videoModel ? `一次出 ${pendingCount} 条，预计 ${pendingCount * videoPoints} 点` : '请先选择出片视频模型'"
      @click="emit('render-all')"
    >
      <template #icon><PlayCircleOutlined /></template>
      全部出片 <span class="tabular-nums opacity-80">✦{{ pendingCount * videoPoints }}</span>
    </a-button>

    <a-button size="small" @click="emit('publish')">
      <template #icon><ShoppingCartOutlined /></template>
      直发挂车
    </a-button>
  </header>
</template>

<script setup lang="ts">
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  GlobalOutlined,
  LoadingOutlined,
  MinusCircleOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  ShoppingCartOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { computed } from 'vue';
import type { AiModelVO, AiProjectVO, AiStepRunVO } from '@/api/mkt/ai';
import {
  formatSeconds,
  stepKeyOf,
  STEP_NAME,
  STEP_SHORT,
  STEP_STATUS_LABEL,
  type RoundView
} from './workbench';

const props = defineProps<{
  project: AiProjectVO | null;
  rounds: RoundView[];
  round: RoundView | null;
  steps: AiStepRunVO[];
  platformName: string;
  refDuration?: number;
  language?: string;
  videoModels: AiModelVO[];
  videoModel: string;
  pendingCount: number;
  videoPoints: number;
  readyCount: number;
  refreshing: boolean;
  renderingAll: boolean;
}>();

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'facts'): void;
  (e: 'round', id: number): void;
  (e: 'update:videoModel', value: string): void;
  (e: 'refresh'): void;
  (e: 'compare'): void;
  (e: 'render-all'): void;
  (e: 'publish'): void;
}>();

const modelOptions = computed(() =>
  props.videoModels.map((model) => ({
    value: model.modelKey,
    label: `${model.name}（${model.quotaWeight} 点/条）`
  }))
);

/** 环节进度分两层：事实卡 ∥ 拆解，跟拍 ∥ 创意（对照 owlviewpro StepsBar） */
const stepGroups = computed(() => {
  const first = props.steps.filter((step) => ['facts', 'reverse'].includes(stepKeyOf(step.stepKey)));
  const second = props.steps.filter((step) => ['follow', 'create'].includes(stepKeyOf(step.stepKey)));
  return [first, second].filter((group) => group.length > 0);
});
</script>
