<template>
  <a-drawer
    :open="visible"
    :title="product ? `商品效果详情 · ${product.title}` : '商品效果详情'"
    :width="760"
    destroy-on-close
    @close="emit('update:visible', false)"
  >
    <a-spin :spinning="loading">
      <a-row :gutter="[12, 12]" class="mb-4">
        <a-col :span="6">
          <a-card size="small" :bordered="true">
            <div class="text-xs opacity-60">关联成片</div>
            <div class="mt-1 text-xl font-bold">{{ effect.aiProjectCount }}</div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card size="small" :bordered="true">
            <div class="text-xs opacity-60">发布 / 已挂车</div>
            <div class="mt-1 text-xl font-bold">
              {{ effect.publishedCount }} / {{ effect.cartAttachedCount }}
            </div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card size="small" :bordered="true">
            <div class="text-xs opacity-60">累计播放量</div>
            <div class="mt-1 text-xl font-bold text-[#1677ff]">{{ effect.totalPlays }}</div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card size="small" :bordered="true">
            <div class="text-xs opacity-60">累计成交额</div>
            <div class="mt-1 text-xl font-bold text-emerald-600">
              ¥{{ ((effect.totalGmvFen || 0) / 100).toFixed(2) }}
            </div>
          </a-card>
        </a-col>
      </a-row>

      <a-tabs v-model:active-key="activeTab">
        <a-tab-pane key="publish" :tab="`发布与挂车记录 (${effect.publishJobs.length})`">
          <a-table
            :columns="publishCols"
            :data-source="effect.publishJobs"
            row-key="id"
            size="small"
            :pagination="false"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag :color="record.status === 'published' ? 'success' : record.status === 'failed' ? 'error' : 'processing'">
                  {{ publishStatusLabel[record.status] ?? record.status }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'cartStatus'">
                <a-tag :color="record.cartStatus === 'attached' ? 'success' : record.cartStatus === 'failed' ? 'error' : 'warning'">
                  {{ cartStatusLabel[record.cartStatus] ?? record.cartStatus }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" @click="goPublishDetail(record.id)">查看/回填效果</a-button>
              </template>
            </template>
            <template #emptyText>
              <a-empty description="该商品尚未发布视频，可先生成 AI 成片并直发挂车" />
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="projects" :tab="`关联 AI 成片 (${effect.projects.length})`">
          <a-table
            :columns="projectCols"
            :data-source="effect.projects"
            row-key="id"
            size="small"
            :pagination="false"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <a-button type="link" size="small" @click="goStudio(record.id)">进入工作台</a-button>
              </template>
            </template>
            <template #emptyText>
              <a-empty description="该商品暂未生成 AI 成片" />
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-spin>
  </a-drawer>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { getProductEffectOverview, type ProductEffectVO } from '@/api/mkt/m3';
import type { ProductVO } from '@/api/mkt/types';

const props = defineProps<{
  visible: boolean;
  product: ProductVO | null;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
}>();

const publishStatusLabel: Record<string, string> = {
  draft: '草稿',
  ready: '就绪',
  scheduled: '已排期',
  submitting: '提交中',
  pending_review: '平台审核中',
  pending_api: '待手动发布',
  exported: '已导出待发',
  published: '已发布',
  failed: '失败/驳回'
};

const cartStatusLabel: Record<string, string> = {
  none: '无需挂车',
  pending: '待挂车',
  attached: '已挂车',
  failed: '挂车失败'
};

const router = useRouter();
const loading = ref(false);
const activeTab = ref<'publish' | 'projects'>('publish');

const publishCols = [
  { title: '任务 ID', dataIndex: 'id', width: 95 },
  { title: '平台', dataIndex: 'platform', width: 95 },
  { title: '发布状态', key: 'status', width: 110 },
  { title: '挂车状态', key: 'cartStatus', width: 100 },
  { title: '创建时间', dataIndex: 'createTime', width: 160 },
  { title: '操作', key: 'action', width: 120 }
];

const projectCols = [
  { title: '项目 ID', dataIndex: 'id', width: 100 },
  { title: '项目标题', dataIndex: 'title' },
  { title: '创建时间', dataIndex: 'createTime', width: 170 },
  { title: '操作', key: 'action', width: 110 }
];

const effect = reactive<ProductEffectVO>({
  productId: 0,
  aiProjectCount: 0,
  publishCount: 0,
  publishedCount: 0,
  cartAttachedCount: 0,
  totalPlays: 0,
  totalCartClicks: 0,
  totalGmvFen: 0,
  projects: [],
  publishJobs: [],
  metrics: []
});

const loadEffect = async (productId: number) => {
  loading.value = true;
  try {
    const res = await getProductEffectOverview(productId);
    if (res.data) {
      Object.assign(effect, res.data);
    }
  } finally {
    loading.value = false;
  }
};

watch(
  () => [props.visible, props.product?.id],
  ([open, pid]) => {
    if (open && pid) {
      void loadEffect(Number(pid));
    }
  }
);

const goPublishDetail = (jobId: number) => {
  emit('update:visible', false);
  void router.push(`/mkt/publish/${jobId}`);
};

const goStudio = (projectId: number) => {
  emit('update:visible', false);
  void router.push(`/mkt/ai-video/${projectId}`);
};
</script>
