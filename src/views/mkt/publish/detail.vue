<template>
  <div class="p-4 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <el-button @click="router.push('/mkt/publish')">返回发布中心</el-button>
      <div class="flex flex-wrap gap-2">
        <el-button type="primary" :loading="submitting" @click="handleSubmit">直发并挂小黄车</el-button>
        <el-button @click="handleRetryCart">仅重试挂车</el-button>
        <el-button @click="handleExport">导出素材包清单</el-button>
        <el-button
          v-if="job && job.status !== 'published'"
          type="success"
          plain
          @click="handleMarkPublished"
        >
          标记已发布
        </el-button>
        <el-button
          v-if="job && (job.cartStatus === 'pending' || job.cartStatus === 'failed')"
          type="warning"
          plain
          @click="handleMarkCartAttached"
        >
          标记已挂车
        </el-button>
      </div>
    </div>

    <!-- 审核驳回 / 失败时的定向修改引导 -->
    <el-alert
      v-if="job && (job.status === 'failed' || job.cartStatus === 'failed')"
      type="error"
      show-icon
      :closable="false"
      :title="job.status === 'failed' ? '发布失败 / 审核驳回' : '小黄车挂载失败'"
    >
      <template #default>
        <div class="mt-1 text-xs">{{ job.error || job.cartError || '请检查素材内容或商品挂车资质后重试' }}</div>
        <div class="mt-2 flex flex-wrap gap-2">
          <el-button size="small" type="primary" plain @click="router.push('/mkt/ai-video')">
            回到 AI 成片修改
          </el-button>
          <el-button size="small" plain @click="router.push('/mkt-craft/copy')">
            回到平台文案合规扫描
          </el-button>
          <el-button v-if="job.productId" size="small" plain @click="router.push('/mkt/product')">
            检查商品 item_id
          </el-button>
        </div>
      </template>
    </el-alert>

    <el-card v-loading="loading" shadow="never">
      <template #header>
        <span class="font-medium">发布任务 #{{ job?.id }}</span>
      </template>
      <el-descriptions v-if="job" :column="2" border>
        <el-descriptions-item label="投放平台">{{ job.platform }}</el-descriptions-item>
        <el-descriptions-item label="发布状态">{{ statusLabelMap[job.status] ?? job.status }}</el-descriptions-item>
        <el-descriptions-item label="挂车状态">{{ cartLabelMap[job.cartStatus] ?? job.cartStatus }}</el-descriptions-item>
        <el-descriptions-item label="适配器">{{ job.adapterKey }}</el-descriptions-item>
        <el-descriptions-item v-if="parsedPayload.title" label="发布标题" :span="2">{{ parsedPayload.title }}</el-descriptions-item>
        <el-descriptions-item v-if="parsedPayload.body" label="发布正文" :span="2">{{ parsedPayload.body }}</el-descriptions-item>
        <el-descriptions-item label="待挂商品清单" :span="2">{{ job.cartJson || '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态说明" :span="2">{{ job.error || job.cartError || '正常' }}</el-descriptions-item>
        <el-descriptions-item label="结果快照" :span="2">{{ job.resultJson || '-' }}</el-descriptions-item>
      </el-descriptions>

      <div v-if="parsedPayload.videoUrl" class="mt-4">
        <div class="mb-2 text-xs font-medium text-gray-500">成片视频预览</div>
        <video :src="parsedPayload.videoUrl" controls class="max-h-80 w-full rounded-lg border bg-black" />
      </div>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">效果回流指标（播放 / 小黄车点击 / 成交额）</span>
          <div class="flex gap-2">
            <el-button size="small" type="primary" plain @click="manualDialogVisible = true">
              手动录入效果数据
            </el-button>
            <el-button size="small" :loading="syncingMetrics" @click="handleSyncMetrics">同步官方效果</el-button>
          </div>
        </div>
      </template>
      <el-table :data="metrics" border size="small">
        <el-table-column prop="capturedAt" label="记录时间" width="175" />
        <el-table-column label="来源" width="100">
          <template #default="{ row }">
            <el-tag :type="isManualMetric(row.extraJson) ? 'warning' : 'success'" size="small">
              {{ isManualMetric(row.extraJson) ? '手动录入' : '官方回流' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="plays" label="播放量" align="right" />
        <el-table-column prop="completeRate" label="完播率(%)" align="right" />
        <el-table-column prop="cartClicks" label="小黄车点击" align="right" />
        <el-table-column label="成交额(元)" align="right">
          <template #default="{ row }">¥{{ ((row.gmvFen ?? 0) / 100).toFixed(2) }}</template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无效果记录（官方接口申请中，可点击右上角「手动录入效果数据」回填复盘）" :image-size="60" />
        </template>
      </el-table>
    </el-card>

    <el-dialog v-model="manualDialogVisible" title="手动录入发布效果数据" width="460px" destroy-on-close>
      <el-form :model="manualForm" label-width="110px">
        <el-form-item label="播放量">
          <el-input-number v-model="manualForm.plays" :min="0" class="w-full" />
        </el-form-item>
        <el-form-item label="完播率 (%)">
          <el-input-number v-model="manualForm.completeRate" :min="0" :max="100" :precision="2" class="w-full" />
        </el-form-item>
        <el-form-item label="小黄车点击">
          <el-input-number v-model="manualForm.cartClicks" :min="0" class="w-full" />
        </el-form-item>
        <el-form-item label="成交额 (元)">
          <el-input-number v-model="manualForm.gmvYuan" :min="0" :precision="2" :step="10" class="w-full" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="manualForm.remark" placeholder="如：发布后 24 小时抖音后台截图数据" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="manualDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingMetric" @click="handleSaveManualMetric">保存并同步至看板</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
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

const cartLabelMap: Record<string, string> = {
  none: '无需挂车',
  pending: '待挂车',
  attached: '已挂车',
  failed: '挂车失败'
};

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
    ElMessage.success('效果指标已同步');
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
    ElMessage.success('效果数据已录入，已同步至商品效果与数据看板');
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
      ElMessage.warning(res.data.reason || '官方接口申请中，请使用导出降级');
    } else {
      ElMessage.success('已提交直发');
    }
    await loadDetail();
  } finally {
    submitting.value = false;
  }
};

const handleRetryCart = async () => {
  const res = await retryPublishCart(jobId());
  ElMessage.info(res.data?.reason || '已触发挂车重试');
  await loadDetail();
};

const handleMarkPublished = async () => {
  await markPublishJobDone(jobId());
  ElMessage.success('已标记为已发布');
  await loadDetail();
};

const handleMarkCartAttached = async () => {
  await markPublishCartAttached(jobId());
  ElMessage.success('已标记为已挂车');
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
  ElMessage.success('清单已导出');
  await loadDetail();
};

onMounted(() => {
  void loadDetail();
});
</script>
