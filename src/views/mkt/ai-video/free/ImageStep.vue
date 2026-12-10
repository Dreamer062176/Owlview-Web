<template>
  <div class="space-y-4">
    <a-segmented v-model:value="mode" block :options="modeOptions" />

    <div v-if="mode === 'img2img'">
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">底图（商品图 / 模特图）</div>
      <div class="flex gap-2">
        <a-input v-model:value="refImageUrl" placeholder="图片 URL 或点击上传" />
        <a-upload :show-upload-list="false" :custom-request="handleUpload" accept="image/*">
          <button type="button" class="rounded-lg border px-3 py-1.5 text-xs" style="border-color: var(--app-surface-border)" :disabled="uploading">
            {{ uploading ? '上传中' : '上传' }}
          </button>
        </a-upload>
      </div>
      <div v-if="refImageUrl" class="mt-2 overflow-hidden rounded-lg border" style="border-color: var(--app-surface-border)">
        <img :src="refImageUrl" alt="" class="max-h-40 w-full object-cover" />
      </div>
      <div class="mt-2 flex flex-wrap gap-1.5">
        <button
          v-for="preset in beautifyPresets"
          :key="preset"
          type="button"
          class="rounded-full border px-2.5 py-1 text-[11px] transition-colors"
          style="border-color: var(--app-surface-border)"
          @click="appendPreset(preset)"
        >
          + {{ preset }}
        </button>
      </div>
    </div>

    <div>
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">画面描述</div>
      <a-textarea
        v-model:value="prompt"
        :rows="6"
        :maxlength="500"
        show-count
        placeholder="描述主体、场景、光线与构图，例如：冰丝防晒衣穿在模特身上，夏日街头自然光，半身构图，清爽通透"
      />
    </div>

    <div class="grid grid-cols-2 gap-2">
      <div>
        <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">画幅</div>
        <a-segmented v-model:value="aspectRatio" block :options="aspectOptions" />
      </div>
      <div>
        <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">生成张数</div>
        <a-input-number v-model:value="count" class="w-full" :min="1" :max="4" />
      </div>
    </div>

    <div>
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">负向词（可选）</div>
      <a-input v-model:value="negativePrompt" placeholder="例如：文字、水印、畸形手指、低清" />
    </div>

    <button
      type="button"
      class="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium disabled:opacity-40"
      :style="submitStyle"
      :disabled="submitting || !canSubmit"
      @click="handleSubmit"
    >
      <LoadingOutlined v-if="submitting" />
      {{ submitting ? '提交中…' : `生成图片（每条冻结 ${points} 点）` }}
    </button>

    <p class="text-[11px] leading-relaxed text-[var(--app-text-muted)]">
      海报排版需要文字与价格精确落位，P0 用底图 + 文案在后续合成完成，不让模型直接生成文字。
    </p>
  </div>
</template>

<script setup lang="ts">
import { LoadingOutlined } from '@ant-design/icons-vue';
import { computed, ref, watch } from 'vue';
import type { CreationGenerateBO } from '@/api/mkt/creation';
import { useOssUpload } from './useOssUpload';

const props = defineProps<{
  points: number;
  defaultPrompt?: string;
  submitting?: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: CreationGenerateBO): void;
}>();

const mode = ref<'txt2img' | 'img2img'>('txt2img');
const prompt = ref('');
const refImageUrl = ref('');
const aspectRatio = ref('1:1');
const count = ref(1);
const negativePrompt = ref('');

const modeOptions = [
  { label: '文生图', value: 'txt2img' },
  { label: '图生图美化', value: 'img2img' }
];
const aspectOptions = [
  { label: '1:1', value: '1:1' },
  { label: '3:4', value: '3:4' },
  { label: '9:16', value: '9:16' },
  { label: '16:9', value: '16:9' }
];
const beautifyPresets = ['去背景换纯色底', '换生活场景背景', '补光调色', '质感风格化', '扩图补全'];

const { uploading, upload } = useOssUpload();

const canSubmit = computed(() => {
  if (!prompt.value.trim()) return false;
  if (mode.value === 'img2img' && !refImageUrl.value.trim()) return false;
  return true;
});

const submitStyle = {
  background: 'var(--app-text-title)',
  color: 'var(--app-surface-bg)'
};

watch(
  () => props.defaultPrompt,
  (text) => {
    if (text && !prompt.value) {
      prompt.value = text;
    }
  },
  { immediate: true }
);

const appendPreset = (preset: string) => {
  prompt.value = prompt.value ? `${prompt.value}，${preset}` : preset;
};

const handleUpload = async (opt: { file: Blob | string }) => {
  if (!(opt.file instanceof Blob)) return;
  const url = await upload(opt.file);
  if (url) {
    refImageUrl.value = url;
    mode.value = 'img2img';
  }
};

const handleSubmit = () => {
  if (!canSubmit.value) return;
  emit('submit', {
    toolKey: mode.value,
    mode: mode.value === 'txt2img' ? 'image.txt2img' : 'image.img2img',
    prompt: prompt.value.trim(),
    refImageUrl: mode.value === 'img2img' ? refImageUrl.value.trim() : undefined,
    aspectRatio: aspectRatio.value,
    count: count.value,
    negativePrompt: negativePrompt.value.trim() || undefined
  });
};
</script>
