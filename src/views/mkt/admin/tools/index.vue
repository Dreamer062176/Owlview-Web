<template>
  <div class="p-4">
    <a-card :bordered="false" title="工具箱能力与模型绑定（系统后台）">
      <template #extra>
        <a-space>
          <a-button :loading="loading" @click="loadAll">刷新</a-button>
          <a-button type="primary" @click="openEdit()">+ 新增工具</a-button>
        </a-space>
      </template>

      <a-table :columns="columns" :data-source="tools" :loading="loading" row-key="id" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'capability'">
            <a-tag :color="record.capability === 'video' ? 'orange' : 'blue'">{{ record.capability }}</a-tag>
          </template>
          <template v-else-if="column.key === 'models'">
            <a-space v-if="modelsByCapability(record.capability).length > 0" wrap :size="4">
              <a-tag v-for="m in modelsByCapability(record.capability)" :key="m.id" color="success">
                {{ m.name }} ({{ m.modelKey }})
              </a-tag>
            </a-space>
            <span v-else class="text-xs text-orange-500">暂未启用 {{ record.capability }} 模型</span>
          </template>
          <template v-else-if="column.key === 'enabled'">
            <a-switch v-model:checked="record.enabled" @change="quickSave(record)" />
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-modal
      v-model:open="dialogVisible"
      :title="form.id ? '编辑工具配置' : '新增工具'"
      :confirm-loading="saving"
      @ok="handleSave"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 17 }" class="pt-3">
        <a-form-item label="Tool Key" required>
          <a-input v-model:value="form.toolKey" :disabled="Boolean(form.id)" placeholder="如 txt2img / img2video" />
        </a-form-item>
        <a-form-item label="工具名称" required>
          <a-input v-model:value="form.name" placeholder="如 文生图 / 图生视频" />
        </a-form-item>
        <a-form-item label="能力类型">
          <a-select v-model:value="form.capability">
            <a-select-option value="image">图像生成 (image)</a-select-option>
            <a-select-option value="video">视频生成 (video)</a-select-option>
            <a-select-option value="text">文本生成 (text)</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model:value="form.sort" :min="1" :max="999" />
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model:value="form.description" :rows="3" />
        </a-form-item>
        <a-form-item label="启用状态">
          <a-switch v-model:checked="form.enabled" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, reactive, ref } from 'vue';
import { listAiModels, type AiModelVO } from '@/api/mkt/ai';
import { listAdminTools, listTools, saveAdminTool, type ToolVO } from '@/api/mkt/m2';

const columns = [
  { title: 'Tool Key', dataIndex: 'toolKey', width: 130 },
  { title: '工具名称', dataIndex: 'name', width: 140 },
  { title: '绑定能力类型', key: 'capability', width: 120 },
  { title: '当前匹配已启用模型', key: 'models' },
  { title: '说明', dataIndex: 'description', ellipsis: true },
  { title: '启用', key: 'enabled', width: 90 },
  { title: '操作', key: 'actions', width: 90 }
];

const loading = ref(false);
const saving = ref(false);
const dialogVisible = ref(false);
const tools = ref<ToolVO[]>([]);
const models = ref<AiModelVO[]>([]);

const form = reactive<Partial<ToolVO>>({
  id: undefined,
  toolKey: '',
  name: '',
  capability: 'image',
  description: '',
  enabled: true,
  sort: 10
});

const modelsByCapability = (cap: string) => models.value.filter((m) => m.enabled && m.capability === cap);

const loadAll = async () => {
  loading.value = true;
  try {
    const [toolRes, modelRes] = await Promise.all([
      listAdminTools().catch(() => listTools()),
      listAiModels().catch(() => ({ data: [] as AiModelVO[] }))
    ]);
    tools.value = toolRes.data ?? [];
    models.value = modelRes.data ?? [];
  } finally {
    loading.value = false;
  }
};

const openEdit = (row?: ToolVO) => {
  Object.assign(
    form,
    row
      ? { ...row }
      : { id: undefined, toolKey: '', name: '', capability: 'image', description: '', enabled: true, sort: 10 }
  );
  dialogVisible.value = true;
};

const quickSave = async (row: ToolVO) => {
  await saveAdminTool(row);
  message.success(`已更新 ${row.name} 状态`);
};

const handleSave = async () => {
  if (!form.toolKey?.trim() || !form.name?.trim()) {
    message.warning('请填写 Tool Key 和工具名称');
    return;
  }
  saving.value = true;
  try {
    await saveAdminTool({ ...form });
    message.success('工具配置已保存');
    dialogVisible.value = false;
    await loadAll();
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  void loadAll();
});
</script>
