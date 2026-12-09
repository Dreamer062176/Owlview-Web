<template>
  <div class="p-4 space-y-4">
    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :sm="12" :md="6">
        <a-card :bordered="false">
          <a-statistic title="AI 成片项目" :value="overview.aiProjectCount" :value-style="{ color: '#1677ff' }" />
        </a-card>
      </a-col>
      <a-col :xs="24" :sm="12" :md="6">
        <a-card :bordered="false">
          <a-statistic title="模板成片任务" :value="overview.renderJobCount" :value-style="{ color: '#722ed1' }" />
        </a-card>
      </a-col>
      <a-col :xs="24" :sm="12" :md="6">
        <a-card :bordered="false">
          <a-statistic title="累计发布 / 已发" :value="`${overview.totalPublishCount} / ${overview.publishedCount}`" :value-style="{ color: '#52c41a' }" />
        </a-card>
      </a-col>
      <a-col :xs="24" :sm="12" :md="6">
        <a-card :bordered="false">
          <a-statistic title="挂车成功 / 实扣点数" :value="`${overview.cartAttachedCount} / ${overview.totalConsumedPoints}`" :value-style="{ color: '#fa8c16' }" />
        </a-card>
      </a-col>
    </a-row>

    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :lg="14">
        <a-card :bordered="false" title="内容产能与发布转化分布">
          <div ref="funnelChartRef" class="h-72 w-full" />
        </a-card>
      </a-col>
      <a-col :xs="24" :lg="10">
        <a-card :bordered="false" title="租户额度点占比（可用 vs 实扣）">
          <div ref="quotaChartRef" class="h-72 w-full" />
        </a-card>
      </a-col>
    </a-row>

    <a-card :bordered="false" title="投放效果回流（播放 / 购物车点击 / GMV）">
      <template #extra>
        <a-tag :color="overview.insightsAvailable ? 'success' : 'warning'">
          {{ overview.insightsAvailable ? '已接通' : overview.insightsReason }}
        </a-tag>
      </template>
      <a-row v-if="overview.insightsAvailable" :gutter="16">
        <a-col :xs="24" :md="8">
          <a-statistic title="累计播放量" :value="overview.totalPlays" />
        </a-col>
        <a-col :xs="24" :md="8">
          <a-statistic title="累计小黄车点击" :value="overview.totalCartClicks" />
        </a-col>
        <a-col :xs="24" :md="8">
          <a-statistic title="累计回流 GMV" :value="(overview.totalGmvFen / 100).toFixed(2)" prefix="¥" />
        </a-col>
      </a-row>
      <a-empty
        v-else
        description="官方效果回流接口申请中（M4 接通后自动回流播放量、完播率、小黄车点击与 GMV 至商品和看板）"
      />
    </a-card>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts';
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { getDashboardOverview, type DashboardOverviewVO } from '@/api/mkt/m3';

const funnelChartRef = ref<HTMLElement | null>(null);
const quotaChartRef = ref<HTMLElement | null>(null);
let funnelChart: echarts.ECharts | null = null;
let quotaChart: echarts.ECharts | null = null;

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

const renderCharts = () => {
  if (funnelChartRef.value) {
    funnelChart ??= echarts.init(funnelChartRef.value);
    funnelChart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, top: 24, bottom: 32 },
      xAxis: { type: 'category', data: ['AI 成片', '模板渲染', '发布任务', '已发布', '挂车成功'] },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          type: 'bar',
          barWidth: 32,
          itemStyle: { borderRadius: [6, 6, 0, 0], color: '#1677ff' },
          data: [
            overview.aiProjectCount,
            overview.renderJobCount,
            overview.totalPublishCount,
            overview.publishedCount,
            overview.cartAttachedCount
          ]
        }
      ]
    });
  }

  if (quotaChartRef.value) {
    quotaChart ??= echarts.init(quotaChartRef.value);
    quotaChart.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          type: 'pie',
          radius: ['46%', '68%'],
          center: ['50%', '44%'],
          label: { show: false },
          data: [
            { value: overview.availablePoints, name: '可用额度点', itemStyle: { color: '#1677ff' } },
            { value: overview.totalConsumedPoints, name: '累计实扣点', itemStyle: { color: '#fa8c16' } }
          ]
        }
      ]
    });
  }
};

const handleResize = () => {
  funnelChart?.resize();
  quotaChart?.resize();
};

onMounted(async () => {
  const res = await getDashboardOverview().catch(() => null);
  if (res?.data) Object.assign(overview, res.data);
  renderCharts();
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  funnelChart?.dispose();
  quotaChart?.dispose();
});
</script>
