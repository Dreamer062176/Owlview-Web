<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">协议插件（契约 v1 / GraalJS 沙箱）</span>
          <el-button type="primary" @click="uploadVisible = true">上传 JS 插件</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="rows" border>
        <el-table-column prop="pluginKey" label="Plugin Key" width="160" />
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="activeVersion" label="当前版本" width="130" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.enabled ? 'success' : 'info'" size="small">{{ row.enabled ? '启用' : '停用' }}</el-tag>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="尚未上传自定义版本（系统已内置 openai / doubao-video / kling / hailuo 种子）" />
        </template>
      </el-table>
    </el-card>

    <el-dialog v-model="uploadVisible" title="上传协议插件源码 (.js)" width="620px">
      <el-input
        v-model="sourceCode"
        type="textarea"
        :rows="12"
        placeholder="粘贴符合 Owlview 契约 v1 的 module.exports = { meta, buildSubmitRequest, ... } 源码"
      />
      <template #footer>
        <el-button @click="uploadVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleUpload">校验并发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import { listAiPlugins, uploadAiPlugin, type AiPluginVO } from '@/api/mkt/ai';

const loading = ref(false);
const submitting = ref(false);
const uploadVisible = ref(false);
const sourceCode = ref('');
const rows = ref<AiPluginVO[]>([]);

const loadList = async () => {
  loading.value = true;
  try {
    const res = await listAiPlugins();
    rows.value = res.data ?? [];
  } finally {
    loading.value = false;
  }
};

const handleUpload = async () => {
  if (!sourceCode.value.trim()) {
    ElMessage.warning('请粘贴插件 JS 源码');
    return;
  }
  submitting.value = true;
  try {
    await uploadAiPlugin(sourceCode.value);
    ElMessage.success('插件已通过 GraalJS 沙箱校验并入库');
    sourceCode.value = '';
    uploadVisible.value = false;
    await loadList();
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  void loadList();
});
</script>
