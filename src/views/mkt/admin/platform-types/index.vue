<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <div>
            <span class="font-medium text-base">平台类型管理</span>
            <span class="ml-2 text-xs text-gray-500">增改启停后即时驱动商品链接、AI 成片、文案与发布选项</span>
          </div>
          <div class="flex items-center gap-2">
            <el-button :loading="loading" @click="loadList">刷新</el-button>
            <el-button type="primary" @click="openCreate">新增平台类型</el-button>
          </div>
        </div>
      </template>

      <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon class="mb-3">
        <template #default>
          <el-button link type="primary" @click="loadList">点击重试</el-button>
        </template>
      </el-alert>

      <el-table v-loading="loading" :data="rows" border>
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column prop="platformKey" label="Key" width="130" />
        <el-table-column prop="name" label="平台名称" width="140" />
        <el-table-column prop="kind" label="分类" width="110">
          <template #default="{ row }">
            <el-tag size="small">{{ kindLabelMap[row.kind] ?? row.kind }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="aspectRatio" label="画幅" width="85" align="center" />
        <el-table-column label="挂车" width="110" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.attachCart" type="success" size="small">{{ row.cartLabel || '支持' }}</el-tag>
            <span v-else class="text-gray-400">不支持</span>
          </template>
        </el-table-column>
        <el-table-column label="发布能力" min-width="200">
          <template #default="{ row }">
            <div class="flex flex-wrap gap-1">
              <el-tag :type="row.officialPublish ? 'success' : 'info'" size="small">
                {{ row.officialPublish ? '官方直发已开' : '直发申请中' }}
              </el-tag>
              <el-tag v-if="row.shareSdk" type="warning" size="small">分享 SDK</el-tag>
              <el-tag v-if="row.exportOnly" size="small">导出降级</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="启用" width="90" align="center">
          <template #default="{ row }">
            <el-switch
              :model-value="row.enabled"
              :loading="togglingKey === row.platformKey"
              @change="handleToggle(row, Boolean($event))"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">设计</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无平台类型配置，请先新增或初始化种子数据" />
        </template>
      </el-table>
    </el-card>

    <PlatformTypeDrawer v-model:visible="drawerVisible" :initial-data="editingRow" @saved="loadList" />
  </div>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import { onMounted, ref } from 'vue';
import {
  deleteAdminPlatformType,
  listAdminPlatformTypes,
  toggleAdminPlatformType
} from '@/api/mkt/platformType';
import type { PlatformKind, PlatformTypeVO } from '@/api/mkt/types';
import PlatformTypeDrawer from './PlatformTypeDrawer.vue';

const kindLabelMap: Record<PlatformKind, string> = {
  short_video: '短视频带货',
  content: '图文内容',
  group_deal: '本地团购',
  overseas: '跨境出海'
};

const loading = ref(false);
const errorMessage = ref('');
const rows = ref<PlatformTypeVO[]>([]);
const togglingKey = ref('');
const drawerVisible = ref(false);
const editingRow = ref<PlatformTypeVO | null>(null);

const loadList = async () => {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await listAdminPlatformTypes();
    rows.value = res.data ?? [];
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '加载平台类型失败';
  } finally {
    loading.value = false;
  }
};

const openCreate = () => {
  editingRow.value = null;
  drawerVisible.value = true;
};

const openEdit = (row: PlatformTypeVO) => {
  editingRow.value = row;
  drawerVisible.value = true;
};

const handleToggle = async (row: PlatformTypeVO, enabled: boolean) => {
  togglingKey.value = row.platformKey;
  try {
    await toggleAdminPlatformType(row.platformKey, enabled);
    row.enabled = enabled;
    ElMessage.success(enabled ? '已启用' : '已停用');
  } finally {
    togglingKey.value = '';
  }
};

const handleDelete = async (row: PlatformTypeVO) => {
  await ElMessageBox.confirm(`确认删除平台类型「${row.name}」吗？已被引用的平台无法删除。`, '删除确认', {
    type: 'warning'
  });
  await deleteAdminPlatformType(row.platformKey);
  ElMessage.success('删除成功');
  await loadList();
};

onMounted(() => {
  void loadList();
});
</script>
