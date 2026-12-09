<template>
  <div class="flex h-[calc(100vh-88px)] flex-col gap-4 p-4 lg:flex-row">
    <!-- 左栏：新建 AI 成片表单（固定 440px，全高吸底提交） -->
    <a-card
      :bordered="false"
      class="flex w-full shrink-0 flex-col lg:w-[440px]"
      :body-style="{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', padding: '16px' }"
    >
      <template #title>
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold">新建 AI 营销成片</span>
          <a-tag v-if="linkedProductTitle" color="success" class="!mr-0 max-w-[180px] truncate">
            已带品：{{ linkedProductTitle }}
          </a-tag>
        </div>
      </template>

      <div class="flex-1 overflow-y-auto pr-1">
        <a-form layout="vertical">
          <a-row :gutter="12">
            <a-col :span="14">
              <a-form-item label="项目标题" required class="!mb-3">
                <a-input v-model:value="form.title" placeholder="如：夏季冰丝防晒衣带货" />
              </a-form-item>
            </a-col>
            <a-col :span="10">
              <a-form-item label="投放平台" required class="!mb-3">
                <a-select v-model:value="form.platform" placeholder="选择平台">
                  <a-select-option v-for="plt in options.platforms" :key="plt.platformKey" :value="plt.platformKey">
                    {{ plt.name }} ({{ plt.aspectRatio }})
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>

          <a-form-item label="商品图（1-4 张）" required class="!mb-3">
            <div class="space-y-2">
              <div v-for="(img, idx) in form.productImages" :key="idx" class="flex items-center gap-2">
                <a-image v-if="img" :src="img" :width="34" :height="34" class="shrink-0 rounded object-cover" />
                <a-input v-model:value="form.productImages[idx]" placeholder="输入图片 URL 或点击上传" />
                <a-upload :show-upload-list="false" :custom-request="(opt) => handleUploadProductImage(idx, opt)" accept="image/*">
                  <a-button size="small" :loading="uploadingIdx === idx">上传</a-button>
                </a-upload>
                <a-button v-if="form.productImages.length > 1" type="link" size="small" danger @click="form.productImages.splice(idx, 1)">
                  删
                </a-button>
              </div>
              <a-button v-if="form.productImages.length < 4" size="small" type="dashed" block @click="form.productImages.push('')">
                + 添加商品图
              </a-button>
            </div>
          </a-form-item>

          <a-form-item label="创意角度" class="!mb-3">
            <a-checkbox-group v-model:value="form.angles" class="flex flex-wrap gap-y-1.5">
              <a-checkbox v-for="angle in options.angles" :key="angle.key" :value="angle.key">
                {{ angle.name }}
              </a-checkbox>
            </a-checkbox-group>
          </a-form-item>

          <a-form-item label="参考视频（选填，≤15 秒）" class="!mb-3">
            <div class="flex items-center gap-2">
              <a-input v-model:value="form.refVideo" placeholder="留空跳过拆解与跟拍" />
              <a-upload :show-upload-list="false" :custom-request="handleUploadRefVideo" accept="video/*">
                <a-button size="small" :loading="uploadingVideo">上传</a-button>
              </a-upload>
              <a-input-number v-model:value="form.refVideoDurationSec" :min="1" :max="15" placeholder="秒" class="w-20" />
            </div>
          </a-form-item>

          <a-form-item label="商品补充描述" class="!mb-2">
            <a-textarea
              v-model:value="form.description"
              :rows="3"
              :maxlength="1000"
              show-count
              placeholder="卖点、规格、使用场景等（≤1000字）"
            />
          </a-form-item>
        </a-form>
      </div>

      <div class="mt-4 space-y-2 border-t pt-3" style="border-color: var(--app-surface-border)">
        <div class="flex items-center justify-between rounded bg-blue-50 px-3 py-1.5 text-xs text-blue-700">
          <span>预计脚本报价：<strong>{{ estimatedScriptPoints }}</strong> 点（出片约 {{ estimatedVideoPoints }} 点/条）</span>
        </div>
        <a-checkbox v-model:checked="materialAuthorized" class="text-xs">
          我确认所上传的商品图、参考视频及模特素材拥有合法使用授权
        </a-checkbox>
        <a-button type="primary" size="large" block :loading="submitting" @click="handleCreate">
          生成营销脚本并进入工作台（预计 {{ estimatedScriptPoints }} 点）
        </a-button>
      </div>
    </a-card>

    <!-- 右栏：我的成片项目画廊（全高填满右侧空间） -->
    <a-card
      :bordered="false"
      title="我的成片项目"
      class="flex min-w-0 flex-1 flex-col"
      :body-style="{ flex: 1, overflowY: 'auto', padding: '16px' }"
    >
      <template #extra>
        <a-space>
          <a-tag>共 {{ projects.length }} 个项目</a-tag>
          <a-button size="small" :loading="loading" @click="loadProjects">刷新</a-button>
        </a-space>
      </template>

      <a-spin :spinning="loading">
        <a-row v-if="projects.length > 0" :gutter="[16, 16]">
          <a-col v-for="item in projects" :key="item.id" :xs="24" :sm="12" :xl="8">
            <a-card hoverable :body-style="{ padding: '12px' }" @click="openStudio(item.id)">
              <template #cover>
                <div class="h-40 overflow-hidden bg-slate-100">
                  <img v-if="item.coverUrl" :src="item.coverUrl" class="h-full w-full object-cover" />
                  <div v-else class="flex h-full items-center justify-center text-xs opacity-50">暂无封面</div>
                </div>
              </template>
              <a-card-meta :title="item.title">
                <template #description>
                  <div class="flex items-center justify-between text-xs">
                    <span>{{ item.updateTime?.slice(0, 16) }}</span>
                    <span class="text-[#1677ff]">进入工作台 →</span>
                  </div>
                </template>
              </a-card-meta>
            </a-card>
          </a-col>
        </a-row>

        <div v-else class="flex h-full min-h-[340px] items-center justify-center">
          <a-empty description="暂无成片项目，在左侧填好商品图即可一键生成四环节营销脚本" />
        </div>
      </a-spin>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  createAiProject,
  getAiStudioOptions,
  pageAiProjects,
  quoteAiGeneration,
  type AiProjectVO,
  type AiStudioOptionsVO,
  type CreateAiProjectBO
} from '@/api/mkt/ai';
import { getProductDetail } from '@/api/mkt/product';
import { uploadOss } from '@/api/system/oss';

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const submitting = ref(false);
const materialAuthorized = ref(false);
const estimatedScriptPoints = ref(10);
const estimatedVideoPoints = ref(20);
const uploadingIdx = ref<number | null>(null);
const uploadingVideo = ref(false);
const linkedProductTitle = ref('');
const projects = ref<AiProjectVO[]>([]);

