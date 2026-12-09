<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="团队成员与额度上限" name="members">
          <div class="mb-4 flex items-center justify-between">
            <span class="text-sm text-gray-500">管理团队成员角色、生成邀请码及配置月度消耗上限</span>
            <div class="flex gap-2">
              <el-button type="primary" @click="handleCreateInvite('mkt_member')">生成成员邀请码</el-button>
              <el-button @click="handleCreateInvite('mkt_viewer')">生成只读访客码</el-button>
            </div>
          </div>

          <el-alert
            v-if="latestInvite"
            type="success"
            show-icon
            class="mb-4"
            :title="`新邀请码：${latestInvite.code}（角色：${roleLabelMap[latestInvite.role] ?? latestInvite.role}，7天有效，最多使用 ${latestInvite.maxUses} 次）`"
          >
            <template #default>
              <el-button link type="primary" size="small" @click="copyInviteCode(latestInvite.code)">一键复制邀请码</el-button>
            </template>
          </el-alert>

          <el-table v-loading="loading" :data="members" border>
            <el-table-column prop="userId" label="成员用户 ID" width="160" />
            <el-table-column prop="role" label="角色" width="140">
              <template #default="{ row }">
                <el-tag :type="row.role === 'mkt_owner' ? 'danger' : row.role === 'mkt_viewer' ? 'info' : 'primary'" size="small">
                  {{ roleLabelMap[row.role] ?? row.role }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="月度额度上限（点）" width="220">
              <template #default="{ row }">
                <el-input-number v-model="row.monthlyLimit" :min="0" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-button link type="primary" @click="handleSaveLimit(row)">保存上限</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="成员用量明细" name="usage">
          <div class="mb-4 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="text-sm text-gray-600">统计月份：</span>
              <el-date-picker
                v-model="monthKey"
                type="month"
                value-format="YYYY-MM"
                placeholder="选择月份"
                size="small"
                @change="loadUsage"
              />
            </div>
            <el-button size="small" :loading="usageLoading" @click="loadUsage">刷新用量</el-button>
          </div>

          <el-table v-loading="usageLoading" :data="usageRows" border>
            <el-table-column prop="userId" label="成员用户 ID" width="150" />
            <el-table-column prop="monthKey" label="统计月份" width="120" />
            <el-table-column prop="usedPoints" label="本月已用点数" width="140" align="right" />
            <el-table-column label="月度限额" width="130" align="right">
              <template #default="{ row }">
                {{ row.monthlyLimit && row.monthlyLimit > 0 ? row.monthlyLimit : '不限' }}
              </template>
            </el-table-column>
            <el-table-column label="额度使用进度" min-width="220">
              <template #default="{ row }">
                <el-progress
                  v-if="row.monthlyLimit && row.monthlyLimit > 0"
                  :percentage="Math.min(100, Math.round((row.usedPoints * 100) / row.monthlyLimit))"
                  :status="row.usedPoints >= row.monthlyLimit ? 'exception' : row.usedPoints >= row.monthlyLimit * 0.8 ? 'warning' : 'success'"
                />
                <span v-else class="text-xs text-gray-400">未设限额</span>
              </template>
            </el-table-column>
            <el-table-column prop="updateTime" label="最近消耗时间" width="175" />
            <template #empty>
              <el-empty description="该月份暂无成员额度消耗记录" />
            </template>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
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

const now = new Date();
const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

const activeTab = ref<'members' | 'usage'>('members');
const loading = ref(false);
const usageLoading = ref(false);
const monthKey = ref(defaultMonth);
const members = ref<TeamMemberVO[]>([]);
const usageRows = ref<QuotaMemberUsageVO[]>([]);
const latestInvite = ref<InviteVO | null>(null);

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
  ElMessage.success('邀请码已生成');
};

const copyInviteCode = async (code: string) => {
  try {
    await navigator.clipboard.writeText(code);
    ElMessage.success(`已复制邀请码：${code}`);
  } catch {
    ElMessage.info(code);
  }
};

const handleSaveLimit = async (row: TeamMemberVO) => {
  await updateTeamMemberLimit(row.id, row.monthlyLimit ?? null);
  ElMessage.success('成员额度上限已更新');
};

onMounted(() => {
  void Promise.all([loadMembers(), loadUsage()]);
});
</script>
