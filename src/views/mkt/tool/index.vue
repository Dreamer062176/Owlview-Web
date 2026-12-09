<template>
  <div class="p-4">
    <el-row :gutter="16">
      <el-col :xs="24" :md="5">
        <el-card shadow="never">
          <template #header><span class="font-medium">工具列表</span></template>
          <div class="space-y-2">
            <el-button
              v-for="t in tools"
              :key="t.toolKey"
              :type="activeTool === t.toolKey ? 'primary' : 'default'"
              class="w-full !ml-0"
              @click="activeTool = t.toolKey"
            >
              {{ t.name }}
            </el-button>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="9">
        <el-card shadow="never">
          <template #header><span class="font-medium">生成参数（对照 Pro 面板）</span></template>
          <el-form label-position="top">
            <el-form-item label="提示词">
              <el-input v-model="prompt" type="textarea" :rows="6" placeholder="描述商品主体、场景光线与构图" />
            </el-form-item>
            <el-button type="primary" :loading="submitting" @click="handleGenerate">提交生成（冻结 15 点）</el-button>
          </el-form>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="10">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">生成记录</span>
              <el-button size="small" @click="loadRecords">刷新</el-button>
            </div>
          </template>
          <el-table :data="records" border size="small">
            <el-table-column prop="toolKey" label="工具" width="95" />
            <el-table-column prop="prompt" label="提示词" show-overflow-tooltip />
            <el-table-column prop="status" label="状态" width="95" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import {
  generateToolAsset,
  listTools,
  pageToolRecords,
  type GenAssetVO,
  type ToolVO
} from '@/api/mkt/m2';

const tools = ref<ToolVO[]>([]);
const activeTool = ref('txt2img');
const prompt = ref('');
const submitting = ref(false);
const records = ref<GenAssetVO[]>([]);

const loadRecords = async () => {
  const res = await pageToolRecords({ pageNum: 1, pageSize: 20 });
  records.value = res.data?.rows ?? [];
};

const handleGenerate = async () => {
  if (!prompt.value.trim()) {
    ElMessage.warning('请输入提示词');
    return;
  }
  submitting.value = true;
  try {
    await generateToolAsset({ toolKey: activeTool.value, prompt: prompt.value.trim() });
    ElMessage.success('已提交工具箱生成任务');
    prompt.value = '';
    await loadRecords();
  } finally {
    submitting.value = false;
  }
};

onMounted(async () => {
  const [toolRes] = await Promise.all([listTools(), loadRecords()]);
  tools.value = toolRes.data ?? [];
  if (tools.value.length > 0) {
    activeTool.value = tools.value[0].toolKey;
  }
});
</script>
