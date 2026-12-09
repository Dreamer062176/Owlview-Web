<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-base">投放平台能力与官方 OAuth 绑定</span>
          <el-button :loading="loading" @click="loadAll">刷新</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="adapters" border>
        <el-table-column prop="platformKey" label="平台" width="140" />
        <el-table-column label="官方直发" width="140" align="center">
          <template #default="{ row }">
            <el-tag :type="row.officialPublish ? 'success' : 'warning'" size="small">
              {{ row.officialPublish ? '已接通' : '官方接口申请中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="挂小黄车" width="130" align="center">
          <template #default="{ row }">
            <el-tag :type="row.attachCart ? 'success' : 'info'" size="small">
              {{ row.attachCart ? '已接通' : '申请中 / 降级' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="说明" min-width="180" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleBind(row.platformKey)">发起 OAuth 绑定</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never">
      <template #header><span class="font-medium">已授权官方账号</span></template>
      <el-table :data="accounts" border>
        <el-table-column prop="platform" label="平台" width="130" />
        <el-table-column prop="accountName" label="账号昵称" />
        <el-table-column prop="status" label="状态" width="120" />
        <el-table-column prop="expireTime" label="过期时间" width="175" />
        <el-table-column label="货盘" width="140">
          <template #default="{ row }">
            <el-button link type="primary" :loading="syncingId === row.id" @click="handleSyncShop(row.id)">
              同步小店货盘
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂未绑定官方账号（配置官方凭证并开启平台开关后可完成 OAuth 绑定）" />
        </template>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import {
  getPlatformOAuthUrl,
  listPlatformAccounts,
  listPublishAdapters,
  syncPlatformShop,
  type PlatformAccountVO
} from '@/api/mkt/publish';
import type { PublishAdapterCapabilityVO } from '@/api/mkt/types';

const loading = ref(false);
const syncingId = ref<number | null>(null);
const adapters = ref<PublishAdapterCapabilityVO[]>([]);
const accounts = ref<PlatformAccountVO[]>([]);

const loadAll = async () => {
  loading.value = true;
  try {
    const [adRes, accRes] = await Promise.all([listPublishAdapters(), listPlatformAccounts()]);
    adapters.value = adRes.data ?? [];
    accounts.value = accRes.data ?? [];
  } finally {
    loading.value = false;
  }
};

const handleBind = async (platformKey: string) => {
  const res = await getPlatformOAuthUrl(platformKey);
  if (!res.data?.available) {
    ElMessage.warning(res.data?.reason || '官方接口申请中，暂不可完成授权');
    return;
  }
  if (res.data.url) {
    window.open(res.data.url, '_blank', 'noopener,noreferrer');
  }
};

const handleSyncShop = async (accountId: number) => {
  syncingId.value = accountId;
  try {
    const res = await syncPlatformShop(accountId);
    ElMessage.success(`已同步 ${res.data?.syncedCount ?? 0} 条平台货盘商品`);
  } finally {
    syncingId.value = null;
  }
};

onMounted(() => {
  void loadAll();
});
</script>
