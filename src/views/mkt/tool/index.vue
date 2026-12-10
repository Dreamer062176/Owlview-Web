<template>
  <div class="flex h-[calc(100vh-88px)] flex-col gap-4 p-4 lg:flex-row">
    <!-- 左栏：紧凑工具切换 + 生成参数（固定宽、全高吸底提交） -->
    <a-card
      :bordered="false"
      class="flex w-full shrink-0 flex-col lg:w-[400px]"
      :body-style="{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', padding: '16px' }"
    >
      <template #title>
        <div class="flex items-center justify-between">
          <span class="font-semibold">创作工具箱</span>
          <a-tag color="orange">冻结 {{ toolPoints }} 点</a-tag>
        </div>
      </template>

      <div class="flex-1 space-y-4 overflow-y-auto pr-1">
        <!-- 2x2 紧凑工具选择网格 -->
        <div class="grid grid-cols-2 gap-2">
          <div
            v-for="t in tools"
            :key="t.toolKey"
            class="cursor-pointer rounded-lg border px-3 py-2 transition-all"
            :style="
              activeTool === t.toolKey
                ? { borderColor: '#1677ff', background: 'rgba(22, 119, 255, 0.08)' }
                : { borderColor: 'var(--app-surface-border)' }
            "
            @click="activeTool = t.toolKey"
          >
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-semibold">{{ t.name }}</span>
              <a-tag class="!mr-0 !text-[10px]" :color="t.capability === 'video' ? 'purple' : 'blue'">
                {{ t.capability }}
              </a-tag>
            </div>
            <div class="mt-0.5 truncate text-[11px] opacity-60">{{ t.description }}</div>
          </div>
        </div>

        <a-form layout="vertical" class="space-y-1">
          <a-form-item v-if="needsReferenceImage" label="参考底图（图生图 / 图生视频）" class="!mb-3">
            <div class="space-y-2">
              <div class="flex gap-2">
                <a-input v-model:value="refImageUrl" placeholder="图片 URL 或点击上传" />
                <a-upload :show-upload-list="false" :custom-request="handleUploadImage" accept="image/*">
                  <a-button :loading="uploading">上传</a-button>
                </a-upload>
              </div>
              <a-image v-if="refImageUrl" :src="refImageUrl" class="max-h-36 w-full rounded object-cover" />
            </div>
          </a-form-item>

          <a-form-item label="画面 / 镜头提示词" class="!mb-2">
            <a-textarea
              v-model:value="prompt"
              :rows="7"
              placeholder="描述商品主体、场景光线、构图与动作节奏，例如：高质感商业棚拍，柔和自然光..."
            />
          </a-form-item>
        </a-form>

        <!-- 快捷提示词胶囊 -->
        <div class="space-y-1.5">
          <div class="text-xs opacity-55">快捷场景预设：</div>
          <div class="flex flex-wrap gap-1.5">
            <a-tag
              v-for="preset in promptPresets"
              :key="preset"
              class="cursor-pointer"
              @click="prompt = prompt ? `${prompt}，${preset}` : preset"
            >
              + {{ preset }}
            </a-tag>
          </div>
        </div>
      </div>

      <div class="mt-4 border-t pt-3" style="border-color: var(--app-surface-border)">
        <a-button type="primary" size="large" block :loading="submitting" @click="handleGenerate">
          提交生成（冻结 {{ toolPoints }} 点）
        </a-button>
      </div>
    </a-card>

    <!-- 右栏：全高沉浸结果画廊 -->
    <a-card
      :bordered="false"
      title="生成记录与结果预览"
      class="flex min-w-0 flex-1 flex-col"
      :body-style="{ flex: 1, overflowY: 'auto', padding: '16px' }"
    >
      <template #extra>
        <a-space>
          <a-tag>共 {{ records.length }} 条</a-tag>
          <a-button size="small" @click="loadRecords">刷新</a-button>
        </a-space>
      </template>

      <a-row v-if="records.length > 0" :gutter="[16, 16]">
        <a-col v-for="rec in records" :key="rec.id" :xs="24" :sm="12" :xl="8">
          <a-card hoverable size="small">
            <template #cover>
              <div class="relative flex h-44 items-center justify-center bg-slate-900/10">
                <video
                  v-if="rec.resultUrl && isVideoTool(rec.toolKey)"
                  :src="rec.resultUrl"
                  controls
                  class="h-full w-full bg-black object-cover"
                />
                <a-image v-else-if="rec.resultUrl" :src="rec.resultUrl" class="h-44 w-full object-cover" />
                <span v-else class="px-4 text-center text-xs opacity-60">
                  {{ rec.status === 'failed' ? '生成失败，额度已退回' : 'AI 渲染生成中，自动轮询...' }}
                </span>
                <a-tag :color="statusColor[rec.status] ?? 'processing'" class="!absolute right-2 top-2">
                  {{ statusLabel[rec.status] ?? rec.status }}
                </a-tag>
              </div>
            </template>
            <div class="space-y-1.5 text-xs">
              <div class="flex justify-between opacity-55">
                <span>{{ rec.toolKey }}</span>
                <span>{{ rec.createTime?.slice(5, 16) }}</span>
              </div>
              <div class="line-clamp-2">{{ rec.prompt }}</div>
              <a-space v-if="rec.resultUrl" class="pt-1">
                <a-button v-if="publishEnabled && isVideoTool(rec.toolKey)" size="small" type="primary" ghost @click="openPublish(rec)">
                  直发挂车
                </a-button>
                <a-button size="small" type="link" @click="openUrl(rec.resultUrl)">下载</a-button>
              </a-space>
            </div>
          </a-card>
        </a-col>
      </a-row>

      <div v-else class="flex h-full min-h-[320px] items-center justify-center">
        <a-empty description="暂无生成记录，在左侧选择工具并输入提示词即可开始创作" />
      </div>
    </a-card>

    <QuickPublishDrawer
      v-model:visible="publishVisible"
      :default-title="publishRecord?.prompt?.slice(0, 30)"
      :default-video-url="publishRecord?.resultUrl"
    />
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  generateToolAsset,
  listTools,
  pageToolRecords,
  type GenAssetVO,
  type ToolVO
} from '@/api/mkt/m2';
import { getQuotaPricing } from '@/api/mkt/quota';
import { uploadOss } from '@/api/system/oss';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const promptPresets = ['商业棚拍柔光', '极简高级背景', '夏日户外阳光', '镜头缓推展示细节'];

