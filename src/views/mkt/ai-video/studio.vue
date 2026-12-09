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
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium">素材与事实卡</span>
              <div class="flex items-center gap-2">
                <el-radio-group v-model="factsMode" size="small" @change="onFactsModeChange">
                  <el-radio-button value="form">表单</el-radio-button>
                  <el-radio-button value="json">JSON</el-radio-button>
                </el-radio-group>
                <el-button type="primary" link :loading="savingFacts" @click="handleSaveFacts">保存</el-button>
              </div>
            </div>
          </template>
          <el-image
            v-if="detail?.project.coverUrl"
            :src="detail.project.coverUrl"
            fit="cover"
            class="mb-3 h-36 w-full rounded border"
          />
          <el-form v-if="factsMode === 'form'" label-position="top" size="small" class="space-y-1">
            <el-form-item label="商品名称">
              <el-input v-model="factsForm.name" placeholder="商品核心名称" />
            </el-form-item>
            <el-form-item label="适用人群 / 场景">
              <el-input v-model="factsForm.audience" placeholder="如：通勤防晒女性 / 户外出行" />
            </el-form-item>
            <el-form-item label="核心卖点（每行一条）">
              <el-input v-model="factsForm.sellingPointsText" type="textarea" :rows="4" placeholder="每行填写一条带货卖点" />
            </el-form-item>
            <el-form-item label="行动号召 (CTA)">
              <el-input v-model="factsForm.cta" placeholder="如：点击左下角小黄车立享优惠" />
            </el-form-item>
            <el-form-item label="违禁 / 避坑词（每行一条）">
              <el-input v-model="factsForm.prohibitedText" type="textarea" :rows="2" placeholder="严禁出现的夸大词" />
            </el-form-item>
          </el-form>
          <el-input
            v-else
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
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-medium">脚本分镜与 omni 出片</span>
              <div class="flex flex-wrap items-center gap-2">
                <el-select v-model="selectedVideoModel" placeholder="选择视频模型" size="small" class="w-44">
                  <el-option v-for="m in videoModels" :key="m.modelKey" :label="m.name" :value="m.modelKey" />
                </el-select>
                <el-button
                  v-if="detail && detail.scripts.length > 1"
                  size="small"
                  type="primary"
                  plain
                  :loading="batchRendering"
                  @click="handleBatchRenderAll"
                >
                  一键全部出片
                </el-button>
                <el-button
                  v-if="completedVideos.length >= 2"
                  size="small"
                  type="success"
                  plain
                  @click="compareDialogVisible = true"
                >
                  成片对比择优 ({{ completedVideos.length }})
                </el-button>
              </div>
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
                    提交出片（{{ videoPointsPerScript }} 点）
                  </el-button>
                </div>
              </div>
              <el-input v-model="script.voice" type="textarea" :rows="3" placeholder="旁白内容" class="mb-2" />
              <el-input v-model="script.promptEdit" type="textarea" :rows="2" placeholder="手改出片提示词（选填）" />

              <!-- 出片任务进度与视频预览 -->
              <div v-if="latestTaskForScript(script.id)" class="mt-3 rounded bg-slate-50 p-3">
                <div class="mb-2 flex items-center justify-between text-xs">
                  <span>
                    出片任务 #{{ latestTaskForScript(script.id)?.id }}（{{ latestTaskForScript(script.id)?.modelKey }}）
                  </span>
                  <el-tag :type="stepTagType[latestTaskForScript(script.id)?.status ?? ''] ?? 'warning'" size="small">
                    {{ statusLabelMap[latestTaskForScript(script.id)?.status ?? ''] ?? latestTaskForScript(script.id)?.status }}
                  </el-tag>
                </div>
                <div v-if="latestTaskForScript(script.id)?.error" class="mb-2 text-xs text-red-500">
                  {{ latestTaskForScript(script.id)?.error }}
                </div>
                <div v-if="latestTaskForScript(script.id)?.outputUrl" class="space-y-2">
                  <video
                    :src="latestTaskForScript(script.id)?.outputUrl"
                    controls
                    class="max-h-64 w-full rounded border bg-black"
                  />
                  <div class="flex gap-2">
                    <el-button size="small" type="primary" @click="goPublishWithVideo(latestTaskForScript(script.id)?.outputUrl, script.title, script.voice)">
                      带此成片直发挂车
                    </el-button>
                    <el-button size="small" @click="handleShareScriptVideo(latestTaskForScript(script.id)?.outputUrl, script.title, script.voice)">
                      分享看稿链接
                    </el-button>
                    <el-button size="small" @click="openUrl(latestTaskForScript(script.id)?.outputUrl)">
                      新窗口下载/打开
                    </el-button>
                  </div>
                </div>
              </div>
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
                <el-tag :type="stepTagType[step.status] ?? 'info'" size="small">
                  {{ statusLabelMap[step.status] ?? step.status }}
                </el-tag>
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
      :default-asset-id="publishAssetId"
      :default-title="publishTitle || detail?.project.title"
      :default-body="publishBody"
      :default-video-url="publishVideoUrl"
    />

    <el-dialog v-model="compareDialogVisible" title="一品多片 · 成片横向对比择优" width="900px" destroy-on-close>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <el-card v-for="item in completedVideos" :key="item.script.id" shadow="never" class="border">
          <div class="mb-2 flex items-center justify-between">
            <div class="truncate font-medium">
              <el-tag size="small" class="mr-1">{{ item.script.angle || item.script.kind }}</el-tag>
              {{ item.script.title || `脚本 #${item.script.id}` }}
            </div>
          </div>
          <video :src="item.outputUrl" controls class="max-h-64 w-full rounded border bg-black" />
          <div class="mt-2 line-clamp-2 text-xs text-gray-500">{{ item.script.voice }}</div>
          <div class="mt-3 flex justify-end gap-2">
            <el-button size="small" @click="openUrl(item.outputUrl)">下载</el-button>
            <el-button
              size="small"
              type="primary"
              @click="compareDialogVisible = false; goPublishWithVideo(item.outputUrl, item.script.title, item.script.voice)"
            >
              选此条直发挂车
            </el-button>
          </div>
        </el-card>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { createShareReviewLink } from '@/api/mkt/m2';
