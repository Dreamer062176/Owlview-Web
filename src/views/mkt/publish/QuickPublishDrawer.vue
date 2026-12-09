<template>
  <a-drawer
    :open="visible"
    title="直发并挂小黄车"
    :width="520"
    destroy-on-close
    @close="emit('update:visible', false)"
  >
    <a-form layout="vertical">
      <a-form-item label="目标投放平台" required>
        <a-select v-model:value="form.platform" placeholder="选择已启用平台" class="w-full">
          <a-select-option v-for="plt in platforms" :key="plt.platformKey" :value="plt.platformKey">
            {{ plt.name }}
          </a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="发布标题">
        <a-input v-model:value="form.title" placeholder="短视频标题与前3秒钩子" />
      </a-form-item>
      <a-form-item label="成片视频 URL">
        <a-input v-model:value="form.videoUrl" placeholder="自动带入成片地址，或手动粘贴" />
      </a-form-item>
      <a-form-item label="待挂商品 item_id（多个用逗号分隔）">
        <a-input v-model:value="cartItemIdInput" placeholder="如：369852147" />
      </a-form-item>
    </a-form>

    <a-alert v-if="fallbackInfo" type="warning" show-icon :message="fallbackInfo" class="mt-3">
      <template #description>
        <a-space class="mt-2">
          <a-button size="small" :loading="exporting" @click="handleExport">导出素材包与待挂 ID</a-button>
          <a-button size="small" type="primary" @click="handleMarkPublished">我已手动发布</a-button>
        </a-space>
      </template>
    </a-alert>

    <template #footer>
      <div class="flex justify-end gap-2">
        <a-button @click="emit('update:visible', false)">关闭</a-button>
        <a-button type="primary" :loading="submitting" @click="handleDirectSubmit">直发并挂小黄车</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, reactive, ref, watch } from 'vue';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import {
  createPublishJob,
  exportPublishJob,
  markPublishJobDone,
  submitPublishJob
} from '@/api/mkt/publish';
import type { PlatformTypeVO } from '@/api/mkt/types';

const props = defineProps<{
  visible: boolean;
  defaultProductId?: number;
  defaultAssetId?: number;
  defaultTitle?: string;
  defaultItemId?: string;
  defaultVideoUrl?: string;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  submitted: [];
}>();

const platforms = ref<PlatformTypeVO[]>([]);
const submitting = ref(false);
const exporting = ref(false);
const fallbackInfo = ref('');
const createdJobId = ref<number | null>(null);
const cartItemIdInput = ref('');

const form = reactive({
  platform: '',
  assetId: 1,
  productId: undefined as number | undefined,
  title: '',
  videoUrl: ''
});

const loadPlatforms = async () => {
  const res = await listEnabledPlatformTypes();
  platforms.value = res.data ?? [];
  if (!form.platform && platforms.value.length > 0) {
    form.platform = platforms.value[0].platformKey;
  }
};

watch(
  () => props.visible,
  (open) => {
    if (!open) return;
    fallbackInfo.value = '';
    createdJobId.value = null;
    form.productId = props.defaultProductId;
    form.assetId = props.defaultAssetId ?? 1;
    form.title = props.defaultTitle ?? '';
    form.videoUrl = props.defaultVideoUrl ?? '';
    cartItemIdInput.value = props.defaultItemId ?? '';
  }
);

const handleDirectSubmit = async () => {
  if (!form.platform) {
    message.warning('请选择投放平台');
    return;
  }
  submitting.value = true;
  try {
    const cartItemIds = cartItemIdInput.value
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const createRes = await createPublishJob({
      platform: form.platform,
      assetId: form.assetId,
      productId: form.productId,
      cartItemIds,
      title: form.title,
      videoUrl: form.videoUrl
    });
    const jobId = createRes.data;
    createdJobId.value = jobId;
    const submitRes = await submitPublishJob(jobId);
    if (!submitRes.data?.accepted) {
      fallbackInfo.value = `${submitRes.data?.reason || '官方接口申请中'}，请导出素材包手动发布后点击「我已手动发布」。`;
      emit('submitted');
      return;
    }
    message.success('已提交官方直发审核');
    emit('submitted');
    emit('update:visible', false);
  } finally {
    submitting.value = false;
  }
};

const handleExport = async () => {
  if (!createdJobId.value) return;
  exporting.value = true;
  try {
    const res = await exportPublishJob(createdJobId.value);
    const blob = new Blob([JSON.stringify(res.data ?? {}, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `publish-manifest-${createdJobId.value}.json`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('已导出素材包清单');
  } finally {
    exporting.value = false;
  }
};

const handleMarkPublished = async () => {
  if (!createdJobId.value) return;
  await markPublishJobDone(createdJobId.value);
  message.success('已标记为已发布');
  emit('submitted');
  emit('update:visible', false);
};

onMounted(() => {
  void loadPlatforms();
});
</script>
