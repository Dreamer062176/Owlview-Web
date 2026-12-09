<template>
  <div class="p-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">AI 供应商调用日志（全量脱敏，零密钥明文）</span>
          <el-button :loading="loading" @click="loadLogs">刷新</el-button>
        </div>
      </template>
      <el-table v-loading="loading" :data="rows" border>
        <el-table-column prop="createTime" label="时间" width="175" />
        <el-table-column prop="channelKey" label="渠道" width="130" />
        <el-table-column prop="secretName" label="密钥别名" width="130" />
        <el-table-column prop="modelKey" label="模型" width="160" />
        <el-table-column prop="httpStatus" label="HTTP" width="80" align="center" />
        <el-table-column prop="latencyMs" label="耗时(ms)" width="100" align="right" />
        <el-table-column prop="upstreamError" label="错误摘要" min-width="200" show-overflow-tooltip />
      </el-table>
      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="query.pageNum"
          v-model:page-size="query.pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadLogs"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { pageAiCallLogs, type AiCallLogVO } from '@/api/mkt/ai';

const loading = ref(false);
const rows = ref<AiCallLogVO[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 20 });

const loadLogs = async () => {
  loading.value = true;
  try {
    const res = await pageAiCallLogs({ pageNum: query.pageNum, pageSize: query.pageSize });
    rows.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  void loadLogs();
});
</script>
