<template>
  <PageShell
    title="概览"
    description="今天要处理的事、四个关键数字，以及最近在做的成片项目。"
  >
    <template #actions>
      <a-button :loading="loading" @click="loadAll">
        <template #icon><ReloadOutlined /></template>
        刷新
      </a-button>
      <a-button type="primary" @click="router.push('/mkt/ai-video')">
        <template #icon><PlusOutlined /></template>
        新建 AI 成片
      </a-button>
    </template>

    <!-- 1. 今天要处理：有内容才出现，最多三条 -->
    <SectionCard v-if="todoItems.length > 0" title="今天要处理" description="按优先级排列，点一下直接跳到对应页面。">
      <div class="flex flex-col gap-2">
        <button
          v-for="item in todoItems"
          :key="item.key"
          type="button"
          class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--app-radius-control)] border border-[var(--app-surface-border)] bg-transparent px-3.5 py-3 text-left transition-colors hover:bg-[var(--app-accent-soft)]"
          @click="router.push(item.path)"
        >
          <span class="flex min-w-0 items-center gap-3">
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold"
              :class="item.tone === 'warning' ? 'bg-[var(--app-warning-soft)] text-[var(--app-credit)]' : 'bg-[var(--app-accent-soft)] text-[var(--app-accent-strong)]'"
            >
              {{ item.count }}
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-medium text-[var(--app-text-title)]">{{ item.title }}</span>
              <span class="block text-xs text-[var(--app-text-muted)]">{{ item.description }}</span>
            </span>
          </span>
          <span class="shrink-0 text-xs text-[var(--app-accent-strong)]">{{ item.actionText }} →</span>
        </button>
      </div>
    </SectionCard>

    <!-- 2. 关键数字：只看不点 -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="可用额度点"
        :value="summary.availablePoints"
        :hint="`冻结 ${summary.frozenPoints}`"
        tone="accent"
      />
      <StatCard
        label="AI 成片项目"
        :value="overview.aiProjectCount"
        :hint="`模板 ${overview.renderJobCount}`"
      />
      <StatCard
        label="发布任务 / 已发"
        :value="`${overview.totalPublishCount} / ${overview.publishedCount}`"
        :hint="`挂车 ${overview.cartAttachedCount}`"
      />
      <StatCard label="累计实扣点数" :value="summary.totalConsumed" caption="含成片与渲染" />
    </div>

    <!-- 3. 最近项目 -->
    <SectionCard title="最近项目" description="点卡片直接进入成片工作台。">
      <template #extra>
        <a-button type="link" size="small" @click="router.push('/mkt/ai-video')">全部项目</a-button>
      </template>

      <div v-if="recentProjects.length > 0" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <button
          v-for="project in recentProjects"
          :key="project.id"
          type="button"
          class="group flex cursor-pointer flex-col overflow-hidden rounded-[var(--app-radius-card)] border border-[var(--app-surface-border)] bg-transparent p-0 text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
          @click="router.push(`/mkt/ai-video/${project.id}`)"
        >
          <div class="relative aspect-[16/10] w-full overflow-hidden bg-[var(--app-fill-weak)]">
            <img
              v-if="project.coverUrl"
              :src="project.coverUrl"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div v-else class="flex h-full w-full items-center justify-center text-[var(--app-text-muted)]">
              <PictureOutlined class="text-2xl" />
            </div>
          </div>
          <div class="flex flex-col gap-1 p-3">
            <span class="truncate text-sm font-medium text-[var(--app-text-title)]">{{ project.title }}</span>
            <span class="text-xs text-[var(--app-text-muted)]">
              {{ project.productId ? `商品 #${project.productId}` : '未关联商品' }} · {{ project.updateTime }}
            </span>
          </div>
        </button>
      </div>

      <EmptyState
        v-else
        title="还没有成片项目"
        description="上传一张商品图就能生成第一条带货视频，满意后再补 item_id 挂小黄车。"
      >
        <template #action>
          <a-button type="primary" @click="router.push('/mkt/ai-video')">开始第一条成片</a-button>
        </template>
      </EmptyState>
    </SectionCard>

    <!-- 首次登录且无项目时显示一次的新手引导 -->
    <SectionCard v-if="showOnboarding" title="30 秒跑通第一条带货视频">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <p class="m-0 max-w-[560px] text-sm leading-6 text-[var(--app-text-muted)]">
          无需先配置复杂货盘：直接上传 1 张商品图生成 AI 成片，满意后再补填平台 item_id 挂小黄车。这条引导只显示一次。
        </p>
        <a-button @click="dismissOnboarding">知道了</a-button>
      </div>
    </SectionCard>
  </PageShell>
</template>

