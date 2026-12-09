<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-base">团队成员与额度上限</span>
          <div class="flex gap-2">
            <el-button type="primary" @click="handleCreateInvite('mkt_member')">生成成员邀请码</el-button>
            <el-button @click="handleCreateInvite('mkt_viewer')">生成只读访客码</el-button>
          </div>
        </div>
      </template>

      <el-alert v-if="latestInvite" type="success" show-icon class="mb-4" :title="`新邀请码：${latestInvite.code}（角色：${latestInvite.role}，7天有效）`" />

      <el-table v-loading="loading" :data="members" border>
        <el-table-column prop="userId" label="成员用户 ID" width="160" />
        <el-table-column prop="role" label="角色" width="140" />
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

const loading = ref(false);
const members = ref<TeamMemberVO[]>([]);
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

const handleCreateInvite = async (role: string) => {
  const res = await createTeamInvite(role, 10);
  latestInvite.value = res.data ?? null;
  ElMessage.success('邀请码已生成');
};

const handleSaveLimit = async (row: TeamMemberVO) => {
  await updateTeamMemberLimit(row.id, row.monthlyLimit ?? null);
  ElMessage.success('成员额度上限已更新');
};

onMounted(() => {
  void loadMembers();
});
</script>
