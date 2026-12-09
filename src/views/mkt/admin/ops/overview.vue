<template>
  <div class="p-4 space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <div class="text-lg font-semibold">平台运营总览</div>
        <div class="text-xs text-gray-500">聚合租户活跃、全站额度消耗、近期 AI 调用成功率与渠道健康探测</div>
      </div>
      <el-button :loading="loading" @click="loadData">刷新数据</el-button>
    </div>

    <el-row :gutter="16">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">租户总数 / 活跃租户</div>
          <div class="mt-2 text-2xl font-semibold">
            {{ data.totalTenants }} <span class="text-sm text-emerald-600">/ {{ data.activeTenants }} 活跃</span>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">全站累计充值 / 实扣点数</div>
          <div class="mt-2 text-2xl font-semibold text-primary">
            {{ data.totalRechargedPoints }} / {{ data.totalConsumedPoints }}
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">近期 AI 调用失败率（近 500 次）</div>
          <div
            class="mt-2 text-2xl font-semibold"
            :class="data.recentFailRatePct > 10 ? 'text-red-500' : 'text-emerald-600'"
          >
            {{ data.recentFailRatePct }}%
          </div>
          <div class="mt-1 text-xs text-gray-400">失败 {{ data.recentCallFailed }} / 共 {{ data.recentCallTotal }} 次</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">AI 调用平均耗时</div>
          <div class="mt-2 text-2xl font-semibold">{{ data.avgLatencyMs }} ms</div>
          <div class="mt-1 text-xs text-gray-400">全站剩余可用 {{ data.totalAvailablePoints }} 点</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :xs="24" :lg="12">
        <el-card shadow="never">
          <template #header>
            <span class="font-medium">按模型维度调用与耗点统计</span>
          </template>
          <el-table v-loading="loading" :data="data.modelStats" border size="small">
            <el-table-column prop="modelKey" label="模型 Key" min-width="160" />
            <el-table-column prop="calls" label="调用次数" width="95" align="right" />
            <el-table-column prop="failed" label="失败次数" width="95" align="right" />
            <el-table-column prop="quotaPoints" label="累计扣点" width="100" align="right" />
            <template #empty>
              <el-empty description="暂无 AI 调用记录" :image-size="60" />
            </template>
          </el-table>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="never">
          <template #header>
            <span class="font-medium">近期渠道健康探测记录</span>
          </template>
          <el-table v-loading="loading" :data="data.channelHealth" border size="small">
            <el-table-column prop="channelId" label="渠道 ID" width="95" />
            <el-table-column label="健康状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'ok' ? 'success' : 'danger'" size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="latencyMs" label="延迟(ms)" width="95" align="right" />
            <el-table-column prop="message" label="探测详情" show-overflow-tooltip />
            <el-table-column prop="checkedAt" label="探测时间" width="160" />
            <template #empty>
              <el-empty description="暂无渠道健康探测记录" :image-size="60" />
            </template>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { getAdminOpsOverview, type AdminOpsOverviewVO } from '@/api/mkt/m2';

const loading = ref(false);
const data = reactive<AdminOpsOverviewVO>({
  totalTenants: 0,
  activeTenants: 0,
  totalAvailablePoints: 0,
  totalRechargedPoints: 0,
  totalConsumedPoints: 0,
  recentCallTotal: 0,
  recentCallFailed: 0,
  recentFailRatePct: 0,
  avgLatencyMs: 0,
  modelStats: [],
  channelHealth: []
});

const loadData = async () => {
  loading.value = true;
  try {
    const res = await getAdminOpsOverview();
    if (res.data) Object.assign(data, res.data);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  void loadData();
});
</script>
