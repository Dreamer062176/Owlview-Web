<template>
  <el-dialog :model-value="modelValue" title="拉取这个 Key 支持的模型" width="760px" @close="close">
    <el-form label-width="96px">
      <el-form-item label="Key 来源">
        <el-radio-group v-model="keyMode">
          <el-radio value="plain">输入 API Key</el-radio>
          <el-radio value="saved" :disabled="secrets.length === 0">使用已保存的密钥</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="keyMode === 'plain'" label="API Key">
        <el-input v-model="plainSecret" type="password" show-password placeholder="只用于这一次拉取，不会写入密钥池" />
      </el-form-item>
      <el-form-item v-else label="已保存密钥">
        <el-select v-model="secretId" class="w-full" placeholder="选择密钥别名">
          <el-option v-for="item in secrets" :key="item.id" :label="item.secretName" :value="item.id" />
        </el-select>
      </el-form-item>
    </el-form>
    <p class="mb-3 text-xs leading-5 text-slate-500">
      向当前渠道的 Base URL 请求模型列表。地址末段已是 /v1、/v4、/api/v3 时只补 /models，否则补 /v1/models。可灵、海螺没有这个接口。
    </p>

    <div v-if="fetched" class="mb-2 flex items-center justify-between gap-2">
      <el-input v-model="keyword" clearable placeholder="筛选模型 ID" class="max-w-xs" />
      <div class="flex gap-2">
        <el-button size="small" @click="selectPending">全选未导入</el-button>
        <el-button size="small" @click="selectText">只选文本</el-button>
        <el-button size="small" @click="selected = []">清空</el-button>
      </div>
    </div>

    <el-table v-if="fetched" v-loading="loading" :data="filtered" border size="small" max-height="360">
      <el-table-column width="52" align="center">
        <template #default="{ row }">
          <el-checkbox
            :model-value="selected.includes(row.id)"
            :disabled="row.exists"
            @change="onCheck(row.id, $event)"
          />
        </template>
      </el-table-column>
      <el-table-column prop="id" label="上游模型 ID" min-width="220" show-overflow-tooltip />
      <el-table-column label="能力" width="130">
        <template #default="{ row }">
          <el-select v-model="row.capability" size="small" :disabled="row.exists">
            <el-option v-for="item in capabilities" :key="item" :label="item" :value="item" />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.exists" size="small" type="info">已导入</el-tag>
          <el-tag v-else size="small" type="success">可导入</el-tag>
        </template>
      </el-table-column>
      <template #empty>这个 Key 没有返回可用模型</template>
    </el-table>

    <template #footer>
      <el-button @click="close">关闭</el-button>
      <el-button :loading="loading" @click="fetchModels">获取模型</el-button>
      <el-button type="primary" :disabled="selected.length === 0" :loading="importing" @click="importSelected">
        导入所选（{{ selected.length }}）
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { computed, ref, watch } from 'vue';
import { discoverAiModels, importAiModels, type AiChannelVO, type AiSecretVO, type PulledModelVO } from '@/api/mkt/ai';

const props = defineProps<{
  modelValue: boolean;
  channel: AiChannelVO | null;
  secrets: AiSecretVO[];
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  imported: [];
}>();

const capabilities = ['text', 'image', 'video', 'audio', 'vision'] as const;
const keyMode = ref<'plain' | 'saved'>('plain');
const plainSecret = ref('');
const secretId = ref<number | undefined>(undefined);
const loading = ref(false);
const importing = ref(false);
const fetched = ref(false);
const keyword = ref('');
const rows = ref<PulledModelVO[]>([]);
const selected = ref<string[]>([]);

const filtered = computed(() => {
  const text = keyword.value.trim().toLowerCase();
  if (!text) {
    return rows.value;
  }
  return rows.value.filter((row) => row.id.toLowerCase().includes(text));
});

watch(
  () => props.modelValue,
  (open) => {
    if (!open) {
      return;
    }
    keyMode.value = 'plain';
    plainSecret.value = '';
    secretId.value = props.secrets[0]?.id;
    fetched.value = false;
    keyword.value = '';
    rows.value = [];
    selected.value = [];
  }
);

const close = () => emit('update:modelValue', false);

const onCheck = (id: string, value: string | number | boolean) => {
  toggle(id, Boolean(value));
};

const toggle = (id: string, checked: boolean) => {
  if (checked) {
    if (!selected.value.includes(id)) {
      selected.value = [...selected.value, id];
    }
    return;
  }
  selected.value = selected.value.filter((item) => item !== id);
};

const selectPending = () => {
  selected.value = rows.value.filter((row) => !row.exists).map((row) => row.id);
};

const selectText = () => {
  selected.value = rows.value.filter((row) => !row.exists && row.capability === 'text').map((row) => row.id);
};

const fetchModels = async () => {
  if (!props.channel) {
    return;
  }
  if (keyMode.value === 'plain' && !plainSecret.value.trim()) {
    ElMessage.warning('请输入 API Key');
    return;
  }
  if (keyMode.value === 'saved' && secretId.value == null) {
    ElMessage.warning('请选择已保存的密钥');
    return;
  }
  loading.value = true;
  try {
    const res = await discoverAiModels(props.channel.id, {
      plainSecret: keyMode.value === 'plain' ? plainSecret.value.trim() : undefined,
      secretId: keyMode.value === 'saved' ? secretId.value : undefined
    });
    rows.value = res.data?.models ?? [];
    fetched.value = true;
    const pendingText = rows.value.filter((row) => !row.exists && row.capability === 'text');
    selected.value = (pendingText.length > 0 ? pendingText : rows.value.filter((row) => !row.exists)).map((row) => row.id);
    ElMessage.success(`拉到 ${res.data?.total ?? rows.value.length} 个模型`);
  } finally {
    loading.value = false;
  }
};

const importSelected = async () => {
  if (!props.channel || selected.value.length === 0) {
    return;
  }
  const picked = new Set(selected.value);
  const items = rows.value
    .filter((row) => picked.has(row.id) && !row.exists)
    .map((row) => ({ upstreamModel: row.id, name: row.id, capability: row.capability }));
  if (items.length === 0) {
    ElMessage.warning('所选模型都已导入');
    return;
  }
  importing.value = true;
  try {
    const res = await importAiModels(props.channel.id, items);
    ElMessage.success(`已导入 ${res.data?.created ?? 0} 个，跳过 ${res.data?.skipped ?? 0} 个。模型默认未启用。`);
    emit('imported');
    close();
  } finally {
    importing.value = false;
  }
};
</script>
