<template>
  <div class="p-4">
    <el-row :gutter="16">
      <el-col :xs="24" :md="10">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">渠道列表（左渠道）</span>
              <el-button type="primary" size="small" @click="channelDialog = true">新增渠道</el-button>
            </div>
          </template>
          <el-table v-loading="loading" :data="channels" highlight-current-row border @current-change="selectChannel">
            <el-table-column prop="name" label="渠道" />
            <el-table-column prop="pluginKey" label="插件" width="110" />
            <el-table-column label="探测" width="90" align="center">
              <template #default="{ row }">
                <el-button link type="primary" :loading="probingId === row.id" @click.stop="handleProbe(row.id)">
                  测连通
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="14">
        <el-card shadow="never" class="mb-4">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">密钥池（只写不读）{{ currentChannel ? `- ${currentChannel.name}` : '' }}</span>
              <el-button v-if="currentChannel" size="small" type="primary" plain @click="secretDialog = true">
                添加密钥
              </el-button>
            </div>
          </template>
          <el-table v-if="currentChannel" :data="secrets" border size="small">
            <el-table-column prop="secretName" label="密钥别名" />
            <el-table-column prop="weight" label="权重" width="80" />
            <el-table-column label="操作" width="90">
              <template #default="{ row }">
                <el-button link type="danger" @click="handleDeleteSecret(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="请先在左侧选择一个渠道" :image-size="60" />
        </el-card>

        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">模型列表与自主定价（启用前校验连通性）</span>
              <div v-if="currentChannel" class="flex gap-2">
                <el-button size="small" @click="pullDialog = true">拉取模型</el-button>
                <el-button size="small" type="primary" @click="openCreateModel">新增模型</el-button>
              </div>
            </div>
          </template>
          <el-table v-if="currentChannel" :data="models" border size="small">
            <el-table-column prop="name" label="名称" min-width="130" />
            <el-table-column prop="modelKey" label="Model Key" min-width="140" />
            <el-table-column prop="capability" label="能力" width="85" />
            <el-table-column label="自主定价（点数/次）" width="190" align="center">
              <template #default="{ row }">
                <div class="flex items-center justify-center gap-1.5">
                  <el-input-number v-model="row.quotaWeight" :min="1" :max="9999" size="small" class="!w-24" />
                  <el-button link type="primary" size="small" @click="handleSaveRowPrice(row)">保存</el-button>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="启用" width="75" align="center">
              <template #default="{ row }">
                <el-switch :model-value="row.enabled" @change="handleToggleModel(row, Boolean($event))" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="75" align="center">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="openEditModel(row)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="选择渠道后管理其模型" :image-size="60" />
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="channelDialog" title="新增渠道" width="480px">
      <el-form :model="channelForm" label-width="95px">
        <el-form-item label="渠道 Key"><el-input v-model="channelForm.channelKey" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="channelForm.name" /></el-form-item>
        <el-form-item label="协议插件">
          <el-select v-model="channelForm.pluginKey" class="w-full">
            <el-option label="openai（文本）" value="openai" />
            <el-option label="openai-image（图片）" value="openai-image" />
            <el-option label="doubao-image（豆包 Seedream 图片）" value="doubao-image" />
            <el-option label="doubao-video（豆包视频）" value="doubao-video" />
            <el-option label="doubao-audio（豆包语音）" value="doubao-audio" />
            <el-option label="kling（可灵视频）" value="kling" />
            <el-option label="hailuo（海螺视频）" value="hailuo" />
          </el-select>
        </el-form-item>
        <el-form-item label="Base URL"><el-input v-model="channelForm.baseUrl" placeholder="https://api.openai.com" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="channelDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitChannel">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="secretDialog" title="添加渠道密钥（只写不读）" width="440px">
      <el-form :model="secretForm" label-width="90px">
        <el-form-item label="密钥别名"><el-input v-model="secretForm.secretName" placeholder="如 key-prod-1" /></el-form-item>
        <el-form-item label="API Key"><el-input v-model="secretForm.plainSecret" type="password" show-password /></el-form-item>
        <el-form-item label="权重"><el-input-number v-model="secretForm.weight" :min="1" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="secretDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitSecret">加密保存</el-button>
      </template>
    </el-dialog>

    <ModelPullDialog v-model="pullDialog" :channel="currentChannel" :secrets="secrets" @imported="reloadCurrent" />

    <el-dialog v-model="modelDialog" :title="editingModelId ? '编辑模型与定价' : '新增模型'" width="460px">
      <el-form :model="modelForm" label-width="95px">
        <el-form-item label="Model Key"><el-input v-model="modelForm.modelKey" /></el-form-item>
        <el-form-item label="上游模型 ID"><el-input v-model="modelForm.upstreamModel" /></el-form-item>
        <el-form-item label="展示名称"><el-input v-model="modelForm.name" /></el-form-item>
        <el-form-item label="能力类型">
          <el-select v-model="modelForm.capability" class="w-full">
            <el-option label="text" value="text" />
            <el-option label="video" value="video" />
            <el-option label="image" value="image" />
            <el-option label="audio" value="audio" />
          </el-select>
        </el-form-item>
        <el-form-item label="点数权重"><el-input-number v-model="modelForm.quotaWeight" :min="1" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modelDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitModel">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import ModelPullDialog from './ModelPullDialog.vue';
