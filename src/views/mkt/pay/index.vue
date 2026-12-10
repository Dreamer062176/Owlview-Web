<template>
  <PageShell title="额度与充值" description="查看额度流水、选择充值套餐、维护发票抬头并申请开票。">
    <template #actions>
      <a-button :loading="loading" @click="loadAll">刷新</a-button>
    </template>

    <a-alert
      v-if="!loading && summary.availablePoints < 50"
      type="warning"
      show-icon
      :closable="false"
      message="当前可用额度点偏低（低于 50 点），建议提前充值以免影响 AI 成片与渲染任务提交"
    >
      <template #action>
        <a-button type="link" size="small" @click="activeTab = 'recharge'">立即选择套餐充值</a-button>
      </template>
    </a-alert>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="当前可用额度点" :value="summary.availablePoints" tone="accent" />
      <StatCard label="任务冻结中" :value="summary.frozenPoints" tone="warning" />
      <StatCard label="累计充值 / 调增" :value="summary.totalRecharged" />
      <StatCard label="累计实扣点数" :value="summary.totalConsumed" />
    </div>

    <SectionCard flush>
      <a-tabs v-model:activeKey="activeTab">
        <a-tab-pane key="ledger" tab="额度流水">
          <a-alert
            v-if="errorMessage"
            :message="errorMessage"
            type="error"
            show-icon
            class="mb-3"
          >
            <template #action>
              <a-button type="link" @click="loadAll">重试</a-button>
            </template>
          </a-alert>

          <a-table
            :columns="ledgerColumns"
            :data-source="ledgerRows"
            :loading="loading"
            :pagination="false"
            :scroll="{ x: 760 }"
            row-key="id"
            size="middle"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'ledgerType'">
                <a-tag :color="ledgerTagColor[record.ledgerType] ?? 'default'">
                  {{ ledgerLabelMap[record.ledgerType] ?? record.ledgerType }}
                </a-tag>
              </template>
            </template>
            <template #emptyText>
              <EmptyState compact title="暂无额度流水" description="完成成片或后台调额后，记录将在此展示" />
            </template>
          </a-table>

          <div class="mt-4 flex justify-end">
            <a-pagination
              v-model:current="query.pageNum"
              v-model:pageSize="query.pageSize"
              :total="total"
              :show-size-changer="false"
              :show-total="(t: number) => `共 ${t} 条`"
              @change="loadLedger"
            />
          </div>
        </a-tab-pane>

        <a-tab-pane key="recharge" tab="套餐充值">
          <a-alert
            v-if="!PAY_CHANNEL_READY"
            message="在线支付渠道接入中"
            type="info"
            show-icon
            :closable="false"
            class="mb-4"
            description="微信/支付宝收款通道尚未正式开通，当前请联系客服或平台管理员通过后台调额充值；套餐价格与到账点数仅供预览。"
          />

          <div class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--app-radius-card)] bg-[var(--app-fill-weak)] px-4 py-3">
            <div class="flex flex-wrap items-center gap-4 text-xs text-[var(--app-text-muted)]">
              <span>额度永久有效，支持团队成员共享</span>
              <span>生成/渲染失败 100% 自动退还冻结额度</span>
              <span>充值后支持在「订单与发票」开具企业发票</span>
            </div>
            <a-radio-group v-model:value="payProvider" size="small">
              <a-radio-button value="wechat">微信支付</a-radio-button>
              <a-radio-button value="alipay">支付宝</a-radio-button>
            </a-radio-group>
          </div>

          <div v-if="payProducts.length > 0" class="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div
              v-for="(pkg, idx) in payProducts"
              :key="pkg.id"
              class="pricing-card relative flex flex-col justify-between rounded-[var(--app-radius-card)] border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              :class="
                isRecommendedPkg(idx)
                  ? 'border-[var(--app-accent-strong)] bg-[var(--app-accent-soft)] shadow-md'
                  : 'border-[var(--app-surface-border)] bg-[var(--app-surface-bg)]'
              "
            >
              <div
                v-if="isRecommendedPkg(idx)"
                class="absolute -top-3 right-5 rounded-full bg-[var(--app-accent-strong)] px-3 py-0.5 text-xs font-medium text-white shadow-sm"
              >
                最受欢迎 · 性价比推荐
              </div>

              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-lg font-semibold text-[var(--app-text-title)]">{{ pkg.name }}</span>
                  <span
                    v-if="pkg.bonusPoints > 0"
                    class="rounded-full bg-[var(--app-warning-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-credit)]"
                  >
                    多赠 {{ Math.round((pkg.bonusPoints * 100) / Math.max(1, pkg.points)) }}%
                  </span>
                </div>

                <div class="mt-4 flex items-baseline gap-1">
                  <span class="text-base font-medium text-[var(--app-text-muted)]">¥</span>
                  <span class="text-4xl font-bold tracking-tight text-[var(--app-text-title)]">
                    {{ Math.floor(pkg.priceFen / 100) }}
                  </span>
                  <span class="text-sm font-medium text-[var(--app-text-muted)]">
                    .{{ String(pkg.priceFen % 100).padStart(2, '0') }}
                  </span>
                  <span class="ml-2 text-xs text-[var(--app-text-muted)]">
                    约 ¥{{ (pkg.priceFen / 100 / Math.max(1, pkg.points + pkg.bonusPoints)).toFixed(3) }}/点
                  </span>
                </div>

                <div class="mt-4 space-y-2 rounded-[var(--app-radius-control)] bg-[var(--app-fill-weak)] p-3.5 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="text-[var(--app-text-muted)]">总到账额度</span>
                    <span class="text-sm font-semibold text-[var(--app-accent-strong)]">
                      {{ (pkg.points + pkg.bonusPoints).toLocaleString() }} 点
                    </span>
                  </div>
                  <div class="flex items-center justify-between text-[var(--app-text-muted)]">
                    <span>基础 + 赠送</span>
                    <span>{{ pkg.points.toLocaleString() }} 点{{ pkg.bonusPoints > 0 ? ` + 赠 ${pkg.bonusPoints.toLocaleString()} 点` : '' }}</span>
                  </div>
                  <div class="flex items-center justify-between text-[var(--app-text-muted)]">
                    <span>约可生成 AI 成片</span>
                    <span class="font-medium text-[var(--app-text-title)]">
                      约 {{ Math.max(1, Math.floor((pkg.points + pkg.bonusPoints) / 20)) }} 条视频
                    </span>
                  </div>
                </div>
              </div>

              <a-button
                :type="isRecommendedPkg(idx) ? 'primary' : 'default'"
                size="large"
                class="mt-6 !h-11 !w-full !rounded-[var(--app-radius-control)] !font-medium"
                :loading="orderingId === pkg.id"
                @click="handleCreateOrder(pkg.id)"
              >
                {{ isRecommendedPkg(idx) ? '立即充值（推荐）' : '立即下单充值' }}
              </a-button>
            </div>
          </div>
          <EmptyState v-else title="暂无上架充值套餐" description="请联系平台管理员配置可售套餐" />
        </a-tab-pane>

        <a-tab-pane key="orders" tab="订单与发票">
          <ToolbarRow>
            <span class="text-xs text-[var(--app-text-muted)]">
              已支付订单支持申请增值税普通/专用发票；请先维护常用发票抬头信息。
            </span>
            <template #right>
              <a-button size="small" @click="invoiceDialogVisible = true">维护发票抬头</a-button>
              <a-button size="small" :loading="ordersLoading" @click="loadOrders">刷新订单</a-button>
            </template>
          </ToolbarRow>

          <a-table
            :columns="orderColumns"
            :data-source="orderRows"
            :loading="ordersLoading"
            :pagination="false"
            :scroll="{ x: 900 }"
            row-key="id"
            size="middle"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'amount'">
                ¥{{ ((record.amountFen ?? 0) / 100).toFixed(2) }}
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="record.status === 'paid' ? 'success' : 'warning'">
                  {{ record.status === 'paid' ? '已支付' : record.status }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'invoice'">
                <a-button
                  type="link"
                  size="small"
                  :disabled="record.status !== 'paid'"
                  @click="handleRequestInvoice(record)"
                >
                  申请开票
                </a-button>
              </template>
            </template>
            <template #emptyText>
              <EmptyState compact title="暂无充值订单" description="完成充值后，订单记录将在此展示" />
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </SectionCard>

    <a-modal
      v-model:open="invoiceDialogVisible"
      title="企业发票抬头信息"
      :width="480"
      destroy-on-close
      ok-text="保存抬头"
      @ok="saveInvoiceProfile"
    >
      <a-form :model="invoiceProfile" :label-col="{ span: 7 }" :wrapper-col="{ span: 17 }" class="pt-2">
        <a-form-item label="发票类型">
          <a-radio-group v-model:value="invoiceProfile.invoiceType">
            <a-radio value="normal">增值税普通发票</a-radio>
            <a-radio value="special">增值税专用发票</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="发票抬头">
          <a-input v-model:value="invoiceProfile.title" placeholder="请输入企业全称或个人姓名" />
        </a-form-item>
        <a-form-item label="纳税人识别号">
          <a-input v-model:value="invoiceProfile.taxNo" placeholder="统一社会信用代码" />
        </a-form-item>
        <a-form-item label="接收邮箱">
          <a-input v-model:value="invoiceProfile.email" placeholder="电子发票发送邮箱" />
        </a-form-item>
      </a-form>
    </a-modal>
  </PageShell>
</template>

<script setup lang="ts">
import { message, Modal } from 'ant-design-vue';
import { onMounted, reactive, ref } from 'vue';
import EmptyState from '@/components/mkt/EmptyState.vue';
import PageShell from '@/components/mkt/PageShell.vue';
import SectionCard from '@/components/mkt/SectionCard.vue';
import StatCard from '@/components/mkt/StatCard.vue';
import ToolbarRow from '@/components/mkt/ToolbarRow.vue';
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

const ledgerTagColor: Record<QuotaLedgerType, string> = {
  hold: 'warning',
  settle: 'error',
  release: 'success',
  recharge: 'processing',
  admin_adjust: 'default'
};

const ledgerColumns = [
  { title: '时间', dataIndex: 'createTime', width: 180 },
  { title: '类型', key: 'ledgerType', width: 130 },
  { title: '变动点数', dataIndex: 'points', width: 120, align: 'right' as const },
  { title: '变动后余额', dataIndex: 'balanceAfter', width: 130, align: 'right' as const },
  { title: '业务类型', dataIndex: 'bizType', width: 130 },
  { title: '备注说明', dataIndex: 'remark', ellipsis: true }
];

const orderColumns = [
  { title: '订单号', dataIndex: 'orderNo', ellipsis: true },
  { title: '金额(元)', key: 'amount', width: 120, align: 'right' as const },
  { title: '到账点数', dataIndex: 'points', width: 110, align: 'right' as const },
  { title: '支付渠道', dataIndex: 'provider', width: 110 },
  { title: '状态', key: 'status', width: 110 },
  { title: '下单时间', dataIndex: 'createTime', width: 180 },
  { title: '发票操作', key: 'invoice', width: 130, fixed: 'right' as const }
];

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
    Modal.info({
      title: '支付渠道接入中',
      content: '在线支付渠道接入中，暂不支持自助充值。请联系客服或平台管理员通过后台调额充值，额度到账后即可正常提交生成任务。',
      okText: '知道了'
    });
    return;
  }
  orderingId.value = payProductId;
  try {
    const res = await createPayOrder(payProductId, payProvider.value);
    message.success(`已创建充值订单 ${res.data?.orderNo ?? ''}，等待支付渠道回调到账`);
    await loadOrders();
  } finally {
    orderingId.value = null;
  }
};

const saveInvoiceProfile = () => {
  localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(invoiceProfile));
  message.success('发票抬头已保存');
  invoiceDialogVisible.value = false;
};

const handleRequestInvoice = async (order: PayOrderVO) => {
  if (!invoiceProfile.title || !invoiceProfile.taxNo) {
    message.warning('请先填写并保存发票抬头与纳税人识别号');
    invoiceDialogVisible.value = true;
    return;
  }
  const summaryText = `【开票申请】订单号: ${order.orderNo} | 金额: ¥${((order.amountFen ?? 0) / 100).toFixed(2)} | 抬头: ${invoiceProfile.title} | 税号: ${invoiceProfile.taxNo} | 邮箱: ${invoiceProfile.email || '-'}`;
  try {
    await navigator.clipboard.writeText(summaryText);
    message.success('已复制开票申请单信息，请发送至财务/客服通道开具电子发票');
  } catch {
    message.info(summaryText);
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
