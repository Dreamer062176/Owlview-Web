<template>
  <div class="p-4 space-y-4">
    <el-alert
      v-if="!loading && summary.availablePoints < 50"
      type="warning"
      show-icon
      :closable="false"
      title="当前可用额度点偏低（低于 50 点），建议提前充值以免影响 AI 成片与渲染任务提交"
    >
      <template #default>
        <el-button link type="primary" size="small" @click="activeTab = 'recharge'">立即选择套餐充值 →</el-button>
      </template>
    </el-alert>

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
          <el-alert
            v-if="!PAY_CHANNEL_READY"
            title="在线支付渠道接入中"
            type="info"
            show-icon
            :closable="false"
            class="mb-4"
            description="微信/支付宝收款通道尚未正式开通，当前请联系客服或平台管理员通过后台调额充值；套餐价格与到账点数仅供预览。"
          />
          <div class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/40">
            <div class="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span>✦ 额度永久有效，支持团队成员共享</span>
              <span>✦ 生成/渲染失败 100% 自动退还冻结额度</span>
              <span>✦ 充值后支持在「订单与发票」开具企业发票</span>
            </div>
            <el-radio-group v-model="payProvider" size="small">
              <el-radio-button value="wechat">微信支付</el-radio-button>
              <el-radio-button value="alipay">支付宝</el-radio-button>
            </el-radio-group>
          </div>

          <div v-if="payProducts.length > 0" class="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div
              v-for="(pkg, idx) in payProducts"
              :key="pkg.id"
              class="pricing-card relative flex flex-col justify-between rounded-2xl border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              :class="
                isRecommendedPkg(idx)
                  ? 'border-[#1677ff] bg-gradient-to-b from-blue-50/70 via-white to-white shadow-md dark:from-blue-950/30 dark:via-slate-900 dark:to-slate-900'
                  : 'border-slate-200/90 bg-white dark:border-slate-700/80 dark:bg-slate-900/60'
              "
            >
              <div
                v-if="isRecommendedPkg(idx)"
                class="absolute -top-3 right-5 rounded-full bg-gradient-to-r from-[#1677ff] to-[#4096ff] px-3 py-0.5 text-xs font-medium text-white shadow-sm"
              >
                最受欢迎 · 性价比推荐
              </div>

              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-lg font-semibold text-slate-900 dark:text-slate-100">{{ pkg.name }}</span>
                  <span
                    v-if="pkg.bonusPoints > 0"
                    class="rounded-full bg-amber-500/12 px-2.5 py-0.5 text-xs font-medium text-amber-600"
                  >
                    多赠 {{ Math.round((pkg.bonusPoints * 100) / Math.max(1, pkg.points)) }}%
                  </span>
                </div>

                <div class="mt-4 flex items-baseline gap-1">
                  <span class="text-base font-medium text-slate-500">¥</span>
                  <span class="text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {{ Math.floor(pkg.priceFen / 100) }}
                  </span>
                  <span class="text-sm font-medium text-slate-400">
                    .{{ String(pkg.priceFen % 100).padStart(2, '0') }}
                  </span>
                  <span class="ml-2 text-xs text-slate-400">
                    约 ¥{{ (pkg.priceFen / 100 / Math.max(1, pkg.points + pkg.bonusPoints)).toFixed(3) }}/点
                  </span>
                </div>

                <div class="mt-4 rounded-xl bg-slate-50/90 p-3.5 text-xs dark:bg-slate-800/50 space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-slate-500">总到账额度</span>
                    <span class="text-sm font-semibold text-[#1677ff]">
                      {{ (pkg.points + pkg.bonusPoints).toLocaleString() }} 点
                    </span>
                  </div>
                  <div class="flex items-center justify-between text-slate-500">
                    <span>基础 + 赠送</span>
                    <span>{{ pkg.points.toLocaleString() }} 点{{ pkg.bonusPoints > 0 ? ` + 赠 ${pkg.bonusPoints.toLocaleString()} 点` : '' }}</span>
                  </div>
                  <div class="flex items-center justify-between text-slate-500">
                    <span>约可生成 AI 成片</span>
                    <span class="font-medium text-slate-700 dark:text-slate-200">
                      约 {{ Math.max(1, Math.floor((pkg.points + pkg.bonusPoints) / 20)) }} 条视频
                    </span>
                  </div>
                </div>
              </div>

              <el-button
                :type="isRecommendedPkg(idx) ? 'primary' : 'default'"
                size="large"
                class="mt-6 !h-11 !w-full !rounded-xl !font-medium"
                :loading="orderingId === pkg.id"
                @click="handleCreateOrder(pkg.id)"
              >
                {{ isRecommendedPkg(idx) ? '立即充值（推荐）' : '立即下单充值' }}
              </el-button>
            </div>
          </div>
          <el-empty v-else description="暂无上架充值套餐，请联系平台管理员配置" />
        </el-tab-pane>

        <el-tab-pane label="订单与发票" name="orders">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs text-gray-500">
              已支付订单支持申请增值税普通/专用发票；请先维护常用发票抬头信息。
            </div>
            <div class="flex gap-2">
              <el-button size="small" @click="invoiceDialogVisible = true">维护发票抬头</el-button>
              <el-button size="small" :loading="ordersLoading" @click="loadOrders">刷新订单</el-button>
            </div>
          </div>

          <el-table v-loading="ordersLoading" :data="orderRows" border>
            <el-table-column prop="orderNo" label="订单号" min-width="200" />
            <el-table-column label="金额(元)" width="110" align="right">
              <template #default="{ row }">¥{{ ((row.amountFen ?? 0) / 100).toFixed(2) }}</template>
            </el-table-column>
            <el-table-column prop="points" label="到账点数" width="100" align="right" />
            <el-table-column prop="provider" label="支付渠道" width="100" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'paid' ? 'success' : 'warning'" size="small">
                  {{ row.status === 'paid' ? '已支付' : row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="createTime" label="下单时间" width="175" />
            <el-table-column label="发票操作" width="130" fixed="right">
              <template #default="{ row }">
                <el-button
                  link
                  type="primary"
                  size="small"
                  :disabled="row.status !== 'paid'"
                  @click="handleRequestInvoice(row)"
                >
                  申请开票
                </el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无充值订单记录" />
            </template>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="invoiceDialogVisible" title="企业发票抬头信息" width="480px" destroy-on-close>
      <el-form :model="invoiceProfile" label-width="100px">
        <el-form-item label="发票类型">
          <el-radio-group v-model="invoiceProfile.invoiceType">
            <el-radio value="normal">增值税普通发票</el-radio>
            <el-radio value="special">增值税专用发票</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="发票抬头">
          <el-input v-model="invoiceProfile.title" placeholder="请输入企业全称或个人姓名" />
        </el-form-item>
        <el-form-item label="纳税人识别号">
          <el-input v-model="invoiceProfile.taxNo" placeholder="统一社会信用代码" />
        </el-form-item>
        <el-form-item label="接收邮箱">
          <el-input v-model="invoiceProfile.email" placeholder="电子发票发送邮箱" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="invoiceDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveInvoiceProfile">保存抬头</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import {
  createPayOrder,
  listPayProducts,
  pageMyPayOrders,
  type PayOrderVO,
  type PayProductVO
} from '@/api/mkt/m2';
import { getQuotaSummary, pageQuotaLedger } from '@/api/mkt/quota';
import type { QuotaLedgerType, QuotaLedgerVO, QuotaSummaryVO } from '@/api/mkt/types';

const INVOICE_STORAGE_KEY = 'mkt_invoice_profile_v1';

// 支付渠道预留开关：正式接入微信/支付宝收款后置为 true，恢复建单与支付唤起
const PAY_CHANNEL_READY = false;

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

const activeTab = ref<'ledger' | 'recharge' | 'orders'>('ledger');
const loading = ref(false);
const ordersLoading = ref(false);
const errorMessage = ref('');
const total = ref(0);
const ledgerRows = ref<QuotaLedgerVO[]>([]);
const payProducts = ref<PayProductVO[]>([]);
const orderRows = ref<PayOrderVO[]>([]);
const orderingId = ref<number | null>(null);
const payProvider = ref<'wechat' | 'alipay'>('wechat');
const invoiceDialogVisible = ref(false);
const query = reactive({ pageNum: 1, pageSize: 20 });

const isRecommendedPkg = (idx: number) => {
  if (payProducts.value.length >= 3) return idx === 1;
  return idx === 0;
};

const invoiceProfile = reactive({
  invoiceType: 'normal',
  title: '',
  taxNo: '',
  email: ''
});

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

const loadOrders = async () => {
  ordersLoading.value = true;
  try {
    const res = await pageMyPayOrders({ pageNum: 1, pageSize: 50 });
    orderRows.value = res.data?.rows ?? [];
  } finally {
    ordersLoading.value = false;
  }
};

const loadAll = async () => {
  loading.value = true;
  errorMessage.value = '';
  try {
    const [summaryRes, prodRes] = await Promise.all([
      getQuotaSummary(),
      listPayProducts(),
      loadLedger(),
      loadOrders()
    ]);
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
  if (!PAY_CHANNEL_READY) {
    await ElMessageBox.alert(
      '在线支付渠道接入中，暂不支持自助充值。请联系客服或平台管理员通过后台调额充值，额度到账后即可正常提交生成任务。',
      '支付渠道接入中',
      { confirmButtonText: '知道了', type: 'info' }
    );
    return;
  }
  orderingId.value = payProductId;
  try {
    const res = await createPayOrder(payProductId, payProvider.value);
    ElMessage.success(`已创建充值订单 ${res.data?.orderNo ?? ''}，等待支付渠道回调到账`);
    await loadOrders();
  } finally {
    orderingId.value = null;
  }
};

const saveInvoiceProfile = () => {
  localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(invoiceProfile));
  ElMessage.success('发票抬头已保存');
  invoiceDialogVisible.value = false;
};

const handleRequestInvoice = async (order: PayOrderVO) => {
  if (!invoiceProfile.title || !invoiceProfile.taxNo) {
    ElMessage.warning('请先填写并保存发票抬头与纳税人识别号');
    invoiceDialogVisible.value = true;
    return;
  }
  const summaryText = `【开票申请】订单号: ${order.orderNo} | 金额: ¥${((order.amountFen ?? 0) / 100).toFixed(2)} | 抬头: ${invoiceProfile.title} | 税号: ${invoiceProfile.taxNo} | 邮箱: ${invoiceProfile.email || '-'}`;
  try {
    await navigator.clipboard.writeText(summaryText);
    ElMessage.success('已复制开票申请单信息，请发送至财务/客服通道开具电子发票');
  } catch {
    ElMessage.info(summaryText);
  }
};

onMounted(() => {
  try {
    const cached = localStorage.getItem(INVOICE_STORAGE_KEY);
    if (cached) Object.assign(invoiceProfile, JSON.parse(cached));
  } catch {
    // ignore
  }
  void loadAll();
});
</script>
