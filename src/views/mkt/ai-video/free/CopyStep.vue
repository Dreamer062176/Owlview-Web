<template>
  <div class="space-y-4">
    <div>
      <div class="mb-1.5 flex items-center justify-between">
        <span class="text-xs text-[var(--app-text-muted)]">原始文案</span>
        <span class="text-[11px] text-[var(--app-text-muted)]">可以是一句话、卖点或初稿</span>
      </div>
      <a-textarea
        v-model:value="sourceText"
        :rows="7"
        :maxlength="600"
        show-count
        placeholder="例如：夏天穿防晒衣太闷，这件冰丝防晒衣上身凉感，UPF50+，通勤骑车都不晒黑"
      />
    </div>

    <div class="grid grid-cols-2 gap-2">
      <div>
        <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">投放平台</div>
        <a-select v-model:value="platform" class="w-full" :options="platformOptions" placeholder="选择平台" />
      </div>
      <div>
        <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">文案长度</div>
        <a-segmented v-model:value="length" block :options="lengthOptions" />
      </div>
    </div>

    <div>
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">优化方式</div>
      <a-segmented v-model:value="action" block :options="actionOptions" />
    </div>

    <div>
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">口吻语气</div>
      <a-segmented v-model:value="tone" block :options="toneOptions" />
    </div>

    <button type="button" class="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition-opacity disabled:opacity-40" :style="submitStyle" :disabled="loading || !sourceText.trim()" @click="handleSubmit">
      <LoadingOutlined v-if="loading" />
      {{ loading ? 'AI 优化中…' : `AI 优化出 3 版（冻结 ${points} 点）` }}
    </button>

    <p class="text-[11px] leading-relaxed text-[var(--app-text-muted)]">
      优化后会生成 3 个不同角度的版本，可直接用于后续图片与视频。
    </p>
  </div>
</template>

<script setup lang="ts">
import { LoadingOutlined } from '@ant-design/icons-vue';
import { computed, ref, watch } from 'vue';
import type { PlatformTypeVO } from '@/api/mkt/types';
import type { CopyAction, CopyLength } from '@/api/mkt/creation';

const props = defineProps<{
  platforms: PlatformTypeVO[];
  productId?: number;
  loading: boolean;
  points: number;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: { sourceText: string; platform: string; action: CopyAction; tone: string; length: CopyLength }): void;
}>();

const sourceText = ref('');
const platform = ref('douyin');
const action = ref<CopyAction>('polish');
const tone = ref('种草');
const length = ref<CopyLength>('medium');

const actionOptions = [
  { label: '润色', value: 'polish' },
  { label: '改写', value: 'rewrite' },
  { label: '扩写', value: 'expand' },
  { label: '压缩', value: 'shorten' },
  { label: '多平台', value: 'multi_platform' }
];
const toneOptions = [
  { label: '专业', value: '专业' },
  { label: '口语', value: '口语' },
  { label: '种草', value: '种草' }
];
const lengthOptions = [
  { label: '短', value: 'short' },
  { label: '中', value: 'medium' },
  { label: '长', value: 'long' }
];

const platformOptions = computed(() =>
  props.platforms.map((item) => ({ label: item.name, value: item.platformKey }))
);

watch(
  () => props.platforms,
  (list) => {
    if (list.length > 0 && !list.some((item) => item.platformKey === platform.value)) {
      platform.value = list[0].platformKey;
    }
  },
  { immediate: true }
);

const submitStyle = {
  background: 'var(--app-text-title)',
  color: 'var(--app-surface-bg)'
};

const handleSubmit = () => {
  if (!sourceText.value.trim()) return;
  emit('submit', {
    sourceText: sourceText.value.trim(),
    platform: platform.value,
    action: action.value,
    tone: tone.value,
    length: length.value
  });
};

/** 允许父级把选中的文案回填到输入框（便于二次改写） */
const fill = (text: string) => {
  sourceText.value = text;
};
defineExpose({ fill });
</script>
