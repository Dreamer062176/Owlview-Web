<template>
  <div class="p-4">
    <a-card :bordered="false">
      <a-tabs v-model:active-key="activeView">
        <a-tab-pane key="list" tab="发布列表">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <a-space wrap>
              <a-segmented v-model:value="statusGroup" :options="groupOptions" />
              <a-button :loading="loading" @click="loadList">刷新</a-button>
            </a-space>
            <a-button type="primary" @click="quickVisible = true">直发并挂小黄车</a-button>
          </div>

          <a-table
            :columns="columns"
            :data-source="filteredRows"
            :loading="loading"
            :pagination="paginationConfig"
            :scroll="{ x: 1100 }"
            row-key="id"
            @change="handleTableChange"
          >
            <template #emptyText>
              <EmptyState
                compact
                title="暂无发布任务"
                description="在 AI 成片里点「直发并挂小黄车」，任务会出现在这里"
              />
            </template>
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag :color="statusColor[record.status] ?? 'default'">
                  {{ statusLabel[record.status] ?? record.status }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'cartStatus'">
                <a-tag :color="cartColor[record.cartStatus] ?? 'default'">
                  {{ cartLabel[record.cartStatus] ?? record.cartStatus }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'actions'">
                <a-space wrap :size="4">
                  <a-button type="link" size="small" @click="router.push(`/mkt/publish/${record.id}`)">详情</a-button>
                  <a-button type="link" size="small" @click="handleCopyCartId(record)">复制ID</a-button>
                  <a-button type="link" size="small" @click="handleExport(record.id)">导出</a-button>
                  <a-button
                    v-if="record.status !== 'published'"
                    type="link"
                    size="small"
                    @click="handleMarkDone(record.id)"
                  >
                    标记已发
                  </a-button>
                  <a-button
                    v-if="record.cartStatus === 'pending' || record.cartStatus === 'failed'"
                    type="link"
                    size="small"
                    @click="handleMarkCart(record.id)"
                  >
                    标记已挂车
                  </a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="calendar" tab="日历排期">
          <a-calendar @select="handleSelectCalendarDate">
            <template #dateCellRender="{ current }">
              <div class="space-y-1 text-xs">
                <div
                  v-for="item in calendarMap[current.format('YYYY-MM-DD')] ?? []"
                  :key="item.id"
                  class="truncate rounded bg-blue-500/15 px-1.5 py-0.5 text-blue-600"
                  @click.stop="router.push(`/mkt/publish/${item.id}`)"
                >
                  {{ item.platform }} #{{ item.id }}
                </div>
              </div>
            </template>
          </a-calendar>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <QuickPublishDrawer
      v-model:visible="quickVisible"
      :default-scheduled-at="selectedScheduleAt"
      @submitted="loadList"
    />
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { listCalendarPublishJobs } from '@/api/mkt/m3';
import EmptyState from '@/components/mkt/EmptyState.vue';
import {
  exportPublishJob,
  markPublishCartAttached,
  markPublishJobDone,
  pagePublishJobs,
  type PublishJobVO
} from '@/api/mkt/publish';
import QuickPublishDrawer from './QuickPublishDrawer.vue';

const columns = [
  { title: '任务 ID', dataIndex: 'id', width: 110 },
  { title: '投放平台', dataIndex: 'platform', width: 110 },
  { title: '发布状态', key: 'status', width: 150 },
  { title: '挂车状态', key: 'cartStatus', width: 110 },
  { title: '状态说明', dataIndex: 'error', ellipsis: true },
  { title: '创建时间', dataIndex: 'createTime', width: 170 },
  { title: '操作', key: 'actions', width: 320, fixed: 'right' as const }
];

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

const statusLabel: Record<string, string> = {
  draft: '草稿',
  ready: '就绪',
  scheduled: '已排期',
  submitting: '提交中',
  pending_review: '平台审核中',
  pending_api: '待手动发布',
  exported: '已导出待发',
  published: '已发布',
  failed: '失败/驳回'
};

const cartColor: Record<string, string> = {
  none: 'default',
  pending: 'warning',
  attached: 'success',
  failed: 'error'
};

const cartLabel: Record<string, string> = {
  none: '无需挂车',
  pending: '待挂车',
  attached: '已挂车',
  failed: '挂车失败'
};

const router = useRouter();
const activeView = ref<'list' | 'calendar'>('list');
const statusGroup = ref<'all' | 'todo' | 'running' | 'done'>('all');
const loading = ref(false);
const quickVisible = ref(false);
const selectedScheduleAt = ref('');
const rows = ref<PublishJobVO[]>([]);
const calendarJobs = ref<PublishJobVO[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 50 });

const isTodo = (j: PublishJobVO) =>
  j.status === 'failed' ||
  j.status === 'pending_api' ||
  j.status === 'exported' ||
  j.cartStatus === 'failed' ||
  (j.status === 'published' && j.cartStatus === 'pending');

const isRunning = (j: PublishJobVO) =>
  !isTodo(j) && ['draft', 'ready', 'scheduled', 'submitting', 'pending_review'].includes(j.status);

const isDone = (j: PublishJobVO) => j.status === 'published' && j.cartStatus !== 'pending' && j.cartStatus !== 'failed';

const groupOptions = computed(() => [
  { label: `全部 (${rows.value.length})`, value: 'all' },
  { label: `待处理 (${rows.value.filter(isTodo).length})`, value: 'todo' },
  { label: `进行中 (${rows.value.filter(isRunning).length})`, value: 'running' },
  { label: `已完成 (${rows.value.filter(isDone).length})`, value: 'done' }
]);

const filteredRows = computed(() => {
  if (statusGroup.value === 'todo') return rows.value.filter(isTodo);
  if (statusGroup.value === 'running') return rows.value.filter(isRunning);
  if (statusGroup.value === 'done') return rows.value.filter(isDone);
  return rows.value;
});

const paginationConfig = computed(() => ({
  current: query.pageNum,
  pageSize: query.pageSize,
  total: statusGroup.value === 'all' ? total.value : filteredRows.value.length,
  showTotal: (t: number) => `共 ${t} 条`
}));

const calendarMap = computed<Record<string, PublishJobVO[]>>(() => {
  const map: Record<string, PublishJobVO[]> = {};
  for (const job of calendarJobs.value) {
    const day = (job.scheduledAt ?? '').slice(0, 10);
    if (!day) continue;
    if (!map[day]) map[day] = [];
    map[day].push(job);
  }
  return map;
});

const loadList = async () => {
  loading.value = true;
  try {
    const [res, calRes] = await Promise.all([
      pagePublishJobs({ pageNum: query.pageNum, pageSize: query.pageSize }),
      listCalendarPublishJobs()
    ]);
    rows.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
    calendarJobs.value = calRes.data ?? [];
  } finally {
    loading.value = false;
  }
};

const handleTableChange = (pag: { current?: number; pageSize?: number }) => {
  query.pageNum = pag.current ?? 1;
  query.pageSize = pag.pageSize ?? 50;
  void loadList();
};

const handleCopyCartId = async (row: PublishJobVO) => {
  try {
    const parsed = JSON.parse(row.cartJson || '{}') as { cartItemIds?: string[] };
    const text = (parsed.cartItemIds ?? []).join(',');
    if (!text) {
      message.info('该发布任务未填写待挂商品 item_id');
      return;
    }
    await navigator.clipboard.writeText(text);
    message.success(`已复制待挂 item_id：${text}`);
  } catch {
    message.warning('解析待挂商品 ID 失败');
  }
};

const handleExport = async (id: number) => {
  const res = await exportPublishJob(id);
  const blob = new Blob([JSON.stringify(res.data ?? {}, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `publish-manifest-${id}.json`;
  link.click();
  URL.revokeObjectURL(url);
  message.success('导出成功');
  await loadList();
};

const handleMarkDone = async (id: number) => {
  await markPublishJobDone(id);
  message.success('已标记为已发布');
  await loadList();
};

const handleMarkCart = async (id: number) => {
  await markPublishCartAttached(id);
  message.success('已标记为已挂车');
  await loadList();
};

const handleSelectCalendarDate = (val: { format?: (fmt: string) => string }) => {
  const day = typeof val?.format === 'function' ? val.format('YYYY-MM-DD') : '';
  selectedScheduleAt.value = day ? `${day} 18:00:00` : '';
  quickVisible.value = true;
};

onMounted(() => {
  void loadList();
});
</script>
