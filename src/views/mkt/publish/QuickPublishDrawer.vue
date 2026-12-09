<template>
  <el-drawer
    :model-value="visible"
    title="直发并挂小黄车"
    size="520px"
    destroy-on-close
    @update:model-value="emit('update:visible', $event)"
  >
    <el-form :model="form" label-width="105px">
      <el-form-item label="投放平台">
        <el-select v-model="form.platform" class="w-full" placeholder="选择已启用平台">
          <el-option
            v-for="plt in platforms"
            :key="plt.platformKey"
            :label="`${plt.name}${plt.attachCart ? ` (${plt.cartLabel || '支持挂车'})` : ''}`"
            :value="plt.platformKey"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="发布标题">
        <el-input v-model="form.title" placeholder="视频标题或带货文案" />
      </el-form-item>
      <el-form-item label="成片素材 ID">
        <el-input-number v-model="form.assetId" :min="1" class="w-full" />
      </el-form-item>
      <el-form-item label="视频 URL">
        <el-input v-model="form.videoUrl" placeholder="mp4 访问链接" />
      </el-form-item>
      <el-form-item label="待挂 item_id">
        <el-input v-model="cartItemIdInput" placeholder="平台商品 item_id（多个用逗号分隔）" />
      </el-form-item>
    </el-form>

    <el-alert
      v-if="fallbackInfo"
      :title="fallbackInfo"
      type="warning"
      show-icon
      :closable="false"
      class="mt-4"
    >
      <template #default>
        <div class="mt-2 flex gap-2">
          <el-button size="small" type="primary" :loading="exporting" @click="handleExport">
            导出素材包与待挂 ID 清单
          </el-button>
          <el-button size="small" @click="handleMarkDone">我已手动发布</el-button>
        </div>
      </template>
    </el-alert>

    <template #footer>
      <el-button @click="emit('update:visible', false)">关闭</el-button>
      <el-button type="primary" :loading="submitting" @click="handleDirectSubmit">
        直发并挂小黄车
      </el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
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
    cartItemIdInput.value = props.defaultItemId ?? '';
  }
);

const handleDirectSubmit = async () => {
  if (!form.platform) {
    ElMessage.warning('请选择投放平台');
    return;
  }
  submitting.value = true;
  try {
    const cartItemIds = cartItemIdInput.value
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const createRes = await createPublishJob({
      platform: form.platform,
      assetId: form.assetId,
      productId: form.productId,
      cartItemIds,
      title: form.title,
      videoUrl: form.videoUrl
    });
    const jobId = createRes.data;
    if (!jobId) return;
    createdJobId.value = jobId;

    const submitRes = await submitPublishJob(jobId);
    const data = submitRes.data;
    if (data && !data.accepted) {
      fallbackInfo.value = `${data.reason || '官方接口申请中'}：已自动降级为导出通道（任务 #${jobId}）`;
      ElMessage.warning(data.reason || '官方接口申请中');
      emit('submitted');
      return;
    }
    ElMessage.success('已提交官方直发并挂小黄车');
    emit('update:visible', false);
    emit('submitted');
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
    const link = document.createElement('a');
    link.href = url;
    link.download = `publish-manifest-${createdJobId.value}.json`;
    link.click();
    URL.revokeObjectURL(url);
    ElMessage.success('素材包与待挂 ID 清单已导出');
    emit('submitted');
  } finally {
    exporting.value = false;
  }
};

const handleMarkDone = async () => {
  if (!createdJobId.value) return;
  await markPublishJobDone(createdJobId.value, '商家手工发布确认');
  ElMessage.success('已标记为已发布');
  emit('update:visible', false);
  emit('submitted');
};

onMounted(() => {
  void loadPlatforms();
});
</script>
