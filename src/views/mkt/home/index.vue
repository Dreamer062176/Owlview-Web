<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div class="text-lg font-semibold">Owlview 营销工作台</div>
          <div class="mt-1 text-sm text-gray-500">主闭环：商品货盘 → AI 营销成片 → 直发并挂小黄车</div>
        </div>
        <div class="flex items-center gap-4">
          <div class="text-right">
            <div class="text-xs text-gray-500">当前可用额度点</div>
            <div class="text-xl font-semibold text-primary">{{ summary.availablePoints }}</div>
          </div>
          <el-button type="primary" plain @click="router.push('/mkt-settings/pay')">额度与充值</el-button>
        </div>
      </div>
    </el-card>

    <el-row :gutter="16">
      <el-col :xs="24" :md="8">
        <el-card shadow="hover" class="cursor-pointer" @click="router.push('/mkt/product')">
          <div class="text-base font-medium">1. 商品库与货盘</div>
          <div class="mt-2 text-xs text-gray-500">新建实物/团购商品、粘贴链接抓取、填写平台挂车 item_id</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="8">
        <el-card shadow="hover" class="cursor-pointer" @click="router.push('/mkt/ai-video')">
          <div class="text-base font-medium">2. AI 营销成片</div>
          <div class="mt-2 text-xs text-gray-500">对照 Pro 营销工作室四环节，从商品图一键生成脚本与带货视频</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="8">
        <el-card shadow="hover" class="cursor-pointer" @click="router.push('/mkt/publish')">
          <div class="text-base font-medium">3. 发布中心与挂小黄车</div>
          <div class="mt-2 text-xs text-gray-500">直发并挂小黄车（官方申请期间自动降级导出素材包与待挂 ID 清单）</div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { getQuotaSummary } from '@/api/mkt/quota';
import type { QuotaSummaryVO } from '@/api/mkt/types';

const router = useRouter();
const summary = reactive<QuotaSummaryVO>({
  tenantId: 0,
  availablePoints: 0,
  frozenPoints: 0,
  totalRecharged: 0,
  totalConsumed: 0
});

onMounted(async () => {
  const res = await getQuotaSummary().catch(() => null);
  if (res?.data) {
    Object.assign(summary, res.data);
  }
});
</script>
