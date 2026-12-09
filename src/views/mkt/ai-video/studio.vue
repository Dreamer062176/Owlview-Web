<template>
  <div class="p-4">
    <div class="mb-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <el-button @click="router.push('/mkt/ai-video')">返回列表</el-button>
        <span class="text-base font-medium">{{ detail?.project.title || '成片工作台' }}</span>
      </div>
      <div class="flex items-center gap-2">
        <el-button :loading="loading" @click="loadDetail">刷新状态</el-button>
        <el-button type="primary" @click="goPublish">直发并挂小黄车</el-button>
      </div>
    </div>

    <el-row v-loading="loading" :gutter="16">
      <!-- 左栏：素材与商品事实卡 -->
      <el-col :xs="24" :lg="7">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">素材与事实卡</span>
              <el-button type="primary" link :loading="savingFacts" @click="handleSaveFacts">保存事实卡</el-button>
            </div>
          </template>
          <el-image
            v-if="detail?.project.coverUrl"
            :src="detail.project.coverUrl"
            fit="cover"
            class="mb-3 h-40 w-full rounded border"
          />
          <el-input
            v-model="factsText"
            type="textarea"
            :rows="12"
            placeholder="marketing.facts 生成的事实卡 JSON，可手动微调保存"
          />
        </el-card>
      </el-col>

      <!-- 中栏：脚本与出片 -->
      <el-col :xs="24" :lg="11">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">脚本分镜与 omni 出片</span>
              <el-select v-model="selectedVideoModel" placeholder="选择视频模型" size="small" class="w-48">
                <el-option v-for="m in videoModels" :key="m.modelKey" :label="m.name" :value="m.modelKey" />
              </el-select>
            </div>
          </template>

          <div v-if="detail && detail.scripts.length > 0" class="space-y-4">
            <el-card v-for="script in detail.scripts" :key="script.id" shadow="never" class="border">
              <div class="mb-2 flex items-center justify-between">
                <div>
                  <el-tag size="small" class="mr-2">{{ script.kind === 'follow' ? '跟拍' : script.angle }}</el-tag>
                  <span class="font-medium">{{ script.title || `脚本 #${script.id}` }}</span>
                </div>
                <div class="flex gap-2">
                  <el-button size="small" @click="handleSaveScript(script)">保存修改</el-button>
                  <el-button size="small" type="primary" :loading="renderingId === script.id" @click="handleRender(script)">
                    提交出片
                  </el-button>
                </div>
              </div>
              <el-input v-model="script.voice" type="textarea" :rows="3" placeholder="旁白内容" class="mb-2" />
              <el-input v-model="script.promptEdit" type="textarea" :rows="2" placeholder="手改出片提示词（选填）" />
            </el-card>
          </div>
          <el-empty v-else description="等待四环节生成脚本，完成后可在此手改旁白并提交出片" />
        </el-card>
      </el-col>

      <!-- 右栏：四环节状态与单环节重试 -->
      <el-col :xs="24" :lg="6">
        <el-card shadow="never">
          <template #header>
            <span class="font-medium">四环节流水线</span>
          </template>
          <div class="space-y-3">
            <div
              v-for="step in detail?.stepRuns ?? []"
              :key="step.id"
              class="flex items-center justify-between rounded border p-2"
            >
              <div>
                <div class="text-sm font-medium">{{ stepLabelMap[step.stepKey] ?? step.stepKey }}</div>
                <div v-if="step.error" class="text-xs text-red-500">{{ step.error }}</div>
              </div>
              <div class="flex items-center gap-2">
                <el-tag :type="stepTagType[step.status] ?? 'info'" size="small">{{ step.status }}</el-tag>
                <el-button v-if="step.status === 'failed'" link type="primary" size="small" @click="handleRetry(step.id)">
                  重试
                </el-button>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <QuickPublishDrawer
      v-model:visible="publishDrawerVisible"
      :default-product-id="detail?.project.productId"
      :default-title="detail?.project.title"
    />
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  getAiStudioDetail,
  getAiStudioOptions,
  renderAiScript,
  retryAiStepRun,
  updateAiProjectFacts,
  updateAiScript,
  type AiModelVO,
  type AiScriptVO,
  type AiStudioDetailVO
} from '@/api/mkt/ai';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const stepLabelMap: Record<string, string> = {
  'marketing.facts': '1. 商品事实卡',
  'marketing.reverse': '2. 参考片拆解',
  'marketing.follow': '3. 跟拍脚本',
  'marketing.create': '4. 创意脚本'
};

const stepTagType: Record<string, 'info' | 'warning' | 'success' | 'danger'> = {
  pending: 'info',
  running: 'warning',
  succeeded: 'success',
  failed: 'danger',
  skipped: 'info'
};

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const savingFacts = ref(false);
const renderingId = ref<number | null>(null);
const detail = ref<AiStudioDetailVO | null>(null);
const factsText = ref('');
const videoModels = ref<AiModelVO[]>([]);
const selectedVideoModel = ref('');
const publishDrawerVisible = ref(false);

const projectId = () => String(route.params.id ?? '');

const loadDetail = async () => {
  loading.value = true;
  try {
    const [detailRes, optRes] = await Promise.all([getAiStudioDetail(projectId()), getAiStudioOptions()]);
    detail.value = detailRes.data ?? null;
    factsText.value = detail.value?.project.factsJson ?? '{}';
    videoModels.value = optRes.data?.videoModels ?? [];
    if (!selectedVideoModel.value && videoModels.value.length > 0) {
      selectedVideoModel.value = videoModels.value[0].modelKey;
    }
  } finally {
    loading.value = false;
  }
};

const handleSaveFacts = async () => {
  savingFacts.value = true;
  try {
    const parsed = JSON.parse(factsText.value || '{}') as Record<string, unknown>;
    await updateAiProjectFacts(projectId(), parsed);
    ElMessage.success('事实卡已保存');
  } catch {
    ElMessage.error('事实卡 JSON 格式非法');
  } finally {
    savingFacts.value = false;
  }
};

const handleSaveScript = async (script: AiScriptVO) => {
  await updateAiScript(script.id, { voice: script.voice, promptEdit: script.promptEdit });
  ElMessage.success('脚本已保存');
};

const handleRender = async (script: AiScriptVO) => {
  if (!selectedVideoModel.value) {
    ElMessage.warning('请先在后台启用视频模型并在此选择');
    return;
  }
  renderingId.value = script.id;
  try {
    await renderAiScript(script.id, selectedVideoModel.value, script.promptEdit);
    ElMessage.success('已提交出片任务并冻结对应额度点');
    await loadDetail();
  } finally {
    renderingId.value = null;
  }
};

const handleRetry = async (stepRunId: number) => {
  await retryAiStepRun(stepRunId);
  ElMessage.success('已重新入队重试该环节');
  await loadDetail();
};

const goPublish = () => {
  publishDrawerVisible.value = true;
};

onMounted(() => {
  void loadDetail();
});
</script>
