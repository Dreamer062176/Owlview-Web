<template>
  <div class="p-4 space-y-4">
    <el-row :gutter="16">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">当前可用额度点</div>
          <div class="mt-2 text-2xl font-semibold text-primary">{{ summary.availablePoints }}</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">任务冻结中</div>
          <div class="mt-2 text-2xl font-semibold text-warning">{{ summary.frozenPoints }}</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">累计充值 / 调增</div>
          <div class="mt-2 text-2xl font-semibold">{{ summary.totalRecharged }}</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="never">
          <div class="text-xs text-gray-500">累计实扣点数</div>
          <div class="mt-2 text-2xl font-semibold">{{ summary.totalConsumed }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="额度流水" name="ledger">
          <div class="mb-3 flex justify-end">
            <el-button :loading="loading" @click="loadAll">刷新</el-button>
          </div>

          <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon class="mb-3">
            <template #default>
              <el-button link type="primary" @click="loadAll">重试</el-button>
            </template>
          </el-alert>

          <el-table v-loading="loading" :data="ledgerRows" border>
            <el-table-column prop="createTime" label="时间" width="180" />
            <el-table-column prop="ledgerType" label="类型" width="120">
              <template #default="{ row }">
                <el-tag :type="ledgerTagType[row.ledgerType] ?? 'info'" size="small">
                  {{ ledgerLabelMap[row.ledgerType] ?? row.ledgerType }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="points" label="变动点数" width="110" align="right" />
            <el-table-column prop="balanceAfter" label="变动后余额" width="120" align="right" />
            <el-table-column prop="bizType" label="业务类型" width="120" />
            <el-table-column prop="remark" label="备注说明" min-width="200" />
            <template #empty>
              <el-empty description="暂无额度流水，完成成片或后台调额后将在此展示" />
            </template>
          </el-table>

          <div class="mt-4 flex justify-end">
            <el-pagination
              v-model:current-page="query.pageNum"
              v-model:page-size="query.pageSize"
              :total="total"
              layout="total, prev, pager, next"
              @current-change="loadLedger"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane label="套餐充值" name="recharge">
          <el-row v-if="payProducts.length > 0" :gutter="16">
            <el-col v-for="pkg in payProducts" :key="pkg.id" :xs="24" :sm="12" :md="8" class="mb-4">
              <el-card shadow="hover">
                <div class="text-base font-medium">{{ pkg.name }}</div>
                <div class="mt-2 text-2xl font-semibold text-primary">
                  ¥{{ (pkg.priceFen / 100).toFixed(2) }}
                </div>
                <div class="mt-1 text-xs text-gray-500">
                  到账 {{ pkg.points }} 点{{ pkg.bonusPoints > 0 ? ` + 赠 ${pkg.bonusPoints} 点` : '' }}
                </div>
                <el-button
                  type="primary"
                  class="mt-4 w-full"
                  :loading="orderingId === pkg.id"
                  @click="handleCreateOrder(pkg.id)"
                >
                  立即下单充值
                </el-button>
              </el-card>
            </el-col>
          </el-row>
          <el-empty v-else description="暂无上架充值套餐，请联系平台管理员配置" />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import { createPayOrder, listPayProducts, type PayProductVO } from '@/api/mkt/m2';
import { getQuotaSummary, pageQuotaLedger } from '@/api/mkt/quota';
import type { QuotaLedgerType, QuotaLedgerVO, QuotaSummaryVO } from '@/api/mkt/types';

const ledgerLabelMap: Record<QuotaLedgerType, string> = {
  hold: '任务冻结',
  settle: '成功实扣',
  release: '失败退还',
  recharge: '在线充值',
  admin_adjust: '后台调额'
};

const ledgerTagType: Record<QuotaLedgerType, 'warning' | 'danger' | 'success' | 'primary' | 'info'> = {
  hold: 'warning',
  settle: 'danger',
  release: 'success',
  recharge: 'primary',
  admin_adjust: 'info'
};

const activeTab = ref<'ledger' | 'recharge'>('ledger');
const loading = ref(false);
const errorMessage = ref('');
const total = ref(0);
const ledgerRows = ref<QuotaLedgerVO[]>([]);
const payProducts = ref<PayProductVO[]>([]);
const orderingId = ref<number | null>(null);
const query = reactive({ pageNum: 1, pageSize: 20 });

const summary = reactive<QuotaSummaryVO>({
  tenantId: 0,
  availablePoints: 0,
  frozenPoints: 0,
  totalRecharged: 0,
  totalConsumed: 0
});

const loadLedger = async () => {
  const res = await pageQuotaLedger({ pageNum: query.pageNum, pageSize: query.pageSize });
  ledgerRows.value = res.data?.rows ?? [];
  total.value = res.data?.total ?? 0;
};

const loadAll = async () => {
  loading.value = true;
  errorMessage.value = '';
  try {
    const [summaryRes, prodRes] = await Promise.all([getQuotaSummary(), listPayProducts(), loadLedger()]);
    if (summaryRes.data) {
      Object.assign(summary, summaryRes.data);
    }
    payProducts.value = prodRes.data ?? [];
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '加载额度数据失败';
  } finally {
    loading.value = false;
  }
};

const handleCreateOrder = async (payProductId: number) => {
  orderingId.value = payProductId;
  try {
    const res = await createPayOrder(payProductId, 'wechat');
    ElMessage.success(`已创建充值订单 ${res.data?.orderNo ?? ''}，等待支付渠道回调到账`);
  } finally {
    orderingId.value = null;
  }
};

onMounted(() => {
  void loadAll();
});
</script>