import {
  addChannelSecret,
  checkAiChannelHealth,
  deleteChannelSecret,
  listAiChannels,
  listAiModels,
  listChannelSecrets,
  saveAiChannel,
  saveAiModel,
  toggleAiModel,
  type AiChannelVO,
  type AiModelVO,
  type AiSecretVO
} from '@/api/mkt/ai';

const loading = ref(false);
const submitting = ref(false);
const probingId = ref<number | null>(null);
const channels = ref<AiChannelVO[]>([]);
const currentChannel = ref<AiChannelVO | null>(null);
const secrets = ref<AiSecretVO[]>([]);
const models = ref<AiModelVO[]>([]);

const channelDialog = ref(false);
const secretDialog = ref(false);
const modelDialog = ref(false);
const pullDialog = ref(false);

const channelForm = reactive({ channelKey: '', name: '', pluginKey: 'openai', baseUrl: '' });
const secretForm = reactive({ secretName: '', plainSecret: '', weight: 1 });
const modelForm = reactive({ modelKey: '', upstreamModel: '', name: '', capability: 'text', quotaWeight: 20 });

const loadChannels = async () => {
  loading.value = true;
  try {
    const res = await listAiChannels();
    channels.value = res.data ?? [];
  } finally {
    loading.value = false;
  }
};

const selectChannel = async (ch: AiChannelVO | null) => {
  currentChannel.value = ch;
  if (!ch) {
    secrets.value = [];
    models.value = [];
    return;
  }
  const [secRes, modRes] = await Promise.all([listChannelSecrets(ch.id), listAiModels(ch.id)]);
  secrets.value = secRes.data ?? [];
  models.value = modRes.data ?? [];
};

const submitChannel = async () => {
  submitting.value = true;
  try {
    await saveAiChannel({ ...channelForm });
    ElMessage.success('渠道已保存');
    channelDialog.value = false;
    await loadChannels();
  } finally {
    submitting.value = false;
  }
};

const submitSecret = async () => {
  if (!currentChannel.value) return;
  submitting.value = true;
  try {
    await addChannelSecret({ channelId: currentChannel.value.id, ...secretForm });
    secretForm.plainSecret = '';
    ElMessage.success('密钥已加密保存');
    secretDialog.value = false;
    await selectChannel(currentChannel.value);
  } finally {
    submitting.value = false;
  }
};

const handleDeleteSecret = async (id: number) => {
  await deleteChannelSecret(id);
  ElMessage.success('已删除密钥');
  if (currentChannel.value) await selectChannel(currentChannel.value);
};

const reloadCurrent = async () => {
  if (currentChannel.value) {
    await selectChannel(currentChannel.value);
  }
};

const handleProbe = async (channelId: number) => {
  probingId.value = channelId;
  try {
    const res = await checkAiChannelHealth(channelId);
    ElMessage.info(`探测结果：${res.data?.status} (${res.data?.message})`);
  } finally {
    probingId.value = null;
  }
};

const editingModelId = ref<number | undefined>(undefined);

const openCreateModel = () => {
  editingModelId.value = undefined;
  Object.assign(modelForm, { modelKey: '', upstreamModel: '', name: '', capability: 'text', quotaWeight: 20 });
  modelDialog.value = true;
};

const openEditModel = (row: AiModelVO) => {
  editingModelId.value = row.id;
  Object.assign(modelForm, {
    modelKey: row.modelKey,
    upstreamModel: row.upstreamModel,
    name: row.name,
    capability: row.capability,
    quotaWeight: row.quotaWeight || 20
  });
  modelDialog.value = true;
};

const handleSaveRowPrice = async (row: AiModelVO) => {
  await saveAiModel({
    id: row.id,
    channelId: row.channelId,
    modelKey: row.modelKey,
    upstreamModel: row.upstreamModel,
    name: row.name,
    capability: row.capability,
    quotaWeight: Math.max(1, Number(row.quotaWeight) || 1),
    enabled: row.enabled
  });
  ElMessage.success(`已更新「${row.name}」定价为 ${row.quotaWeight} 点/次`);
};

const submitModel = async () => {
  if (!currentChannel.value) return;
  submitting.value = true;
  try {
    await saveAiModel({ id: editingModelId.value, channelId: currentChannel.value.id, ...modelForm });
    ElMessage.success('模型与定价已保存');
    modelDialog.value = false;
    await selectChannel(currentChannel.value);
  } finally {
    submitting.value = false;
  }
};

const handleToggleModel = async (row: AiModelVO, enabled: boolean) => {
  await toggleAiModel(row.id, enabled);
  row.enabled = enabled;
  ElMessage.success(enabled ? '已启用' : '已停用');
};

onMounted(() => {
  void loadChannels();
});
</script>