const options = reactive<AiStudioOptionsVO>({
  platforms: [],
  angles: [],
  textModels: [],
  videoModels: []
});

const form = reactive<CreateAiProjectBO>({
  productId: undefined,
  title: '',
  productImages: [''],
  refVideo: '',
  refVideoDurationSec: undefined,
  platform: '',
  language: 'zh',
  angles: ['pain', 'feature'],
  description: ''
});

const handleUploadProductImage = async (idx: number, opt: { file: Blob | string }) => {
  if (!(opt.file instanceof Blob)) return;
  uploadingIdx.value = idx;
  try {
    const fd = new FormData();
    fd.append('file', opt.file);
    const res = await uploadOss(fd);
    form.productImages[idx] = res.data?.url ?? '';
    message.success('商品图上传成功');
  } finally {
    uploadingIdx.value = null;
  }
};

const detectVideoDuration = (file: Blob): Promise<number | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? Math.ceil(video.duration) : null);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    video.src = url;
  });

const refreshQuote = async () => {
  try {
    const res = await quoteAiGeneration({
      angleCount: Math.max(1, form.angles.length),
      hasRefVideo: Boolean(form.refVideo.trim())
    });
    if (res.data) {
      estimatedScriptPoints.value = res.data.scriptPoints ?? 10;
      estimatedVideoPoints.value = res.data.videoPointsPerScript ?? 20;
    }
  } catch {
    // 保持默认报价
  }
};

watch(
  () => [form.angles.length, form.refVideo],
  () => {
    void refreshQuote();
  }
);

const handleUploadRefVideo = async (opt: { file: Blob | string }) => {
  if (!(opt.file instanceof Blob)) return;
  const detectedSec = await detectVideoDuration(opt.file);
  if (detectedSec !== null && detectedSec > 15) {
    message.error(`参考视频时长为 ${detectedSec} 秒，超过 15 秒上限，请裁剪后再上传`);
    return;
  }
  uploadingVideo.value = true;
  try {
    const fd = new FormData();
    fd.append('file', opt.file);
    const res = await uploadOss(fd);
    form.refVideo = res.data?.url ?? '';
    if (detectedSec !== null) {
      form.refVideoDurationSec = Math.max(1, Math.min(15, detectedSec));
    }
    message.success(detectedSec ? `参考视频上传成功（${detectedSec} 秒）` : '参考视频上传成功');
  } finally {
    uploadingVideo.value = false;
  }
};

const loadOptions = async () => {
  const res = await getAiStudioOptions();
  if (res.data) {
    Object.assign(options, res.data);
    if (!form.platform && options.platforms.length > 0) {
      form.platform = options.platforms[0].platformKey;
    }
  }
};

const loadProjects = async () => {
  loading.value = true;
  try {
    const res = await pageAiProjects({ pageNum: 1, pageSize: 20 });
    projects.value = res.data?.rows ?? [];
  } finally {
    loading.value = false;
  }
};

const prefillFromProduct = async () => {
  const pid = route.query.productId;
  if (!pid) return;
  const res = await getProductDetail(String(pid));
  const product = res.data;
  if (!product) return;
  linkedProductTitle.value = product.title;
  form.productId = product.id;
  form.title = `${product.title} · 带货成片`;
  form.description = product.sellingPoints || product.description || '';
  const imgs = [product.coverUrl, ...(product.images ?? [])].filter(Boolean).slice(0, 4);
  if (imgs.length > 0) {
    form.productImages = imgs;
  }
};

const handleCreate = async () => {
  if (!materialAuthorized.value) {
    message.warning('请先勾选确认上传素材的合法使用授权');
    return;
  }
  const validImages = form.productImages.map((item) => item.trim()).filter(Boolean);
  if (!form.title.trim()) {
    message.warning('请输入项目标题');
    return;
  }
  if (validImages.length === 0) {
    message.warning('请至少上传或填写 1 张商品图');
    return;
  }
  if (!form.platform) {
    message.warning('请选择投放平台');
    return;
  }
  submitting.value = true;
  try {
    const res = await createAiProject({
      ...form,
      title: form.title.trim(),
      productImages: validImages
    });
    message.success('项目已创建，四环节正在后台并行生成');
    if (res.data) {
      void router.push(`/mkt/ai-video/${res.data}`);
    } else {
      await loadProjects();
    }
  } finally {
    submitting.value = false;
  }
};

const openStudio = (id: number) => {
  void router.push(`/mkt/ai-video/${id}`);
};

onMounted(() => {
  void Promise.all([loadOptions(), loadProjects(), prefillFromProduct()]);
});
</script>
