<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-base">作品库</span>
          <div class="flex gap-2">
            <el-select v-model="kindFilter" placeholder="全部类型" clearable class="w-32" @change="loadList">
              <el-option label="视频" value="video" />
              <el-option label="图片" value="image" />
              <el-option label="文案" value="copy" />
            </el-select>
            <el-button :loading="loading" @click="loadList">刷新</el-button>
          </div>
        </div>
      </template>

      <el-table v-loading="loading" :data="rows" border>
        <el-table-column prop="id" label="ID" width="120" />
        <el-table-column prop="kind" label="类型" width="90" />
        <el-table-column prop="source" label="来源" width="100" />
        <el-table-column prop="url" label="资源地址" min-width="220" show-overflow-tooltip />
        <el-table-column prop="createTime" label="创建时间" width="170" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openPublish(row)">直发并挂小黄车</el-button>
            <el-button link type="danger" @click="handleDelete(row.id)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无作品，AI 成片/文案/工具箱产出将自动沉淀在此" />
        </template>
      </el-table>
    </el-card>

    <QuickPublishDrawer
      v-model:visible="publishVisible"
      :default-asset-id="selectedAssetId"
    />
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import { deleteAssetItem, pageAssets, type AssetVO } from '@/api/mkt/m2';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const loading = ref(false);
const kindFilter = ref('');
const rows = ref<AssetVO[]>([]);
const publishVisible = ref(false);
const selectedAssetId = ref<number | undefined>(undefined);

const loadList = async () => {
  loading.value = true;
  try {
    const res = await pageAssets({ pageNum: 1, pageSize: 20, kind: kindFilter.value || undefined });
    rows.value = res.data?.rows ?? [];
  } finally {
    loading.value = false;
  }
};

const openPublish = (row: AssetVO) => {
  selectedAssetId.value = row.id;
  publishVisible.value = true;
};

const handleDelete = async (id: number) => {
  await deleteAssetItem(id);
  ElMessage.success('已删除');
  await loadList();
};

onMounted(() => {
  void loadList();
});
</script>