const statusColor: Record<string, string> = {
  pending: 'default',
  running: 'processing',
  submitted: 'processing',
  polling: 'processing',
  succeeded: 'success',
  failed: 'error'
};

const tools = ref<ToolVO[]>([]);
const activeTool = ref('txt2img');
const prompt = ref('');
const refImageUrl = ref('');
const uploading = ref(false);
const submitting = ref(false);
const records = ref<GenAssetVO[]>([]);
const publishVisible = ref(false);
// P0 只做 AI 生成与下载，发布入口统一隐藏（接口与组件保留）
const publishEnabled = false;
const publishRecord = ref<GenAssetVO | null>(null);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const needsReferenceImage = computed(() => activeTool.value.includes('img2'));
const isVideoTool = (key: string) => key.includes('video') || key.includes('vid');

const syncPolling = () => {
  const active = records.value.some((r) => ['pending', 'running', 'submitted', 'polling'].includes(r.status));
  if (active) {
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        void loadRecords();
      }, 4000);
    }
  } else if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const loadRecords = async () => {
  const res = await pageToolRecords({ pageNum: 1, pageSize: 20 });
  records.value = res.data?.rows ?? [];
  syncPolling();
};

const handleUploadImage = async (opt: { file: Blob | string }) => {
  if (!(opt.file instanceof Blob)) return;
  uploading.value = true;
  try {
    const fd = new FormData();
    fd.append('file', opt.file);
    const res = await uploadOss(fd);
    refImageUrl.value = res.data?.url ?? '';
    message.success('参考图上传成功');
  } finally {
    uploading.value = false;
  }
};

const handleGenerate = async () => {
  if (!prompt.value.trim()) {
    message.warning('请输入提示词');
    return;
  }
  const needRefImg = activeTool.value.includes('img2') || activeTool.value.includes('i2i') || activeTool.value.includes('i2v');
  if (needRefImg && !refImageUrl.value.trim()) {
    message.warning('图生图 / 图生视频工具必须先上传参考图');
    return;
  }
  submitting.value = true;
  try {
    await generateToolAsset({
      toolKey: activeTool.value,
      prompt: prompt.value.trim(),
      refImageUrl: refImageUrl.value.trim() || undefined
    });
    message.success('已提交工具箱生成任务');
    prompt.value = '';
    await loadRecords();
  } finally {
    submitting.value = false;
  }
};

const openPublish = (rec: GenAssetVO) => {
  publishRecord.value = rec;
  publishVisible.value = true;
};

const openUrl = (url: string) => {
  window.open(url, '_blank');
};

const statusLabel: Record<string, string> = {
  pending: '排队中',
  queued: '排队中',
  running: '生成中',
  submitted: '已提交',
  polling: '生成中',
  succeeded: '已完成',
  failed: '失败'
};
const toolPoints = ref(15);

onMounted(async () => {
  const [toolRes, priceRes] = await Promise.all([listTools(), getQuotaPricing().catch(() => null), loadRecords()]);
  tools.value = toolRes.data ?? [];
  if (priceRes?.data?.toolGenerate) toolPoints.value = priceRes.data.toolGenerate;
  if (tools.value.length > 0) activeTool.value = tools.value[0].toolKey;
});

onBeforeUnmount(() => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});
</script>
