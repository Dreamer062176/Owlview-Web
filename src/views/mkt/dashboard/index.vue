<template>
  <div class="p-4 space-y-4">
    <el-row :gutter="16">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">AI 成片项目</div>
          <div class="mt-2 text-2xl font-semibold">{{ overview.aiProjectCount }}</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">模板成片任务</div>
          <div class="mt-2 text-2xl font-semibold">{{ overview.renderJobCount }}</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">累计发布 / 已发</div>
          <div class="mt-2 text-2xl font-semibold">{{ overview.totalPublishCount }} / {{ overview.publishedCount }}</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">挂车成功 / 实扣点数</div>
          <div class="mt-2 text-2xl font-semibold">{{ overview.cartAttachedCount }} / {{ overview.totalConsumedPoints }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">投放效果回流（播放 / 购物车点击 / GMV）</span>
          <el-tag type="warning" size="small">{{ overview.insightsAvailable ? '已接通' : overview.insightsReason }}</el-tag>
        </div>
      </template>
      <el-row v-if="overview.insightsAvailable" :gutter="16">
        <el-col :xs="24" :md="8">
          <div class="text-xs text-gray-500">累计播放量</div>
          <div class="mt-1 text-2xl font-semibold text-primary">{{ overview.totalPlays }}</div>
        </el-col>
        <el-col :xs="24" :md="8">
          <div class="text-xs text-gray-500">累计小黄车点击</div>
          <div class="mt-1 text-2xl font-semibold text-success">{{ overview.totalCartClicks }}</div>
        </el-col>
        <el-col :xs="24" :md="8">
          <div class="text-xs text-gray-500">累计回流 GMV</div>
          <div class="mt-1 text-2xl font-semibold text-orange-600">
            ¥{{ (overview.totalGmvFen / 100).toFixed(2) }}
          </div>
        </el-col>
      </el-row>
      <el-empty
        v-else
        description="官方效果回流接口申请中（M4 接通后自动回流播放量、完播率、小黄车点击与 GMV 至商品和看板）"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue';
import { getDashboardOverview, type DashboardOverviewVO } from '@/api/mkt/m3';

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

onMounted(async () => {
  const res = await getDashboardOverview().catch(() => null);
  if (res?.data) {
    Object.assign(overview, res.data);
  }
});
</script>