<script setup lang="ts">
import { PictureOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import EmptyState from '@/components/mkt/EmptyState.vue';
import PageShell from '@/components/mkt/PageShell.vue';
import SectionCard from '@/components/mkt/SectionCard.vue';
import StatCard from '@/components/mkt/StatCard.vue';
import { pageAiProjects, type AiProjectVO } from '@/api/mkt/ai';
import { getDashboardOverview, type DashboardOverviewVO } from '@/api/mkt/m3';
import { listProducts } from '@/api/mkt/product';
import { pagePublishJobs, type PublishJobVO } from '@/api/mkt/publish';
import { getQuotaSummary } from '@/api/mkt/quota';
import type { ProductVO, QuotaSummaryVO } from '@/api/mkt/types';

const ONBOARDING_KEY = 'mkt_home_onboarding_dismissed';

const router = useRouter();
const loading = ref(false);
const projects = ref<AiProjectVO[]>([]);
const publishJobs = ref<PublishJobVO[]>([]);
const products = ref<ProductVO[]>([]);
const onboardingDismissed = ref(true);

const summary = reactive<QuotaSummaryVO>({
  tenantId: 0,
  availablePoints: 0,
  frozenPoints: 0,
  totalRecharged: 0,
  totalConsumed: 0
});

const overview = reactive<DashboardOverviewVO>({
  aiProjectCount: 0,
  renderJobCount: 0,
  totalPublishCount: 0,
  publishedCount: 0,
  cartAttachedCount: 0,
  availablePoints: 0,
  totalConsumedPoints: 0,
  totalPlays: 0,
  totalCartClicks: 0,
  totalGmvFen: 0,
  insightsAvailable: false,
  insightsReason: '官方效果回流接口申请中'
});

/** 需要人动手的发布任务：失败、待手动发布、已导出待发、已发布但还没挂车 */
const pendingPublish = computed(
  () =>
    publishJobs.value.filter(
      (j) =>
        j.status === 'failed' ||
        j.status === 'pending_api' ||
        j.status === 'exported' ||
        j.cartStatus === 'failed' ||
        (j.status === 'published' && j.cartStatus === 'pending')
    ).length
);

/** 商品库里一个 item_id 都没填的商品，直接导致之后挂不上小黄车 */
const missingItemId = computed(
  () => products.value.filter((p) => !(p.links ?? []).some((link) => Boolean(link.itemId))).length
);

const lowQuota = computed(() => summary.availablePoints < 50);

const todoItems = computed(() => {
  const items: Array<{
    key: string;
    count: number;
    title: string;
    description: string;
    actionText: string;
    path: string;
    tone: 'accent' | 'warning';
  }> = [];
  if (pendingPublish.value > 0) {
    items.push({
      key: 'publish',
      count: pendingPublish.value,
      title: '发布任务待处理',
      description: '含发布失败、待手动发布、待挂车，拖久了会被平台判超时',
      actionText: '去发布中心',
      path: '/mkt/publish',
      tone: 'accent'
    });
  }
  if (missingItemId.value > 0) {
    items.push({
      key: 'item-id',
      count: missingItemId.value,
      title: '商品缺少 item_id',
      description: '这些商品出片后挂不上小黄车，补填即可',
      actionText: '去商品库',
      path: '/mkt/product',
      tone: 'accent'
    });
  }
  if (lowQuota.value) {
    items.push({
      key: 'quota',
      count: summary.availablePoints,
      title: '可用额度不足 50 点',
      description: '余额见底会挡住成片与渲染任务提交',
      actionText: '去充值',
      path: '/mkt-settings/pay',
      tone: 'warning'
    });
  }
  return items;
});

const recentProjects = computed(() => projects.value.slice(0, 6));

/** 只在「首次进首页 + 一个项目都没有 + 没手动关过」时出现一次 */
const showOnboarding = computed(
  () => !loading.value && projects.value.length === 0 && !onboardingDismissed.value
);

const dismissOnboarding = () => {
  onboardingDismissed.value = true;
  try {
    localStorage.setItem(ONBOARDING_KEY, '1');
  } catch {
    // 隐私模式下写不进去，只影响下次是否再展示，不阻断使用
  }
};

const loadAll = async () => {
  loading.value = true;
  try {
    const [qRes, dRes, pRes, pubRes, prodRes] = await Promise.all([
      getQuotaSummary().catch(() => null),
      getDashboardOverview().catch(() => null),
      pageAiProjects({ pageNum: 1, pageSize: 20 }).catch(() => null),
      pagePublishJobs({ pageNum: 1, pageSize: 30 }).catch(() => null),
      listProducts({ pageNum: 1, pageSize: 100 }).catch(() => null)
    ]);
    if (qRes?.data) Object.assign(summary, qRes.data);
    if (dRes?.data) Object.assign(overview, dRes.data);
    projects.value = pRes?.data?.rows ?? [];
    publishJobs.value = pubRes?.data?.rows ?? [];
    products.value = prodRes?.data?.rows ?? [];
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  try {
    onboardingDismissed.value = localStorage.getItem(ONBOARDING_KEY) === '1';
  } catch {
    onboardingDismissed.value = true;
  }
  void loadAll();
});
</script>
