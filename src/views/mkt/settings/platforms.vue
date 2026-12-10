<template>
  <PageShell
    title="平台绑定"
    description="查看各投放平台的能力接通情况，并完成官方 OAuth 授权与小店货盘同步。"
  >
    <template #actions>
      <a-button :loading="loading" @click="loadAll">刷新</a-button>
    </template>

    <SectionCard title="投放平台能力与官方 OAuth 绑定" flush>
      <a-table
        :columns="adapterColumns"
        :data-source="adapters"
        :loading="loading"
        :pagination="false"
        row-key="platformKey"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'officialPublish'">
            <a-tag :color="record.officialPublish ? 'success' : 'warning'">
              {{ record.officialPublish ? '已接通' : '官方接口申请中' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'attachCart'">
            <a-tag :color="record.attachCart ? 'success' : 'default'">
              {{ record.attachCart ? '已接通' : '申请中 / 降级' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-button type="link" size="small" @click="handleBind(record.platformKey)">发起 OAuth 绑定</a-button>
          </template>
        </template>
        <template #emptyText>
          <EmptyState compact title="暂无平台适配器" description="后端未返回可用的投放平台能力清单" />
        </template>
      </a-table>
    </SectionCard>

    <SectionCard title="已授权官方账号" flush>
      <a-table
        :columns="accountColumns"
        :data-source="accounts"
        :pagination="false"
        row-key="id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === 'active' ? 'success' : 'default'">{{ record.status || '未知' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'shop'">
            <a-button type="link" size="small" :loading="syncingId === record.id" @click="handleSyncShop(record.id)">
              同步小店货盘
            </a-button>
          </template>
        </template>
        <template #emptyText>
          <EmptyState
            compact
            title="暂未绑定官方账号"
            description="配置官方凭证并开启平台开关后，即可完成 OAuth 绑定"
          />
        </template>
      </a-table>
    </SectionCard>
  </PageShell>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, ref } from 'vue';
import EmptyState from '@/components/mkt/EmptyState.vue';
import PageShell from '@/components/mkt/PageShell.vue';
import SectionCard from '@/components/mkt/SectionCard.vue';
import {
  getPlatformOAuthUrl,
  listPlatformAccounts,
  listPublishAdapters,
  syncPlatformShop,
  type PlatformAccountVO
} from '@/api/mkt/publish';
import type { PublishAdapterCapabilityVO } from '@/api/mkt/types';

const adapterColumns = [
  { title: '平台', dataIndex: 'platformKey', width: 140 },
  { title: '官方直发', key: 'officialPublish', width: 160 },
  { title: '挂小黄车', key: 'attachCart', width: 160 },
  { title: '说明', dataIndex: 'reason', ellipsis: true },
  { title: '操作', key: 'actions', width: 160, fixed: 'right' as const }
];

const accountColumns = [
  { title: '平台', dataIndex: 'platform', width: 130 },
  { title: '账号昵称', dataIndex: 'accountName', ellipsis: true },
  { title: '状态', key: 'status', width: 120 },
  { title: '过期时间', dataIndex: 'expireTime', width: 180 },
  { title: '货盘', key: 'shop', width: 150 }
];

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
    message.warning(res.data?.reason || '官方接口申请中，暂不可完成授权');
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
    message.success(`已同步 ${res.data?.syncedCount ?? 0} 条平台货盘商品`);
  } finally {
    syncingId.value = null;
  }
};

onMounted(() => {
  void loadAll();
});
</script>
