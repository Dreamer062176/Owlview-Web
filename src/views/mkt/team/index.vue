<template>
  <PageShell
    title="团队"
    description="管理团队成员角色、生成邀请码、配置月度消耗上限，并查看成员用量明细。"
  >
    <SectionCard flush>
      <a-tabs v-model:activeKey="activeTab">
        <a-tab-pane key="members" tab="团队成员与额度上限">
          <ToolbarRow>
            <span class="text-sm text-[var(--app-text-muted)]">管理团队成员角色、生成邀请码及配置月度消耗上限</span>
            <template #right>
              <a-button type="primary" @click="handleCreateInvite('mkt_member')">生成成员邀请码</a-button>
              <a-button @click="handleCreateInvite('mkt_viewer')">生成只读访客码</a-button>
            </template>
          </ToolbarRow>

          <a-alert
            v-if="latestInvite"
            type="success"
            show-icon
            class="mb-4"
            :message="`新邀请码：${latestInvite.code}`"
            :description="`角色：${roleLabelMap[latestInvite.role] ?? latestInvite.role}，7 天有效，最多使用 ${latestInvite.maxUses} 次`"
          >
            <template #action>
              <a-button type="link" size="small" @click="copyInviteCode(latestInvite.code)">一键复制</a-button>
            </template>
          </a-alert>

          <a-table
            :columns="memberColumns"
            :data-source="members"
            :loading="loading"
            :pagination="false"
            row-key="id"
            size="middle"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'role'">
                <a-tag :color="roleColor[record.role] ?? 'default'">
                  {{ roleLabelMap[record.role] ?? record.role }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'monthlyLimit'">
                <a-input-number v-model:value="record.monthlyLimit" :min="0" size="small" class="w-[140px]" />
              </template>
              <template v-else-if="column.key === 'actions'">
                <a-button type="link" size="small" @click="handleSaveLimit(record)">保存上限</a-button>
              </template>
            </template>
            <template #emptyText>
              <EmptyState compact title="暂无团队成员" description="生成邀请码后分享给同事即可加入" />
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="usage" tab="成员用量明细">
          <ToolbarRow>
            <span class="text-sm text-[var(--app-text-muted)]">统计月份</span>
            <a-date-picker
              v-model:value="monthKey"
              picker="month"
              value-format="YYYY-MM"
              placeholder="选择月份"
              size="small"
              @change="loadUsage"
            />
            <template #right>
              <a-button size="small" :loading="usageLoading" @click="loadUsage">刷新用量</a-button>
            </template>
          </ToolbarRow>

          <a-table
            :columns="usageColumns"
            :data-source="usageRows"
            :loading="usageLoading"
            :pagination="false"
            :scroll="{ x: 1000 }"
            row-key="userId"
            size="middle"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'limit'">
                {{ record.monthlyLimit && record.monthlyLimit > 0 ? record.monthlyLimit : '不限' }}
              </template>
              <template v-else-if="column.key === 'progress'">
                <a-progress
                  v-if="record.monthlyLimit && record.monthlyLimit > 0"
                  :percent="Math.min(100, Math.round((record.usedPoints * 100) / record.monthlyLimit))"
                  :status="usageStatus(record)"
                  size="small"
                />
                <span v-else class="text-xs text-[var(--app-text-muted)]">未设限额</span>
              </template>
            </template>
            <template #emptyText>
              <EmptyState compact title="该月份暂无消耗记录" description="切换其他月份或邀请成员后查看" />
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </SectionCard>
  </PageShell>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, ref } from 'vue';
import EmptyState from '@/components/mkt/EmptyState.vue';
import PageShell from '@/components/mkt/PageShell.vue';
import SectionCard from '@/components/mkt/SectionCard.vue';
import ToolbarRow from '@/components/mkt/ToolbarRow.vue';
import {
  createTeamInvite,
  listTeamMembers,
  updateTeamMemberLimit,
  type InviteVO,
  type TeamMemberVO
} from '@/api/mkt/m2';
import { listQuotaMemberUsage, type QuotaMemberUsageVO } from '@/api/mkt/quota';

const roleLabelMap: Record<string, string> = {
  mkt_owner: '拥有者',
  mkt_member: '团队成员',
  mkt_viewer: '只读访客'
};

const roleColor: Record<string, string> = {
  mkt_owner: 'error',
  mkt_member: 'processing',
  mkt_viewer: 'default'
};

const memberColumns = [
  { title: '成员用户 ID', dataIndex: 'userId', width: 170 },
  { title: '角色', key: 'role', width: 140 },
  { title: '月度额度上限（点）', key: 'monthlyLimit', width: 220 },
  { title: '操作', key: 'actions', width: 130 }
];

const usageColumns = [
  { title: '成员用户 ID', dataIndex: 'userId', width: 160 },
  { title: '统计月份', dataIndex: 'monthKey', width: 130 },
  { title: '本月已用点数', dataIndex: 'usedPoints', width: 150 },
  { title: '月度限额', key: 'limit', width: 130 },
  { title: '额度使用进度', key: 'progress', width: 240 },
  { title: '最近消耗时间', dataIndex: 'updateTime', width: 180 }
];

const now = new Date();
const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

const activeTab = ref<'members' | 'usage'>('members');
const loading = ref(false);
const usageLoading = ref(false);
const monthKey = ref<string>(defaultMonth);
const members = ref<TeamMemberVO[]>([]);
const usageRows = ref<QuotaMemberUsageVO[]>([]);
const latestInvite = ref<InviteVO | null>(null);

const usageStatus = (row: QuotaMemberUsageVO) => {
  if (row.usedPoints >= row.monthlyLimit) return 'exception';
  return row.usedPoints >= row.monthlyLimit * 0.8 ? 'normal' : 'success';
};

const loadMembers = async () => {
  loading.value = true;
  try {
    const res = await listTeamMembers();
    members.value = res.data ?? [];
  } finally {
    loading.value = false;
  }
};

const loadUsage = async () => {
  usageLoading.value = true;
  try {
    const res = await listQuotaMemberUsage(monthKey.value || undefined);
    usageRows.value = res.data ?? [];
  } finally {
    usageLoading.value = false;
  }
};

const handleCreateInvite = async (role: string) => {
  const res = await createTeamInvite(role, 10);
  latestInvite.value = res.data ?? null;
  message.success('邀请码已生成');
};

const copyInviteCode = async (code: string) => {
  try {
    await navigator.clipboard.writeText(code);
    message.success(`已复制邀请码：${code}`);
  } catch {
    message.info(code);
  }
};

const handleSaveLimit = async (row: TeamMemberVO) => {
  await updateTeamMemberLimit(row.id, row.monthlyLimit ?? null);
  message.success('成员额度上限已更新');
};

onMounted(() => {
  void Promise.all([loadMembers(), loadUsage()]);
});
</script>
