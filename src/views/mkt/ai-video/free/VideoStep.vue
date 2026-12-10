<template>
  <div class="space-y-4">
    <a-segmented v-model:value="mode" block :options="modeOptions" />

    <div v-if="mode === 'img2video'">
      <div class="mb-1.5 flex items-center justify-between">
        <span class="text-xs text-[var(--app-text-muted)]">首帧图</span>
        <button v-if="firstFrameUrl && refImageUrl !== firstFrameUrl" type="button" class="text-[11px]" style="color: var(--app-accent-strong)" @click="refImageUrl = firstFrameUrl">
          用选中的图片
        </button>
      </div>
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
    </div>

    <div>
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">镜头与动作</div>
      <a-textarea
        v-model:value="prompt"
        :rows="6"
        :maxlength="500"
        show-count
        placeholder="描述运镜与动作，例如：镜头缓慢推进，模特转身展示背面，衣料随风轻摆，光线通透"
      />
    </div>

    <div>
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">视频模型</div>
      <a-select v-model:value="modelKey" class="w-full" allow-clear placeholder="使用后台默认视频模型" :options="modelOptions" />
    </div>

    <div class="grid grid-cols-2 gap-2">
      <div>
        <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">时长</div>
        <a-segmented v-model:value="duration" block :options="durationOptions" />
      </div>
      <div>
        <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">生成条数</div>
        <a-input-number v-model:value="count" class="w-full" :min="1" :max="3" />
      </div>
    </div>

    <div>
      <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">画幅</div>
      <a-segmented v-model:value="aspectRatio" block :options="aspectOptions" />
    </div>

    <button
      type="button"
      class="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium disabled:opacity-40"
      :style="submitStyle"
      :disabled="submitting || !canSubmit"
      @click="handleSubmit"
    >
      <LoadingOutlined v-if="submitting" />
      {{ submitting ? '提交中…' : `生成视频（每条冻结 ${points} 点）` }}
    </button>

    <p class="text-[11px] leading-relaxed text-[var(--app-text-muted)]">
      P0 出片为无声视频；口播与字幕在下一期合成阶段接入。
    </p>
  </div>
</template>

<script setup lang="ts">
import { LoadingOutlined } from '@ant-design/icons-vue';
import { computed, ref, watch } from 'vue';
import type { AiModelVO } from '@/api/mkt/ai';
import type { CreationGenerateBO } from '@/api/mkt/creation';
import { useOssUpload } from './useOssUpload';

const props = defineProps<{
  points: number;
  firstFrameUrl?: string;
  firstFrameAssetId?: number;
  defaultPrompt?: string;
  videoModels: AiModelVO[];
  submitting?: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: CreationGenerateBO): void;
}>();

const mode = ref<'img2video' | 'txt2video'>('txt2video');
const refImageUrl = ref('');
const prompt = ref('');
const modelKey = ref<string | undefined>(undefined);
const duration = ref(5);
const aspectRatio = ref('9:16');
const count = ref(1);

const modeOptions = [
  { label: '图生视频', value: 'img2video' },
  { label: '文生视频', value: 'txt2video' }
];
const durationOptions = [
  { label: '5 秒', value: 5 },
  { label: '10 秒', value: 10 }
];
const aspectOptions = [
  { label: '9:16', value: '9:16' },
  { label: '16:9', value: '16:9' },
  { label: '1:1', value: '1:1' }
];

const { uploading, upload } = useOssUpload();

const modelOptions = computed(() =>
  props.videoModels.map((item) => ({
    label: `${item.name || item.modelKey} · ${item.quotaWeight} 点`,
    value: item.modelKey
  }))
);

const canSubmit = computed(() => {
  if (!prompt.value.trim()) return false;
  if (mode.value === 'img2video' && !refImageUrl.value.trim()) return false;
  return true;
});

const submitStyle = {
  background: 'var(--app-text-title)',
  color: 'var(--app-surface-bg)'
};

watch(
  () => props.firstFrameUrl,
  (url) => {
    if (url) {
      refImageUrl.value = url;
      if (mode.value === 'txt2video') {
        mode.value = 'img2video';
      }
    }
  },
  { immediate: true }
);

watch(
  () => props.defaultPrompt,
  (text) => {
    if (text && !prompt.value) {
      prompt.value = text;
    }
  },
  { immediate: true }
);

const handleUpload = async (opt: { file: Blob | string }) => {
  if (!(opt.file instanceof Blob)) return;
  const url = await upload(opt.file);
  if (url) {
    refImageUrl.value = url;
    mode.value = 'img2video';
  }
};

const handleSubmit = () => {
  if (!canSubmit.value) return;
  const imgMode = mode.value === 'img2video';
  emit('submit', {
    toolKey: imgMode ? 'img2video' : 'txt2video',
    mode: imgMode ? 'video.img2video' : 'video.txt2video',
    prompt: prompt.value.trim(),
    refImageUrl: imgMode ? refImageUrl.value.trim() : undefined,
    parentAssetId: imgMode && refImageUrl.value === props.firstFrameUrl ? props.firstFrameAssetId : undefined,
    modelKey: modelKey.value,
    duration: duration.value,
    aspectRatio: aspectRatio.value,
    count: count.value
  });
};
</script>
