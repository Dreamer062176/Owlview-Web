<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">协议插件（契约 v1 / GraalJS 沙箱）</span>
          <el-button type="primary" @click="uploadVisible = true">上传 JS 插件</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="mergedRows" border>
        <el-table-column prop="pluginKey" label="Plugin Key" width="160" />
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="activeVersion" label="当前版本" width="130" />
        <el-table-column label="来源" width="120">
          <template #default="{ row }">
            <el-tag :type="row.builtin ? 'info' : 'primary'" size="small">{{ row.builtin ? '内置种子' : '自定义上传' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.enabled ? 'success' : 'info'" size="small">{{ row.enabled ? '启用' : '停用' }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="uploadVisible" title="上传协议插件源码 (.js)" width="660px">
      <div class="mb-3 flex items-center justify-between rounded bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <span>支持直接选择本地 `.js` 插件文件自动读取源码，或在下方编辑</span>
        <label class="cursor-pointer rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700">
          选择 .js 文件
          <input type="file" accept=".js,text/javascript" class="hidden" @change="handlePickJsFile" />
        </label>
      </div>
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
import { computed, onMounted, ref } from 'vue';
import { listAiPlugins, uploadAiPlugin, type AiPluginVO } from '@/api/mkt/ai';

interface PluginRow extends AiPluginVO {
  builtin?: boolean;
}

const BUILTIN_PLUGINS: PluginRow[] = [
  { id: -1, pluginKey: 'openai', name: 'OpenAI 兼容协议（内置）', activeVersion: '1.0.0', enabled: true, builtin: true },
  { id: -2, pluginKey: 'doubao-video', name: '豆包视频（内置）', activeVersion: '1.0.0', enabled: true, builtin: true },
  { id: -3, pluginKey: 'kling', name: '可灵 Kling（内置）', activeVersion: '1.0.0', enabled: true, builtin: true },
  { id: -4, pluginKey: 'hailuo', name: '海螺 Hailuo（内置）', activeVersion: '1.0.0', enabled: true, builtin: true }
];

const loading = ref(false);
const submitting = ref(false);
const uploadVisible = ref(false);
const sourceCode = ref('');
const rows = ref<AiPluginVO[]>([]);

const mergedRows = computed<PluginRow[]>(() => {
  const customKeys = new Set(rows.value.map((r) => r.pluginKey));
  return [
    ...rows.value.map((r) => ({ ...r, builtin: false })),
    ...BUILTIN_PLUGINS.filter((b) => !customKeys.has(b.pluginKey))
  ];
});

const handlePickJsFile = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  sourceCode.value = await file.text();
  ElMessage.success(`已读取 ${file.name}`);
  input.value = '';
};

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