import {
  getAiStudioDetail,
  getAiStudioOptions,
  quoteAiGeneration,
  renderAiScript,
  retryAiStepRun,
  updateAiProjectFacts,
  updateAiScript,
  type AiGenTaskVO,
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
const statusLabelMap: Record<string, string> = {
  pending: '排队中',
  queued: '排队中',
  running: '生成中',
  submitted: '已提交',
  polling: '渲染中',
  succeeded: '已完成',
  failed: '失败',
  skipped: '已跳过'
};

const batchRendering = ref(false);
const compareDialogVisible = ref(false);
const videoPointsPerScript = ref(20);

const refreshVideoQuote = async () => {
  try {
    const res = await quoteAiGeneration({ videoModel: selectedVideoModel.value || undefined, angleCount: 1 });
    if (res.data?.videoPointsPerScript) {
      videoPointsPerScript.value = res.data.videoPointsPerScript;
    }
  } catch {
    // keep default
  }
};

watch(selectedVideoModel, () => {
  void refreshVideoQuote();
});
const detail = ref<AiStudioDetailVO | null>(null);
const factsMode = ref<'form' | 'json'>('form');
const factsText = ref('');
const factsForm = reactive({
  name: '',
  category: '',
  audience: '',
  cta: '',
  sellingPointsText: '',
  prohibitedText: ''
});

const syncFormFromFactsText = (jsonStr: string) => {
  try {
    const obj = JSON.parse(jsonStr || '{}') as Record<string, unknown>;
    factsForm.name = String(obj.name ?? detail.value?.project.title ?? '');
    factsForm.category = String(obj.category ?? '');
    factsForm.audience = String(obj.audience ?? '');
    factsForm.cta = String(obj.cta ?? '');
    const sp = Array.isArray(obj.selling_points)
      ? obj.selling_points.map((item) => (typeof item === 'object' && item && 'text' in item ? String((item as { text: unknown }).text) : String(item)))
      : [];
    factsForm.sellingPointsText = sp.join('\n');
    const proh = Array.isArray(obj.prohibited) ? obj.prohibited.map(String) : [];
    factsForm.prohibitedText = proh.join('\n');
  } catch {
    factsForm.name = detail.value?.project.title ?? '';
  }
};

const buildFactsObjectFromForm = (): Record<string, unknown> => {
  let base: Record<string, unknown> = {};
  try {
    base = JSON.parse(factsText.value || '{}') as Record<string, unknown>;
  } catch {
    base = {};
  }
  return {
    ...base,
    name: factsForm.name.trim(),
    category: factsForm.category.trim(),
    audience: factsForm.audience.trim(),
    cta: factsForm.cta.trim(),
    selling_points: factsForm.sellingPointsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text) => ({ text })),
    prohibited: factsForm.prohibitedText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
  };
};

const onFactsModeChange = (mode: string | number | boolean | undefined) => {
  if (mode === 'json') {
    factsText.value = JSON.stringify(buildFactsObjectFromForm(), null, 2);
  } else {
    syncFormFromFactsText(factsText.value);
  }
};
const videoModels = ref<AiModelVO[]>([]);
const selectedVideoModel = ref('');
const publishDrawerVisible = ref(false);
const publishVideoUrl = ref('');
const publishAssetId = ref<number | undefined>(undefined);
const publishTitle = ref('');
const publishBody = ref('');
let pollTimer: ReturnType<typeof setInterval> | null = null;

const projectId = () => String(route.params.id ?? '');

const latestTaskForScript = (scriptId: number): AiGenTaskVO | undefined => {
  return (detail.value?.genTasks ?? []).find((t) => String(t.bizId) === String(scriptId));
};

