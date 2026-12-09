<template>
  <div class="p-5 space-y-5">
    <!-- 顶部工具栏：左侧圆角分段胶囊 + 右侧圆形刷新/快捷切换/主按钮（1:1 参照 Ant Design 5 规范） -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <a-segmented
        v-model:value="activeView"
        :options="viewTabs"
        size="large"
        class="antd-pill-segmented"
      />

      <div class="flex items-center gap-2.5">
        <a-tooltip title="刷新数据">
          <a-button shape="circle" :loading="loading" @click="loadAll">
            <template #icon><ReloadOutlined /></template>
          </a-button>
        </a-tooltip>

        <a-dropdown trigger="click">
          <a-button>
            <a-space :size="6">
              <AppstoreOutlined />
              <span>快捷入口</span>
              <DownOutlined class="text-[10px] opacity-60" />
            </a-space>
          </a-button>
          <template #overlay>
            <a-menu @click="({ key }) => router.push(String(key))">
              <a-menu-item key="/mkt/product">商品货盘与挂车 ID</a-menu-item>
              <a-menu-item key="/mkt-craft/canvas">精简画布编排</a-menu-item>
              <a-menu-item key="/mkt-craft/copy">平台文案 AI 生成</a-menu-item>
              <a-menu-item key="/mkt-craft/template">模板成片（ffmpeg）</a-menu-item>
              <a-menu-item key="/mkt-craft/asset">作品库画廊</a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>

        <a-button type="primary" @click="router.push('/mkt/ai-video')">
          <template #icon><PlusOutlined /></template>
          新建 AI 成片
        </a-button>
      </div>
    </div>

    <!-- 4 张核心 KPI 指标卡（纯白大圆角 + 趋势胶囊，真实数据驱动） -->
    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :sm="12" :lg="6">
        <a-card :bordered="false" class="kpi-card" :body-style="{ padding: '18px 20px' }">
          <div class="text-xs opacity-60">可用额度点</div>
          <div class="mt-2.5 flex items-center gap-2.5">
            <span class="text-2xl font-bold tracking-tight">{{ summary.availablePoints }}</span>
            <span class="rounded-md bg-emerald-500/12 px-2 py-0.5 text-xs font-medium text-emerald-600">
              冻结 {{ summary.frozenPoints }}
            </span>
          </div>
        </a-card>
      </a-col>

      <a-col :xs="24" :sm="12" :lg="6">
        <a-card :bordered="false" class="kpi-card" :body-style="{ padding: '18px 20px' }">
          <div class="text-xs opacity-60">AI 成片项目</div>
          <div class="mt-2.5 flex items-center gap-2.5">
            <span class="text-2xl font-bold tracking-tight">{{ overview.aiProjectCount }}</span>
            <span class="rounded-md bg-blue-500/12 px-2 py-0.5 text-xs font-medium text-[#1677ff]">
              模板 {{ overview.renderJobCount }}
            </span>
          </div>
        </a-card>
      </a-col>

      <a-col :xs="24" :sm="12" :lg="6">
        <a-card :bordered="false" class="kpi-card" :body-style="{ padding: '18px 20px' }">
          <div class="text-xs opacity-60">发布任务 / 已发</div>
          <div class="mt-2.5 flex items-center gap-2.5">
            <span class="text-2xl font-bold tracking-tight">
              {{ overview.totalPublishCount }} / {{ overview.publishedCount }}
            </span>
            <span class="rounded-md bg-emerald-500/12 px-2 py-0.5 text-xs font-medium text-emerald-600">
              挂车 {{ overview.cartAttachedCount }}
            </span>
          </div>
        </a-card>
      </a-col>

      <a-col :xs="24" :sm="12" :lg="6">
        <a-card :bordered="false" class="kpi-card" :body-style="{ padding: '18px 20px' }">
          <div class="text-xs opacity-60">累计实扣点数</div>
          <div class="mt-2.5 flex items-center gap-2.5">
            <span class="text-2xl font-bold tracking-tight">{{ summary.totalConsumed }}</span>
            <span
              class="cursor-pointer rounded-md bg-amber-500/12 px-2 py-0.5 text-xs font-medium text-amber-600"
              @click="router.push('/mkt-settings/pay')"
            >
              去充值 →
            </span>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 主数据面板大卡片（标题 + 计数徽章 + 右侧 Search + 快捷过滤按钮 + 干净无竖线表格） -->
    <a-card :bordered="false" class="main-panel-card" :body-style="{ padding: '20px 24px' }">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <span class="text-base font-semibold">{{ currentPanelTitle }}</span>
          <span class="rounded-md bg-slate-500/10 px-2 py-0.5 text-xs font-medium opacity-70">
            {{ currentRowCount }}
          </span>
        </div>
        <a-input
          v-model:value="keyword"
          allow-clear
          placeholder="搜索标题、商品或平台..."
          class="!w-64"
        >
          <template #prefix><SearchOutlined class="opacity-45" /></template>
        </a-input>
      </div>

      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <a-space>
          <a-button size="small" @click="router.push('/mkt/product')">+ 新建商品</a-button>
          <a-button size="small" @click="router.push('/mkt-craft/canvas')">打开精简画布</a-button>
          <a-button size="small" @click="quickPublishVisible = true">直发并挂小黄车</a-button>
        </a-space>
        <a-typography-text type="secondary" class="text-xs">
          主闭环：商品货盘 → AI 成片 / 精简画布 → 直发并挂小黄车
        </a-typography-text>
      </div>

      <!-- 视图 1：总览 / 成片项目 -->
      <a-table
        v-if="activeView !== 'publish'"
        :columns="projectColumns"
        :data-source="filteredProjects"
        :loading="loading"
        row-key="id"
        :pagination="{ pageSize: 8, hideOnSinglePage: true }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'id'">
            <span class="font-mono text-xs opacity-65">#{{ record.id }}</span>
          </template>
          <template v-else-if="column.key === 'title'">
            <div class="flex items-center gap-3">
              <img
                v-if="record.coverUrl"
                :src="record.coverUrl"
                class="h-9 w-9 shrink-0 rounded-full border object-cover"
              />
              <div
                v-else
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1677ff] to-[#69b1ff] text-xs font-semibold text-white"
              >
                AI
              </div>
              <div class="min-w-0">
                <div class="truncate font-medium">{{ record.title }}</div>
                <div class="text-xs opacity-50">关联商品 ID：{{ record.productId || '未绑定' }}</div>
              </div>
            </div>
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-space>
              <a-tooltip title="进入工作台">
                <a-button shape="circle" size="small" @click="router.push(`/mkt/ai-video/${record.id}`)">
                  <template #icon><EyeOutlined /></template>
                </a-button>
              </a-tooltip>
              <a-tooltip title="直发并挂小黄车">
                <a-button shape="circle" size="small" @click="openPublishForProject(record)">
                  <template #icon><SendOutlined /></template>
                </a-button>
              </a-tooltip>
            </a-space>
          </template>
        </template>
        <template #emptyText>
          <div class="py-8">
            <a-empty description="暂无 AI 成片项目，点击右上角「新建 AI 成片」开始创作" />
          </div>
        </template>
      </a-table>

      <!-- 视图 2：发布任务 -->
      <a-table
        v-else
        :columns="publishColumns"
        :data-source="filteredPublishJobs"
        :loading="loading"
        row-key="id"
        :pagination="{ pageSize: 8, hideOnSinglePage: true }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'id'">
            <span class="font-mono text-xs opacity-65">#{{ record.id }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.status === 'published' ? 'success' : 'processing'">{{ record.status }}</a-tag>
          </template>
          <template v-else-if="column.key === 'cartStatus'">
            <a-tag :color="record.cartStatus === 'attached' ? 'success' : 'warning'">{{ record.cartStatus }}</a-tag>
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-tooltip title="查看发布详情">
              <a-button shape="circle" size="small" @click="router.push(`/mkt/publish/${record.id}`)">
                <template #icon><EyeOutlined /></template>
              </a-button>
            </a-tooltip>
          </template>
        </template>
        <template #emptyText>
          <div class="py-8">
            <a-empty description="暂无发布任务" />
          </div>
        </template>
      </a-table>
    </a-card>

    <QuickPublishDrawer
      v-model:visible="quickPublishVisible"
      :default-product-id="selectedProject?.productId"
      :default-title="selectedProject?.title"
      @submitted="loadAll"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AppstoreOutlined,
  DownOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  SendOutlined
} from '@ant-design/icons-vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { pageAiProjects, type AiProjectVO } from '@/api/mkt/ai';
import { getDashboardOverview, type DashboardOverviewVO } from '@/api/mkt/m3';
import { pagePublishJobs, type PublishJobVO } from '@/api/mkt/publish';
import { getQuotaSummary } from '@/api/mkt/quota';
import type { QuotaSummaryVO } from '@/api/mkt/types';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const viewTabs = [
  { label: '工作台总览', value: 'overview' },
  { label: '成片项目', value: 'projects' },
  { label: '发布任务', value: 'publish' }
];

