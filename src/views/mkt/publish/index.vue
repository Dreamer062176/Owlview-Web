<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <el-tabs v-model="activeView">
        <el-tab-pane label="发布列表" name="list">
          <div class="mb-4 flex items-center justify-between">
            <el-button :loading="loading" @click="loadList">刷新</el-button>
            <el-button type="primary" @click="quickVisible = true">直发并挂小黄车</el-button>
          </div>

          <el-table v-loading="loading" :data="rows" border>
            <el-table-column prop="id" label="任务 ID" width="120" />
            <el-table-column prop="platform" label="投放平台" width="120" />
            <el-table-column prop="status" label="发布状态" width="140">
              <template #default="{ row }">
                <el-tag :type="statusTagType[row.status] ?? 'info'" size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="cartStatus" label="挂车状态" width="120">
              <template #default="{ row }">
                <el-tag :type="row.cartStatus === 'attached' ? 'success' : 'warning'" size="small">
                  {{ row.cartStatus }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="error" label="状态说明" min-width="180" show-overflow-tooltip />
            <el-table-column prop="createTime" label="创建时间" width="170" />
            <el-table-column label="操作" width="240" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="router.push(`/mkt/publish/${row.id}`)">详情</el-button>
                <el-button link type="primary" @click="handleExport(row.id)">导出清单</el-button>
                <el-button
                  v-if="row.status !== 'published'"
                  link
                  type="success"
                  @click="handleMarkDone(row.id)"
                >
                  标记已发
                </el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无发布任务，请先在 AI 成片中生成视频或点击右上角直发并挂小黄车" />
            </template>
          </el-table>

          <div class="mt-4 flex justify-end">
            <el-pagination
              v-model:current-page="query.pageNum"
              v-model:page-size="query.pageSize"
              :total="total"
              layout="total, prev, pager, next"
              @current-change="loadList"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane label="日历排期" name="calendar">
          <el-calendar>
            <template #date-cell="{ data }">
              <div class="text-xs">
                <div class="font-medium">{{ data.day.slice(8) }}</div>
                <div
                  v-for="item in calendarMap[data.day] ?? []"
                  :key="item.id"
                  class="mt-1 truncate rounded bg-blue-50 px-1 text-blue-700"
                  @click.stop="router.push(`/mkt/publish/${item.id}`)"
                >
                  {{ item.platform }} #{{ item.id }}
                </div>
              </div>
            </template>
          </el-calendar>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <QuickPublishDrawer v-model:visible="quickVisible" @submitted="loadList" />
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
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

const statusTagType: Record<string, 'info' | 'warning' | 'success' | 'danger'> = {
  draft: 'info',
  ready: 'info',
  scheduled: 'warning',
  submitting: 'warning',
  pending_review: 'warning',
  pending_api: 'warning',
  exported: 'success',
  published: 'success',
  failed: 'danger'
};

const router = useRouter();
const activeView = ref<'list' | 'calendar'>('list');
const loading = ref(false);
const quickVisible = ref(false);
const rows = ref<PublishJobVO[]>([]);
const calendarJobs = ref<PublishJobVO[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 20 });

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

const handleExport = async (id: number) => {
  const res = await exportPublishJob(id);
  const blob = new Blob([JSON.stringify(res.data ?? {}, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `publish-manifest-${id}.json`;
  link.click();
  URL.revokeObjectURL(url);
  ElMessage.success('导出成功');
  await loadList();
};

const handleMarkDone = async (id: number) => {
  await markPublishJobDone(id);
  ElMessage.success('已标记为已发布');
  await loadList();
};

onMounted(() => {
  void loadList();
});
</script>
