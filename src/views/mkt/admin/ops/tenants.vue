<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-medium text-base">租户运营管理列表</span>
          <div class="flex items-center gap-2">
            <el-input-number
              v-model="tenantIdFilter"
              :controls="false"
              placeholder="按租户 ID 搜索"
              class="w-44"
            />
            <el-button :loading="loading" @click="loadTenants">查询</el-button>
          </div>
        </div>
      </template>

      <el-table v-loading="loading" :data="rows" border>
        <el-table-column prop="tenantId" label="租户 ID" width="140" />
        <el-table-column prop="memberCount" label="成员数" width="90" align="right" />
        <el-table-column prop="aiProjectCount" label="成片项目" width="95" align="right" />
        <el-table-column prop="publishCount" label="发布任务" width="95" align="right" />
        <el-table-column prop="availablePoints" label="可用点数" width="110" align="right" />
        <el-table-column prop="frozenPoints" label="冻结中" width="95" align="right" />
        <el-table-column prop="totalRecharged" label="累计充值" width="110" align="right" />
        <el-table-column prop="totalConsumed" label="累计实扣" width="110" align="right" />
        <el-table-column prop="updateTime" label="最近活跃" width="170" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goAdjustQuota(row.tenantId)">调账 / 补额</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无租户运营数据" />
        </template>
      </el-table>

      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="query.pageNum"
          v-model:page-size="query.pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadTenants"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { pageAdminTenants, type AdminTenantOpsVO } from '@/api/mkt/m2';

const router = useRouter();
const loading = ref(false);
const tenantIdFilter = ref<number | undefined>(undefined);
const rows = ref<AdminTenantOpsVO[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 20 });

const loadTenants = async () => {
  loading.value = true;
  try {
    const res = await pageAdminTenants({
      pageNum: query.pageNum,
      pageSize: query.pageSize,
      tenantId: tenantIdFilter.value
    });
    rows.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
  } finally {
    loading.value = false;
  }
};

const goAdjustQuota = (tenantId: number) => {
  void router.push({ path: '/mkt-admin/quota', query: { tenantId: String(tenantId) } });
};

onMounted(() => {
  void loadTenants();
});
</script>
