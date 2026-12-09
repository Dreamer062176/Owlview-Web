<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-base">AI 营销成片（对照 Pro 营销工作室）</span>
          <el-tag v-if="linkedProductTitle" type="success" size="small">已带入商品：{{ linkedProductTitle }}</el-tag>
        </div>
      </template>

      <el-form :model="form" label-width="105px" class="max-w-3xl">
        <el-form-item label="项目标题">
          <el-input v-model="form.title" placeholder="如：夏季冰丝防晒衣带货脚本" />
        </el-form-item>
        <el-form-item label="商品图 URL">
          <div class="w-full space-y-2">
            <div v-for="(_img, idx) in form.productImages" :key="idx" class="flex gap-2">
              <el-input v-model="form.productImages[idx]" placeholder="商品图 URL（1-4 张）" />
              <el-button v-if="form.productImages.length > 1" link type="danger" @click="form.productImages.splice(idx, 1)">删</el-button>
            </div>
            <el-button v-if="form.productImages.length < 4" size="small" @click="form.productImages.push('')">+ 添加商品图</el-button>
          </div>
        </el-form-item>
        <el-form-item label="投放平台">
          <el-select v-model="form.platform" placeholder="选择平台（来自后台平台类型配置）" class="w-64">
            <el-option
              v-for="plt in options.platforms"
              :key="plt.platformKey"
              :label="`${plt.name} (${plt.aspectRatio})`"
              :value="plt.platformKey"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="创意角度">
          <el-checkbox-group v-model="form.angles">
            <el-checkbox v-for="angle in options.angles" :key="angle.key" :value="angle.key">
              {{ angle.name }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="参考视频(选填)">
          <div class="flex w-full gap-2">
            <el-input v-model="form.refVideo" placeholder="≤15 秒参考片 URL（留空自动跳过拆解与跟拍）" />
            <el-input-number v-model="form.refVideoDurationSec" :min="1" :max="15" placeholder="秒" class="w-28" />
          </div>
        </el-form-item>
        <el-form-item label="商品补充描述">
          <el-input v-model="form.description" type="textarea" :rows="3" maxlength="1000" show-word-limit placeholder="卖点、规格、使用场景等（≤1000字）" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="handleCreate">生成营销脚本并进入工作台</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">我的成片项目</span>
          <el-button :loading="loading" @click="loadProjects">刷新</el-button>
        </div>
      </template>
      <el-row v-if="projects.length > 0" :gutter="16">
        <el-col v-for="item in projects" :key="item.id" :xs="24" :sm="12" :md="6" class="mb-4">
          <el-card shadow="hover" class="cursor-pointer" @click="openStudio(item.id)">
            <el-image v-if="item.coverUrl" :src="item.coverUrl" fit="cover" class="mb-2 h-36 w-full rounded" />
            <div class="truncate font-medium">{{ item.title }}</div>
            <div class="mt-1 text-xs text-gray-500">{{ item.updateTime }}</div>
          </el-card>
        </el-col>
      </el-row>
      <el-empty v-else description="暂无成片项目，可从商品库一键带图进入或上方直接创建" />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  createAiProject,
  getAiStudioOptions,
  pageAiProjects,
  type AiProjectVO,
  type AiStudioOptionsVO,
  type CreateAiProjectBO
} from '@/api/mkt/ai';
import { getProductDetail } from '@/api/mkt/product';

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const submitting = ref(false);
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

const preloadProductFromQuery = async () => {
  const productIdParam = route.query.productId;
  if (!productIdParam || Array.isArray(productIdParam)) {
    return;
  }
  const res = await getProductDetail(productIdParam);
  const product = res.data;
  if (!product) {
    return;
  }
  form.productId = product.id;
  form.title = `${product.title} - 营销成片`;
  linkedProductTitle.value = product.title;
  const imgs = product.images.length > 0 ? product.images.slice(0, 4) : product.coverUrl ? [product.coverUrl] : [''];
  form.productImages = imgs;
  form.description = product.sellingPoints || product.description || '';
};

const handleCreate = async () => {
  const validImages = form.productImages.map((u) => u.trim()).filter((u) => u.length > 0);
  if (validImages.length === 0) {
    ElMessage.warning('请至少填写 1 张商品图 URL');
    return;
  }
  if (!form.platform) {
    ElMessage.warning('请选择投放平台');
    return;
  }
  submitting.value = true;
  try {
    const res = await createAiProject({ ...form, productImages: validImages });
    ElMessage.success('成片项目已创建，进入三栏工作台');
    if (res.data) {
      await openStudio(res.data);
    }
  } finally {
    submitting.value = false;
  }
};

const openStudio = async (id: number) => {
  await router.push(`/mkt/ai-video/${id}`);
};

onMounted(() => {
  void Promise.all([loadOptions(), loadProjects(), preloadProductFromQuery()]);
});
</script>
