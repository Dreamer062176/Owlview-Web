<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header><span class="font-medium text-base">模板成片（ffmpeg 日更产能）</span></template>
      <el-form :model="form" label-width="115px" class="max-w-2xl">
        <el-form-item label="选择模板">
          <el-select v-model="form.templateId" placeholder="请选择系统或自定义模板" class="w-full">
            <el-option
              v-for="t in templates"
              :key="t.id"
              :label="`${t.name} (${t.aspect} · ${t.durationSec}s)`"
              :value="t.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="目标投放平台">
          <el-select v-model="form.platform" class="w-64">
            <el-option v-for="p in platforms" :key="p.platformKey" :label="p.name" :value="p.platformKey" />
          </el-select>
        </el-form-item>
        <el-form-item label="口播方式">
          <el-radio-group v-model="form.voiceMode">
            <el-radio value="tts">预置音色 TTS</el-radio>
            <el-radio value="upload">上传音频 ASR 对齐</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="form.voiceMode === 'tts'" label="选择音色">
          <el-select v-model="form.voiceKey" class="w-full">
            <el-option v-for="v in voices" :key="v.voiceId" :label="`${v.name} (${v.tags})`" :value="v.voiceId" />
          </el-select>
        </el-form-item>
        <el-form-item v-else label="音频 URL">
          <el-input v-model="form.audioUrl" placeholder="输入已上传口播音频 URL" />
        </el-form-item>
        <el-form-item label="片尾二维码">
          <el-switch v-model="form.includeEndQr" />
          <span v-if="form.includeEndQr && selectedPlatformQrRisk" class="ml-3 text-xs text-orange-600">
            风险提示：当前平台开启站外导流风控，建议优先挂小黄车而非片尾二维码
          </span>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">提交 ffmpeg 渲染（冻结 10 点）</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">渲染任务时间线</span>
          <el-button size="small" @click="loadJobs">刷新</el-button>
        </div>
      </template>
      <el-table :data="jobs" border>
        <el-table-column prop="id" label="任务 ID" width="120" />
        <el-table-column prop="templateId" label="模板 ID" width="120" />
        <el-table-column prop="voiceMode" label="口播方式" width="100" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column prop="createTime" label="创建时间" width="170" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { computed, onMounted, reactive, ref } from 'vue';
import {
  listTemplates,
  listVoices,
  pageRenderJobs,
  submitTemplateRender,
  type RenderJobVO,
  type TemplateVO,
  type VoiceVO
} from '@/api/mkt/m3';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import type { PlatformTypeVO } from '@/api/mkt/types';

const templates = ref<TemplateVO[]>([]);
const voices = ref<VoiceVO[]>([]);
const platforms = ref<PlatformTypeVO[]>([]);
const jobs = ref<RenderJobVO[]>([]);
const submitting = ref(false);

const form = reactive({
  templateId: undefined as number | undefined,
  platform: 'douyin',
  voiceMode: 'tts',
  voiceKey: '',
  audioUrl: '',
  includeEndQr: false
});

const selectedPlatformQrRisk = computed(() => {
  const plt = platforms.value.find((item) => item.platformKey === form.platform);
  return Boolean(plt?.qrRisk);
});

const loadJobs = async () => {
  const res = await pageRenderJobs({ pageNum: 1, pageSize: 20 });
  jobs.value = res.data?.rows ?? [];
};

const handleSubmit = async () => {
  if (!form.templateId) {
    ElMessage.warning('请先选择模板');
    return;
  }
  submitting.value = true;
  try {
    const res = await submitTemplateRender({ ...form });
    if (res.data?.qrRiskWarning) {
      ElMessage.warning(res.data.qrRiskWarning);
    } else {
      ElMessage.success('已提交模板渲染任务');
    }
    await loadJobs();
  } finally {
    submitting.value = false;
  }
};

onMounted(async () => {
  const [tRes, vRes, pRes] = await Promise.all([
    listTemplates(),
    listVoices(),
    listEnabledPlatformTypes(),
    loadJobs()
  ]);
  templates.value = tRes.data ?? [];
  voices.value = vRes.data ?? [];
  platforms.value = pRes.data ?? [];
  if (templates.value.length > 0) form.templateId = templates.value[0].id;
  if (voices.value.length > 0) form.voiceKey = voices.value[0].voiceId;
  if (platforms.value.length > 0) form.platform = platforms.value[0].platformKey;
});
</script>
