<template>
  <div class="p-4 space-y-4">
    <div class="flex items-center justify-between">
      <el-button @click="router.push('/mkt/publish')">返回发布中心</el-button>
      <div class="flex gap-2">
        <el-button type="primary" :loading="submitting" @click="handleSubmit">直发并挂小黄车</el-button>
        <el-button @click="handleRetryCart">仅重试挂车</el-button>
        <el-button @click="handleExport">导出素材包清单</el-button>
      </div>
    </div>

    <el-card v-loading="loading" shadow="never">
      <template #header>
        <span class="font-medium">发布任务 #{{ job?.id }}</span>
      </template>
      <el-descriptions v-if="job" :column="2" border>
        <el-descriptions-item label="投放平台">{{ job.platform }}</el-descriptions-item>
        <el-descriptions-item label="发布状态">{{ job.status }}</el-descriptions-item>
        <el-descriptions-item label="挂车状态">{{ job.cartStatus }}</el-descriptions-item>
        <el-descriptions-item label="适配器">{{ job.adapterKey }}</el-descriptions-item>
        <el-descriptions-item label="待挂商品清单" :span="2">{{ job.cartJson || '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态说明" :span="2">{{ job.error || '正常' }}</el-descriptions-item>
        <el-descriptions-item label="结果快照" :span="2">{{ job.resultJson || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">效果回流指标（播放 / 小黄车点击 / GMV）</span>
          <el-button size="small" :loading="syncingMetrics" @click="handleSyncMetrics">同步最新效果</el-button>
        </div>
      </template>
      <el-table :data="metrics" border size="small">
        <el-table-column prop="capturedAt" label="采集时间" width="175" />
        <el-table-column prop="plays" label="播放量" align="right" />
        <el-table-column prop="completeRate" label="完播率" align="right" />
        <el-table-column prop="cartClicks" label="小黄车点击" align="right" />
        <el-table-column label="成交额(元)" align="right">
          <template #default="{ row }">¥{{ ((row.gmvFen ?? 0) / 100).toFixed(2) }}</template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无效果回流记录（官方接口接通后可自动采集）" :image-size="60" />
        </template>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  exportPublishJob,
  getPublishJobDetail,
  listPublishJobMetrics,
  retryPublishCart,
  submitPublishJob,
  syncPublishJobMetrics,
  type PublishJobVO,
  type PublishMetricVO
} from '@/api/mkt/publish';

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const submitting = ref(false);
const syncingMetrics = ref(false);
const job = ref<PublishJobVO | null>(null);
const metrics = ref<PublishMetricVO[]>([]);

const jobId = () => String(route.params.id ?? '');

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
