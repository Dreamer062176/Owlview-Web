<template>
  <PageShell title="发布详情" :description="`发布任务 #${job?.id ?? '-'}`">
    <template #actions>
      <a-button @click="router.push('/mkt/publish')">返回发布中心</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit">直发并挂小黄车</a-button>
      <a-dropdown>
        <a-button>
          更多操作
          <DownOutlined />
        </a-button>
        <template #overlay>
          <a-menu>
            <a-menu-item @click="handleRetryCart">仅重试挂车</a-menu-item>
            <a-menu-item @click="handleExport">导出素材包清单</a-menu-item>
            <a-menu-item v-if="job && job.status !== 'published'" @click="handleMarkPublished">标记已发布</a-menu-item>
            <a-menu-item
              v-if="job && (job.cartStatus === 'pending' || job.cartStatus === 'failed')"
              @click="handleMarkCartAttached"
            >
              标记已挂车
            </a-menu-item>
          </a-menu>
        </template>
      </a-dropdown>
    </template>

    <!-- 审核驳回 / 失败时的定向修改引导 -->
    <a-alert
      v-if="job && (job.status === 'failed' || job.cartStatus === 'failed')"
      type="error"
      show-icon
      :closable="false"
      :message="job.status === 'failed' ? '发布失败 / 审核驳回' : '小黄车挂载失败'"
    >
      <template #description>
        <div class="text-xs text-[var(--app-text-muted)]">
          {{ job.error || job.cartError || '请检查素材内容或商品挂车资质后重试' }}
        </div>
        <a-space wrap class="mt-3">
          <a-button size="small" type="primary" ghost @click="router.push('/mkt/ai-video')">回到 AI 成片修改</a-button>
          <a-button size="small" @click="router.push('/mkt-asset/copy')">回到平台文案合规扫描</a-button>
          <a-button v-if="job.productId" size="small" @click="router.push('/mkt/product')">检查商品 item_id</a-button>
        </a-space>
      </template>
    </a-alert>

    <SectionCard :title="`发布任务 #${job?.id ?? '-'}`" flush>
      <a-spin :spinning="loading">
        <div class="p-4">
          <a-descriptions v-if="job" :column="2" bordered size="small">
            <a-descriptions-item label="投放平台">{{ job.platform }}</a-descriptions-item>
            <a-descriptions-item label="发布状态">
              <a-tag :color="statusColor[job.status] ?? 'default'">{{ statusLabelMap[job.status] ?? job.status }}</a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="挂车状态">
              <a-tag :color="cartColor[job.cartStatus] ?? 'default'">{{ cartLabelMap[job.cartStatus] ?? job.cartStatus }}</a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="适配器">{{ job.adapterKey }}</a-descriptions-item>
            <a-descriptions-item v-if="parsedPayload.title" label="发布标题" :span="2">
              {{ parsedPayload.title }}
            </a-descriptions-item>
            <a-descriptions-item v-if="parsedPayload.body" label="发布正文" :span="2">
              {{ parsedPayload.body }}
            </a-descriptions-item>
            <a-descriptions-item label="待挂商品清单" :span="2">{{ job.cartJson || '-' }}</a-descriptions-item>
            <a-descriptions-item label="状态说明" :span="2">{{ job.error || job.cartError || '正常' }}</a-descriptions-item>
            <a-descriptions-item label="结果快照" :span="2">{{ job.resultJson || '-' }}</a-descriptions-item>
          </a-descriptions>

          <div v-if="parsedPayload.videoUrl" class="mt-4">
            <div class="mb-2 text-xs font-medium text-[var(--app-text-muted)]">成片视频预览</div>
            <video :src="parsedPayload.videoUrl" controls class="max-h-80 w-full rounded-[var(--app-radius-card)] border bg-black" />
          </div>
        </div>
      </a-spin>
    </SectionCard>

    <SectionCard title="效果回流指标（播放 / 小黄车点击 / 成交额）" flush>
      <template #extra>
        <a-button size="small" type="primary" ghost @click="manualDialogVisible = true">手动录入效果数据</a-button>
        <a-button size="small" :loading="syncingMetrics" @click="handleSyncMetrics">同步官方效果</a-button>
      </template>
      <a-table
        :columns="metricColumns"
        :data-source="metrics"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'source'">
            <a-tag :color="isManualMetric(record.extraJson) ? 'warning' : 'success'">
              {{ isManualMetric(record.extraJson) ? '手动录入' : '官方回流' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'gmv'">
            ¥{{ ((record.gmvFen ?? 0) / 100).toFixed(2) }}
          </template>
        </template>
        <template #emptyText>
          <EmptyState
            compact
            title="暂无效果记录"
            description="官方接口申请中，可点击右上角「手动录入效果数据」回填复盘"
          />
        </template>
      </a-table>
    </SectionCard>

    <a-modal
      v-model:open="manualDialogVisible"
      title="手动录入发布效果数据"
      :width="460"
      destroy-on-close
      :confirm-loading="savingMetric"
      ok-text="保存并同步至看板"
      @ok="handleSaveManualMetric"
    >
      <a-form :model="manualForm" :label-col="{ span: 7 }" :wrapper-col="{ span: 17 }" class="pt-2">
        <a-form-item label="播放量">
          <a-input-number v-model:value="manualForm.plays" :min="0" class="w-full" />
        </a-form-item>
        <a-form-item label="完播率 (%)">
          <a-input-number v-model:value="manualForm.completeRate" :min="0" :max="100" :precision="2" class="w-full" />
        </a-form-item>
        <a-form-item label="小黄车点击">
          <a-input-number v-model:value="manualForm.cartClicks" :min="0" class="w-full" />
        </a-form-item>
        <a-form-item label="成交额 (元)">
          <a-input-number v-model:value="manualForm.gmvYuan" :min="0" :precision="2" :step="10" class="w-full" />
        </a-form-item>
        <a-form-item label="备注">
          <a-input v-model:value="manualForm.remark" placeholder="如：发布后 24 小时抖音后台截图数据" />
        </a-form-item>
      </a-form>
    </a-modal>
  </PageShell>
</template>

<script setup lang="ts">
import { DownOutlined } from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import EmptyState from '@/components/mkt/EmptyState.vue';
import PageShell from '@/components/mkt/PageShell.vue';
import SectionCard from '@/components/mkt/SectionCard.vue';
import {
  exportPublishJob,
  getPublishJobDetail,
  listPublishJobMetrics,
  markPublishCartAttached,
  markPublishJobDone,
  recordManualPublishMetric,
  retryPublishCart,
  submitPublishJob,
  syncPublishJobMetrics,
  type PublishJobVO,
  type PublishMetricVO
} from '@/api/mkt/publish';

const statusLabelMap: Record<string, string> = {
  draft: '草稿',
  ready: '就绪',
  scheduled: '已排期',
  submitting: '提交中',
  pending_review: '平台审核中',
  pending_api: '待手动发布（接口申请中）',
  exported: '已导出待发布',
  published: '已发布',
  failed: '失败 / 驳回'
};

const statusColor: Record<string, string> = {
  draft: 'default',
  ready: 'processing',
  scheduled: 'warning',
  submitting: 'processing',
  pending_review: 'warning',
  pending_api: 'warning',
  exported: 'blue',
  published: 'success',
  failed: 'error'
};

const cartLabelMap: Record<string, string> = {
  none: '无需挂车',
  pending: '待挂车',
  attached: '已挂车',
  failed: '挂车失败'
};

const cartColor: Record<string, string> = {
  none: 'default',
  pending: 'warning',
  attached: 'success',
  failed: 'error'
};

const metricColumns = [
  { title: '记录时间', dataIndex: 'capturedAt', width: 180 },
  { title: '来源', key: 'source', width: 110 },
  { title: '播放量', dataIndex: 'plays', align: 'right' as const },
  { title: '完播率(%)', dataIndex: 'completeRate', align: 'right' as const },
  { title: '小黄车点击', dataIndex: 'cartClicks', align: 'right' as const },
  { title: '成交额(元)', key: 'gmv', align: 'right' as const }
];

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const submitting = ref(false);
const syncingMetrics = ref(false);
const savingMetric = ref(false);
const manualDialogVisible = ref(false);
const job = ref<PublishJobVO | null>(null);
const metrics = ref<PublishMetricVO[]>([]);

const parsedPayload = computed(() => {
  try {
    return JSON.parse(job.value?.payloadJson || '{}') as { title?: string; body?: string; videoUrl?: string };
  } catch {
    return {};
  }
});

const manualForm = reactive({
  plays: 0,
  completeRate: 0,
  cartClicks: 0,
  gmvYuan: 0,
  remark: ''
});

const jobId = () => String(route.params.id ?? '');

const isManualMetric = (extraJson?: string) => {
  if (!extraJson) return false;
  return extraJson.includes('"source":"manual"') || extraJson.includes('"source": "manual"');
};

const loadDetail = async () => {
  loading.value = true;
  try {
    const [res, metRes] = await Promise.all([getPublishJobDetail(jobId()), listPublishJobMetrics(jobId())]);
    job.value = res.data ?? null;
    metrics.value = metRes.data ?? [];
  } finally {
    loading.value = false;
  }
};

const handleSyncMetrics = async () => {
  syncingMetrics.value = true;
  try {
    await syncPublishJobMetrics(jobId());
    message.success('效果指标已同步');
    await loadDetail();
  } finally {
    syncingMetrics.value = false;
  }
};

const handleSaveManualMetric = async () => {
  savingMetric.value = true;
  try {
    await recordManualPublishMetric(jobId(), {
      plays: manualForm.plays,
      completeRate: manualForm.completeRate,
      cartClicks: manualForm.cartClicks,
      gmvFen: Math.round((manualForm.gmvYuan || 0) * 100),
      remark: manualForm.remark
    });
    message.success('效果数据已录入，已同步至商品效果与数据看板');
    manualDialogVisible.value = false;
    Object.assign(manualForm, { plays: 0, completeRate: 0, cartClicks: 0, gmvYuan: 0, remark: '' });
    await loadDetail();
  } finally {
    savingMetric.value = false;
  }
};

const handleSubmit = async () => {
  submitting.value = true;
  try {
    const res = await submitPublishJob(jobId());
    if (res.data && !res.data.accepted) {
      message.warning(res.data.reason || '官方接口申请中，请使用导出降级');
    } else {
      message.success('已提交直发');
    }
    await loadDetail();
  } finally {
    submitting.value = false;
  }
};

const handleRetryCart = async () => {
  const res = await retryPublishCart(jobId());
  message.info(res.data?.reason || '已触发挂车重试');
  await loadDetail();
};

const handleMarkPublished = async () => {
  await markPublishJobDone(jobId());
  message.success('已标记为已发布');
  await loadDetail();
};

const handleMarkCartAttached = async () => {
  await markPublishCartAttached(jobId());
  message.success('已标记为已挂车');
  await loadDetail();
};

const handleExport = async () => {
  const res = await exportPublishJob(jobId());
  const blob = new Blob([JSON.stringify(res.data ?? {}, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `publish-manifest-${jobId()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  message.success('清单已导出');
  await loadDetail();
};

onMounted(() => {
  void loadDetail();
});
</script>