const projectColumns = [
  { title: '项目编号', key: 'id', width: 120 },
  { title: '成片项目', key: 'title' },
  { title: '创建时间', dataIndex: 'createTime', width: 175 },
  { title: '最近更新', dataIndex: 'updateTime', width: 175 },
  { title: '操作', key: 'actions', width: 120, align: 'right' as const }
];

const publishColumns = [
  { title: '任务编号', key: 'id', width: 120 },
  { title: '投放平台', dataIndex: 'platform', width: 130 },
  { title: '发布状态', key: 'status', width: 130 },
  { title: '挂车状态', key: 'cartStatus', width: 130 },
  { title: '创建时间', dataIndex: 'createTime', width: 175 },
  { title: '操作', key: 'actions', width: 100, align: 'right' as const }
];

const router = useRouter();
const activeView = ref<'overview' | 'projects' | 'publish'>('overview');
const loading = ref(false);
const keyword = ref('');
const projects = ref<AiProjectVO[]>([]);
const publishJobs = ref<PublishJobVO[]>([]);
const quickPublishVisible = ref(false);
const selectedProject = ref<AiProjectVO | null>(null);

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

const filteredProjects = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return projects.value;
  return projects.value.filter((p) => p.title.toLowerCase().includes(kw) || String(p.id).includes(kw));
});

