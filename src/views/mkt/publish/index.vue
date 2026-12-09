<template>
  <div class="p-4">
    <a-card :bordered="false">
      <a-tabs v-model:active-key="activeView">
        <a-tab-pane key="list" tab="发布列表">
          <div class="mb-4 flex items-center justify-between">
            <a-button :loading="loading" @click="loadList">刷新</a-button>
            <a-button type="primary" @click="quickVisible = true">直发并挂小黄车</a-button>
          </div>

          <a-table
            :columns="columns"
            :data-source="rows"
            :loading="loading"
            :pagination="paginationConfig"
            row-key="id"
            @change="handleTableChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag :color="statusColor[record.status] ?? 'default'">{{ record.status }}</a-tag>
              </template>
              <template v-else-if="column.key === 'cartStatus'">
                <a-tag :color="record.cartStatus === 'attached' ? 'success' : 'warning'">
                  {{ record.cartStatus }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'actions'">
                <a-space>
                  <a-button type="link" size="small" @click="router.push(`/mkt/publish/${record.id}`)">详情</a-button>
                  <a-button type="link" size="small" @click="handleCopyCartId(record)">复制待挂ID</a-button>
                  <a-button type="link" size="small" @click="handleExport(record.id)">导出清单</a-button>
                  <a-button
                    v-if="record.status !== 'published'"
                    type="link"
                    size="small"
                    @click="handleMarkDone(record.id)"
                  >
                    标记已发
                  </a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="calendar" tab="日历排期">
          <a-calendar @select="quickVisible = true">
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

    <QuickPublishDrawer v-model:visible="quickVisible" @submitted="loadList" />
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { listCalendarPublishJobs } from '@/api/mkt/m3';
import {
  exportPublishJob,
  markPublishJobDone,
  pagePublishJobs,
  type PublishJobVO
} from '@/api/mkt/publish';
import QuickPublishDrawer from './QuickPublishDrawer.vue';

const columns = [
  { title: '任务 ID', dataIndex: 'id', width: 120 },
  { title: '投放平台', dataIndex: 'platform', width: 120 },
  { title: '发布状态', key: 'status', width: 130 },
  { title: '挂车状态', key: 'cartStatus', width: 120 },
  { title: '状态说明', dataIndex: 'error', ellipsis: true },
  { title: '创建时间', dataIndex: 'createTime', width: 170 },
  { title: '操作', key: 'actions', width: 280, fixed: 'right' as const }
];

const statusColor: Record<string, string> = {
  draft: 'default',
  ready: 'processing',
  scheduled: 'warning',
  submitting: 'processing',
  pending_review: 'warning',
  pending_api: 'warning',
  exported: 'success',
  published: 'success',
  failed: 'error'
};

const router = useRouter();
const activeView = ref<'list' | 'calendar'>('list');
const loading = ref(false);
const quickVisible = ref(false);
const rows = ref<PublishJobVO[]>([]);
const calendarJobs = ref<PublishJobVO[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 20 });

const paginationConfig = computed(() => ({
  current: query.pageNum,
  pageSize: query.pageSize,
  total: total.value,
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
  query.pageSize = pag.pageSize ?? 20;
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

onMounted(() => {
  void loadList();
});
</script>
