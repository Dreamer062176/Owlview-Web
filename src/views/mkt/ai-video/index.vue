<template>
  <div>
    <div class="mx-auto w-full max-w-[1280px] px-4 pt-4 md:px-10 md:pt-6">
      <div class="flex justify-center">
        <a-segmented v-model:value="tab" :options="tabOptions" />
      </div>
    </div>

    <FreeCreation v-if="tab === 'free'" />

    <div v-else class="mx-auto w-full max-w-[1280px] px-4 pb-16 md:px-10">
      <section class="pt-4 md:pt-6">
        <h1 class="text-center text-[26px] font-black leading-tight tracking-wide md:text-[34px]">
          把商品交给
          <span style="color: var(--app-accent-strong)">AI 成片</span>
        </h1>
        <p class="mx-auto mt-2 max-w-xl text-center text-sm text-[var(--app-text-muted)]">
          上传商品图，四环节并行写脚本；满意后一键出片并下载
        </p>

        <div class="mx-auto mt-6 w-full max-w-[1080px] md:mt-7">
          <MarketingComposer :product-id="linkedProductId" @created="openStudio" />
        </div>
      </section>

    <section class="mt-10 md:mt-12">
      <div class="mb-4 flex items-center gap-2">
        <h2 class="text-[17px] font-semibold">我的成片项目</h2>
        <span v-if="projects.length > 0" class="text-sm tabular-nums text-[var(--app-text-muted)]">{{ projects.length }}</span>
        <a-button size="small" class="ml-auto" :loading="loading" @click="loadProjects">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
      </div>

      <a-spin :spinning="loading">
        <div v-if="projects.length > 0" class="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          <button
            v-for="item in projects"
            :key="item.id"
            type="button"
            class="group min-w-0 text-left"
            @click="openStudio(item.id)"
          >
            <div
              class="relative aspect-[16/10] overflow-hidden rounded-[18px] border"
              style="border-color: var(--app-surface-border); background: rgba(127, 127, 127, 0.12)"
            >
              <img
                v-if="item.coverUrl"
                :src="item.coverUrl"
                alt=""
                class="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <ShoppingOutlined v-else class="absolute inset-0 m-auto text-2xl opacity-40" />
              <span class="absolute inset-0 grid place-items-center">
                <span class="grid size-10 place-items-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <PlayCircleOutlined />
                </span>
              </span>
              <span class="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white">
                <VideoCameraOutlined />
                AI 成片
              </span>
            </div>
            <div class="px-1 pt-3">
              <div class="truncate text-[15px] font-medium">{{ item.title }}</div>
              <div class="mt-1 flex items-center gap-1.5 text-[13px] text-[var(--app-text-muted)]">
                <span>进入创作台</span>
                <ArrowRightOutlined class="opacity-60" />
                <span class="ml-auto shrink-0 tabular-nums">{{ item.updateTime?.slice(0, 16) }}</span>
              </div>
            </div>
          </button>
        </div>

        <div v-else class="flex flex-col items-center gap-2 py-14 text-sm text-[var(--app-text-muted)]">
          <ShoppingOutlined class="text-3xl opacity-40" />
          还没有成片项目
          <span class="text-xs">在上面的生成框上传商品图，即可一键生成四环节营销脚本</span>
        </div>
      </a-spin>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowRightOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  ShoppingOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { pageAiProjects, type AiProjectVO } from '@/api/mkt/ai';
import FreeCreation from './free/FreeCreation.vue';
import MarketingComposer from './MarketingComposer.vue';

const route = useRoute();
const router = useRouter();

const tab = ref<'one' | 'free'>(route.query.tab === 'free' ? 'free' : 'one');
const tabOptions = [
  { label: '一键成片', value: 'one' },
  { label: '自由创作', value: 'free' }
];

watch(tab, (value) => {
  const query = { ...route.query };
  if (value === 'free') {
    query.tab = 'free';
  } else {
    delete query.tab;
  }
  void router.replace({ query });
});

const loading = ref(false);
const projects = ref<AiProjectVO[]>([]);
const linkedProductId = ref<string | number | undefined>(undefined);

const loadProjects = async () => {
  loading.value = true;
  try {
    const res = await pageAiProjects({ pageNum: 1, pageSize: 40 });
    projects.value = res.data?.rows ?? [];
  } finally {
    loading.value = false;
  }
};

const openStudio = (id: number) => {
  void router.push(`/mkt/ai-video/${id}`);
};

onMounted(() => {
  const productId = route.query.productId;
  if (productId) linkedProductId.value = String(productId);
  void loadProjects();
});
</script>