const filteredPublishJobs = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return publishJobs.value;
  return publishJobs.value.filter(
    (j) => j.platform.toLowerCase().includes(kw) || j.status.toLowerCase().includes(kw) || String(j.id).includes(kw)
  );
});

const currentPanelTitle = computed(() => {
  if (activeView.value === 'publish') return '最近发布任务';
  if (activeView.value === 'projects') return '全部 AI 成片项目';
  return '最近成片项目';
});

const currentRowCount = computed(() =>
  activeView.value === 'publish' ? filteredPublishJobs.value.length : filteredProjects.value.length
);

const openPublishForProject = (proj: AiProjectVO) => {
  selectedProject.value = proj;
  quickPublishVisible.value = true;
};

const loadAll = async () => {
  loading.value = true;
  try {
    const [qRes, dRes, pRes, pubRes] = await Promise.all([
      getQuotaSummary().catch(() => null),
      getDashboardOverview().catch(() => null),
      pageAiProjects({ pageNum: 1, pageSize: 20 }).catch(() => null),
      pagePublishJobs({ pageNum: 1, pageSize: 20 }).catch(() => null)
    ]);
    if (qRes?.data) Object.assign(summary, qRes.data);
    if (dRes?.data) Object.assign(overview, dRes.data);
    projects.value = pRes?.data?.rows ?? [];
    publishJobs.value = pubRes?.data?.rows ?? [];
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  void loadAll();
});
</script>

<style lang="scss" scoped>
.antd-pill-segmented {
  border-radius: 999px;
  padding: 3px;

  :deep(.ant-segmented-item),
  :deep(.ant-segmented-thumb) {
    border-radius: 999px;
  }
}

.kpi-card,
.main-panel-card {
  border-radius: 12px;
  border: 1px solid var(--app-surface-border);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
</style>
