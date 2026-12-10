<template>
  <div class="flex h-[calc(100vh-88px)] flex-col gap-4 p-4 lg:flex-row">
    <!-- 左栏：选模板 + 配商品与口播（固定 460px，全高吸底提交） -->
    <a-card
      :bordered="false"
      class="flex w-full shrink-0 flex-col lg:w-[460px]"
      :body-style="{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', padding: '16px' }"
    >
      <template #title>
        <div class="flex items-center justify-between">
          <span class="font-semibold">模板成片配置</span>
          <a-tag color="blue">共 {{ templates.length }} 套模板</a-tag>
        </div>
      </template>

      <div class="flex-1 space-y-4 overflow-y-auto pr-1">
        <!-- 紧凑模板卡片列表 -->
        <div class="space-y-2">
          <div class="text-xs font-medium opacity-75">1. 选择成片模板</div>
          <div class="grid grid-cols-1 gap-2">
            <div
              v-for="t in templates"
              :key="t.id"
              class="cursor-pointer rounded-lg border px-3 py-2.5 transition-all"
              :style="
                form.templateId === t.id
                  ? { borderColor: '#1677ff', background: 'rgba(22, 119, 255, 0.08)' }
                  : { borderColor: 'var(--app-surface-border)' }
              "
              @click="form.templateId = t.id"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-semibold">{{ t.name }}</span>
                <a-tag class="!mr-0" :color="form.templateId === t.id ? 'blue' : 'default'">
                  {{ t.aspect }} · {{ t.durationSec }}s
                </a-tag>
              </div>
              <div class="mt-0.5 text-xs opacity-60">适用类目：{{ t.categoryScope || '通用' }}</div>
            </div>
          </div>
        </div>

        <a-form layout="vertical">
          <a-row :gutter="12">
            <a-col :span="13">
              <a-form-item label="关联商品" class="!mb-3">
                <a-select
                  v-model:value="form.productId"
                  allow-clear
                  show-search
                  option-filter-prop="label"
                  placeholder="自动合成主图"
                >
                  <a-select-option v-for="p in products" :key="p.id" :value="p.id" :label="p.title">
                    {{ p.title }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="11">
              <a-form-item label="目标平台" class="!mb-3">
                <a-select v-model:value="form.platform">
                  <a-select-option v-for="p in platforms" :key="p.platformKey" :value="p.platformKey">
                    {{ p.name }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>

          <a-form-item label="口播方式" class="!mb-3">
            <a-radio-group v-model:value="form.voiceMode">
              <a-radio value="tts">预置音色 TTS</a-radio>
              <a-radio value="upload">上传口播音频</a-radio>
            </a-radio-group>
          </a-form-item>

          <a-form-item v-if="form.voiceMode === 'tts'" label="选择音色" class="!mb-3">
            <div class="space-y-2">
              <a-select v-model:value="form.voiceKey" class="w-full">
                <a-select-option v-for="v in voices" :key="v.voiceId" :value="v.voiceId">
                  {{ v.name }} ({{ v.tags }})
                </a-select-option>
              </a-select>
              <audio v-if="selectedVoiceSample" :src="selectedVoiceSample" controls class="h-8 w-full" />
            </div>
          </a-form-item>

          <a-form-item v-else label="上传音频" class="!mb-3">
            <div class="flex gap-2">
              <a-input v-model:value="form.audioUrl" placeholder="音频 URL 或右侧上传" />
              <a-upload :show-upload-list="false" :custom-request="handleUploadAudio" accept="audio/*">
                <a-button :loading="uploadingAudio">上传</a-button>
              </a-upload>
            </div>
          </a-form-item>

          <a-form-item label="片尾二维码" class="!mb-1">
            <div class="flex items-center gap-3">
              <a-switch v-model:checked="form.includeEndQr" />
              <span v-if="form.includeEndQr && selectedPlatformQrRisk" class="text-xs text-orange-500">
                当前平台开启站外导流风控，建议优先挂小黄车
              </span>
            </div>
          </a-form-item>
        </a-form>
      </div>

      <div class="mt-4 border-t pt-3" style="border-color: var(--app-surface-border)">
        <a-button type="primary" size="large" block :loading="submitting" @click="handleSubmit">
          提交 ffmpeg 渲染（冻结 {{ templatePoints }} 点）
        </a-button>
      </div>
    </a-card>

    <!-- 右栏：全高渲染任务与成片视频列表 -->
    <a-card
      :bordered="false"
      title="渲染任务时间线与成片预览"
      class="flex min-w-0 flex-1 flex-col"
      :body-style="{ flex: 1, overflowY: 'auto', padding: '16px' }"
    >
      <template #extra>
        <a-space>
          <a-tag>共 {{ jobs.length }} 条</a-tag>
          <a-button size="small" @click="loadJobs">刷新</a-button>
        </a-space>
      </template>

      <a-table :columns="jobColumns" :data-source="jobs" row-key="id" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'template'">{{ templateName(record.templateId) }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="jobColor[record.status] ?? 'default'">{{ jobStatusLabel[record.status] ?? record.status }}</a-tag>
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-space v-if="record.resultUrl">
              <a-button type="link" size="small" @click="openPreview(record)">预览视频</a-button>
              <a-button v-if="publishEnabled" type="link" size="small" @click="openPublish(record)">直发挂车</a-button>
            </a-space>
            <span v-else class="text-xs opacity-45">待完成</span>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-modal v-model:open="previewVisible" title="模板成片预览" :width="660" :footer="null" destroy-on-close>
      <video
        v-if="previewJob?.resultUrl"
        :src="resolveUrl(previewJob.resultUrl)"
        controls
        autoplay
        class="max-h-[440px] w-full rounded bg-black"
      />
    </a-modal>

    <QuickPublishDrawer
      v-model:visible="publishVisible"
      :default-title="publishJob ? templateName(publishJob.templateId) : ''"
      :default-video-url="publishJob?.resultUrl"
    />
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { computed, onMounted, reactive, ref } from 'vue';
import {
  listTemplates,
  listVoices,
  pageRenderJobs,
  submitTemplateRender,
  type RenderJobVO,
  type TemplateVO,
  type VoiceVO
} from '@/api/mkt/m3';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import { listProducts } from '@/api/mkt/product';
import { getQuotaPricing } from '@/api/mkt/quota';
import type { PlatformTypeVO, ProductVO } from '@/api/mkt/types';
import { uploadOss } from '@/api/system/oss';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const jobColumns = [
  { title: '任务 ID', dataIndex: 'id', width: 100 },
  { title: '模板', key: 'template' },
  { title: '口播', dataIndex: 'voiceMode', width: 85 },
  { title: '状态', key: 'status', width: 105 },
  { title: '异常说明', dataIndex: 'error', ellipsis: true },
  { title: '创建时间', dataIndex: 'createTime', width: 165 },
  { title: '操作', key: 'actions', width: 170, fixed: 'right' as const }
];

const jobColor: Record<string, string> = {
  pending: 'default',
  rendering: 'processing',
  succeeded: 'success',
  failed: 'error'
};

const jobStatusLabel: Record<string, string> = {
  pending: '排队中',
  rendering: '渲染中',
  succeeded: '已完成',
  failed: '渲染失败'
};
const templatePoints = ref(10);

let renderPollTimer: ReturnType<typeof setInterval> | null = null;
const stopRenderPolling = () => {
  if (renderPollTimer) {
    clearInterval(renderPollTimer);
    renderPollTimer = null;
  }
};
const syncRenderPolling = () => {
  const active = jobs.value.some((j) => j.status === 'pending' || j.status === 'rendering');
  if (active && !renderPollTimer) {
    renderPollTimer = setInterval(() => {
      void loadJobs();
    }, 4000);
  } else if (!active) {
    stopRenderPolling();
  }
};

const templates = ref<TemplateVO[]>([]);
const voices = ref<VoiceVO[]>([]);
const platforms = ref<PlatformTypeVO[]>([]);
const products = ref<ProductVO[]>([]);
const jobs = ref<RenderJobVO[]>([]);
const submitting = ref(false);
const uploadingAudio = ref(false);
const previewVisible = ref(false);
const previewJob = ref<RenderJobVO | null>(null);
const publishVisible = ref(false);
const publishJob = ref<RenderJobVO | null>(null);
// P0 只做 AI 生成与下载，发布入口统一隐藏（接口与组件保留）
const publishEnabled = false;

const form = reactive({
  templateId: undefined as number | undefined,
  productId: undefined as number | undefined,
  platform: 'douyin',
  voiceMode: 'tts',
  voiceKey: '',
  audioUrl: '',
  includeEndQr: false
});

const resolveUrl = (url: string) => (url.startsWith('/mkt/') ? `${import.meta.env.VITE_APP_BASE_API || ''}${url}` : url);
const selectedPlatformQrRisk = computed(() => Boolean(platforms.value.find((i) => i.platformKey === form.platform)?.qrRisk));
const selectedVoiceSample = computed(() => voices.value.find((v) => v.voiceId === form.voiceKey)?.sampleUrl || '');
const templateName = (id: number) => templates.value.find((t) => t.id === id)?.name || `模板 #${id}`;

const loadJobs = async () => {
  const res = await pageRenderJobs({ pageNum: 1, pageSize: 20 });
  jobs.value = res.data?.rows ?? [];
  syncRenderPolling();
};

const handleUploadAudio = async (opt: { file: Blob | string }) => {
  if (!(opt.file instanceof Blob)) return;
  uploadingAudio.value = true;
  try {
    const fd = new FormData();
    fd.append('file', opt.file);
    const res = await uploadOss(fd);
    form.audioUrl = res.data?.url ?? '';
    message.success('音频上传成功');
  } finally {
    uploadingAudio.value = false;
  }
};

const handleSubmit = async () => {
  if (!form.templateId) {
    message.warning('请先选择模板');
    return;
  }
  submitting.value = true;
  try {
    const res = await submitTemplateRender({ ...form });
    if (res.data?.qrRiskWarning) message.warning(res.data.qrRiskWarning);
    else message.success('已提交模板渲染任务');
    await loadJobs();
  } finally {
    submitting.value = false;
  }
};

const openPreview = (row: RenderJobVO) => {
  previewJob.value = row;
  previewVisible.value = true;
};

const openPublish = (row: RenderJobVO) => {
  publishJob.value = row;
  publishVisible.value = true;
};

onMounted(async () => {
  const [tRes, vRes, pRes, prodRes, priceRes] = await Promise.all([
    listTemplates(),
    listVoices(),
    listEnabledPlatformTypes(),
    listProducts({ pageNum: 1, pageSize: 50 }),
    getQuotaPricing().catch(() => null),
    loadJobs()
  ]);
  templates.value = tRes.data ?? [];
  voices.value = vRes.data ?? [];
  platforms.value = pRes.data ?? [];
  if (priceRes?.data?.templateRender) templatePoints.value = priceRes.data.templateRender;
  products.value = prodRes.data?.rows ?? [];
  if (templates.value.length > 0) form.templateId = templates.value[0].id;
  if (voices.value.length > 0) form.voiceKey = voices.value[0].voiceId;
  if (platforms.value.length > 0) form.platform = platforms.value[0].platformKey;
});
</script>