const hasActiveWork = () => {
  const stepActive = (detail.value?.stepRuns ?? []).some((s) => s.status === 'pending' || s.status === 'running');
  const taskActive = (detail.value?.genTasks ?? []).some((t) =>
    ['pending', 'running', 'submitted', 'polling'].includes(t.status)
  );
  return stepActive || taskActive;
};

const syncPolling = () => {
  if (hasActiveWork()) {
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        void loadDetail(true);
      }, 4000);
    }
  } else if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const loadDetail = async (silent = false) => {
  if (!silent) loading.value = true;
  try {
    const [detailRes, optRes] = await Promise.all([getAiStudioDetail(projectId()), getAiStudioOptions()]);
    detail.value = detailRes.data ?? null;
    if (!silent) {
      factsText.value = detail.value?.project.factsJson ?? '{}';
      syncFormFromFactsText(factsText.value);
    }
    videoModels.value = optRes.data?.videoModels ?? [];
    if (!selectedVideoModel.value && videoModels.value.length > 0) {
      selectedVideoModel.value = videoModels.value[0].modelKey;
    }
    syncPolling();
  } finally {
    if (!silent) loading.value = false;
  }
};

const handleSaveFacts = async () => {
  savingFacts.value = true;
  try {
    const parsed =
      factsMode.value === 'form'
        ? buildFactsObjectFromForm()
        : (JSON.parse(factsText.value || '{}') as Record<string, unknown>);
    factsText.value = JSON.stringify(parsed, null, 2);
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

const completedVideos = computed(() => {
  const scripts = detail.value?.scripts ?? [];
  const list: Array<{ script: AiScriptVO; outputUrl: string }> = [];
  for (const s of scripts) {
    const task = latestTaskForScript(s.id);
    if (task?.outputUrl) {
      list.push({ script: s, outputUrl: task.outputUrl });
    }
  }
  return list;
});

const handleBatchRenderAll = async () => {
  if (!selectedVideoModel.value) {
    ElMessage.warning('请先选择视频模型');
    return;
  }
  const scripts = detail.value?.scripts ?? [];
  const pendingScripts = scripts.filter((s) => {
    const t = latestTaskForScript(s.id);
    return !t || (t.status !== 'running' && t.status !== 'queued' && t.status !== 'succeeded');
  });
  if (pendingScripts.length === 0) {
    ElMessage.info('当前所有脚本均已出片或正在渲染中');
    return;
  }
  const totalPoints = pendingScripts.length * videoPointsPerScript.value;
  try {
    await ElMessageBox.confirm(
      `即将批量提交 ${pendingScripts.length} 条脚本出片，预计冻结 ${totalPoints} 额度点（失败自动退点），确认继续？`,
      '批量出片确认',
      { confirmButtonText: '确认出片', cancelButtonText: '取消', type: 'warning' }
    );
  } catch {
    return;
  }
  batchRendering.value = true;
  try {
    for (const s of pendingScripts) {
      await renderAiScript(s.id, selectedVideoModel.value, s.promptEdit);
    }
    ElMessage.success(`已批量提交 ${pendingScripts.length} 条脚本出片任务`);
    await loadDetail();
  } finally {
    batchRendering.value = false;
  }
};

const handleRetry = async (stepRunId: number) => {
  await retryAiStepRun(stepRunId);
  ElMessage.success('已重新入队重试该环节');
  await loadDetail();
};

const assetIdForUrl = (url?: string): number | undefined =>
  detail.value?.assets?.find((a) => a.url && a.url === url)?.id;

const goPublish = () => {
  const task = (detail.value?.genTasks ?? []).find((t) => t.outputUrl);
  publishVideoUrl.value = task?.outputUrl ?? '';
  publishAssetId.value = assetIdForUrl(task?.outputUrl);
  publishTitle.value = detail.value?.project.title ?? '';
  publishBody.value = (detail.value?.scripts ?? [])[0]?.voice ?? '';
  publishDrawerVisible.value = true;
};

const goPublishWithVideo = (url?: string, title?: string, voice?: string) => {
  publishVideoUrl.value = url ?? '';
  publishAssetId.value = assetIdForUrl(url);
  publishTitle.value = title || detail.value?.project.title || '';
  publishBody.value = voice ?? '';
  publishDrawerVisible.value = true;
};

const openUrl = (url?: string) => {
  if (url) window.open(url, '_blank');
};

const handleShareScriptVideo = async (url?: string, title?: string, voice?: string) => {
  const res = await createShareReviewLink({
    title: title || detail.value?.project.title || 'AI 成片审稿',
    kind: 'video',
    mediaUrl: url ?? '',
    scriptText: voice ?? '',
    expireDays: 7
  });
  const fullUrl = `${window.location.origin}${res.data?.sharePath ?? ''}`;
  try {
    await navigator.clipboard.writeText(fullUrl);
    ElMessage.success('已生成 7 天有效免登录看稿链接并复制到剪贴板');
  } catch {
    ElMessage.info(`看稿链接：${fullUrl}`);
  }
};

onMounted(() => {
  void loadDetail();
});

onBeforeUnmount(() => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});
</script>
