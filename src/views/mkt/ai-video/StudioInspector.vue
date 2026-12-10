<template>
  <aside class="studio-panel flex min-h-0 flex-col overflow-hidden">
    <!-- 原片：参考拆解（只读，后端暂无拆解编辑接口） -->
    <template v-if="isRef">
      <div class="px-4 pt-4">
        <div class="flex flex-wrap items-center gap-1.5">
          <a-tag class="!mr-0">原片</a-tag>
          <a-tag v-if="reverseEdited" color="warning" class="!mr-0">已修改</a-tag>
        </div>
        <div class="mt-1.5 text-base font-bold">参考拆解</div>
        <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--app-text-muted)]">
          <span v-if="reverse.shots.length > 0">{{ reverse.shots.length }} 个镜头</span>
          <span>· {{ formatSeconds(refDuration) }}</span>
        </div>
      </div>

      <div class="flex items-center gap-1 border-b px-3 pt-2" style="border-color: var(--app-surface-border)">
        <span class="inline-flex h-9 items-center gap-1.5 border-b-2 border-[var(--app-accent-strong)] px-2.5 text-[12.5px]">
          <ScanOutlined />
          拆解
        </span>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto">
        <template v-if="reverseStep?.status === 'failed'">
          <div class="grid justify-items-start gap-3 p-4 text-[13px]">
            <span class="flex items-start gap-2">
              <CloseCircleOutlined class="mt-0.5 shrink-0 text-red-500" />
              参考片拆解失败：{{ reverseStep.error || '原因未知' }}
            </span>
            <a-button shape="round" size="small" :loading="retryingStepId === reverseStep.id" @click="emit('retry', reverseStep.id)">
              <template #icon><ReloadOutlined /></template>
              重试拆解
            </a-button>
          </div>
        </template>

        <div v-else-if="reverse.raw" class="whitespace-pre-wrap break-words p-4 text-[13px] leading-relaxed">
          {{ reverse.raw }}
        </div>

        <template v-else-if="hasReverse">
          <div class="grid gap-2 px-4 pt-4 pb-1">
            <div v-if="reverse.brands.length > 0 || reverse.claims.length > 0" class="flex flex-wrap gap-1.5">
              <a-tag v-if="reverse.brands.length > 0" color="error" class="!mr-0" :title="reverse.brands.join('、')">
                第三方品牌 {{ reverse.brands.length }}
              </a-tag>
              <a-tag v-if="reverse.claims.length > 0" color="warning" class="!mr-0" :title="reverse.claims.join('、')">
                原片背书 {{ reverse.claims.length }}
              </a-tag>
            </div>
            <p v-if="reverse.overall.whyViral" class="flex items-start gap-1.5 text-[13.5px] leading-relaxed">
              <FireOutlined class="mt-1 shrink-0 text-orange-500" />
              {{ reverse.overall.whyViral }}
            </p>
            <p v-if="reverse.overall.style || reverse.overall.narrativeArc" class="text-[12.5px] leading-relaxed text-[var(--app-text-muted)]">
              {{ [reverse.overall.style, reverse.overall.narrativeArc].filter(Boolean).join(' · ') }}
            </p>
          </div>

          <div class="grid gap-0.5 px-1.5 pb-3">
            <div
              v-for="(shot, index) in reverse.shots"
              :key="shot.id ?? index"
              class="relative rounded-2xl px-4 py-3"
              :class="shotIndex === index ? 'bg-[var(--app-accent-soft)]' : ''"
            >
              <div class="flex flex-wrap items-center gap-1.5 text-xs text-[var(--app-text-muted)]">
                <span class="font-mono tabular-nums text-[var(--app-text-title)]">{{ shot.start }}–{{ shot.end }}s</span>
                <span>{{ [shot.shotSize, shot.camera].filter(Boolean).join(' · ') }}</span>
                <a-tag v-if="shot.isOpening3s" color="warning" class="!mr-0 !text-[10px]">前 3 秒</a-tag>
              </div>
              <template v-if="shot.action">
                <div class="mt-2 text-[11px] text-[var(--app-text-muted)]">主体 + 动作</div>
                <p class="text-[13.5px] font-medium leading-relaxed">{{ shot.action }}</p>
              </template>
              <template v-if="shot.dialogue">
                <div class="mt-1.5 text-[11px] text-[var(--app-text-muted)]">台词</div>
                <p class="text-[13px] leading-relaxed">{{ shot.dialogue }}</p>
              </template>
              <div v-if="shot.keyColors.length > 0" class="flex flex-wrap gap-1 pt-1.5">
                <span v-for="color in shot.keyColors" :key="color" class="rounded-full border px-2 text-[11.5px] leading-5" style="border-color: var(--app-surface-border)">
                  {{ color }}
                </span>
              </div>
              <div v-if="shot.productRole || shot.productInFrame" class="mt-2.5 text-xs">
                <span class="text-[11px] text-[var(--app-text-muted)]">商品怎么出现</span>
                <span class="ml-2 font-medium">{{ shot.productRole }}</span>
                <span v-if="shot.productInFrame" class="ml-2 text-[var(--app-text-muted)]">{{ shot.productInFrame }}</span>
              </div>
            </div>
          </div>
        </template>

        <div v-else class="flex items-center gap-2 p-4 text-[13px] text-[var(--app-text-muted)]">
          <LoadingOutlined spin />
          {{ round?.refVideo ? '正在拆解参考片…' : '本轮没有参考片' }}
        </div>
      </div>

      <div v-if="reverse.claims.length > 0" class="border-t px-4 py-2.5 text-xs text-[var(--app-text-muted)]" style="border-color: var(--app-surface-border)">
        <span class="block truncate" :title="reverse.claims.join('、')">原片背书：{{ reverse.claims.join('、') }}</span>
      </div>
    </template>

    <!-- 脚本：脚本 / 提示词 -->
    <template v-else-if="script">
      <div class="px-4 pt-4">
        <div class="flex flex-wrap items-center gap-1.5">
          <a-tag class="!mr-0" :color="script.kind === 'follow' ? 'processing' : undefined">
            <CopyOutlined v-if="script.kind === 'follow'" />
            {{ angleName(script.angle) }}
          </a-tag>
          <a-tag class="!mr-0" :color="statusColor(script.status)">
            <LoadingOutlined v-if="script.status === 'rendering'" spin />
            {{ SCRIPT_STATUS_LABEL[script.status] || script.status }}
          </a-tag>
          <a-tag v-if="flags.length > 0" color="warning" class="!mr-0">旁白待修改 {{ flags.length }}</a-tag>
        </div>
        <div class="mt-1.5 text-base font-bold leading-snug">{{ script.title || `脚本 #${script.id}` }}</div>
      </div>

      <div class="flex items-center gap-1 border-b px-3 pt-2" style="border-color: var(--app-surface-border)">
        <button
          v-for="item in tabs"
          :key="item.value"
          type="button"
          class="-mb-px inline-flex h-9 items-center gap-1.5 border-b-2 px-2.5 text-[12.5px] transition-colors"
          :class="tab === item.value ? 'border-[var(--app-accent-strong)] text-[var(--app-text-title)]' : 'border-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text-title)]'"
          @click="tab = item.value"
        >
          <FileTextOutlined v-if="item.value === 'script'" />
          <CodeOutlined v-else />
          {{ item.label }}
        </button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto">
        <!-- 脚本：钩子 + 分镜 / 全文旁白 -->
        <template v-if="tab === 'script'">
          <p v-if="script.hook" class="mx-4 mt-4 border-l-2 border-[var(--app-accent-strong)] pl-2.5 text-[13.5px] leading-relaxed">
            {{ script.hook }}
          </p>

          <div v-if="shots.length > 0" class="grid gap-0.5 px-1.5 py-2">
            <div v-for="(shot, index) in shots" :key="index" class="rounded-2xl px-4 py-3">
              <div class="flex flex-wrap items-center gap-1.5 text-xs text-[var(--app-text-muted)]">
                <span class="font-mono tabular-nums text-[var(--app-text-title)]">{{ shot.start }}–{{ shot.end }}s</span>
                <span>{{ [shot.shot, shot.camera].filter(Boolean).join(' · ') }}</span>
                <a-tag v-if="shot.refShot !== null && shot.refShot !== undefined" color="warning" class="!mr-0 !text-[10px]">参考 {{ shot.refShot }}</a-tag>
              </div>
              <p v-if="shot.scene" class="mt-1.5 text-[13px] leading-relaxed">{{ shot.scene }}</p>
              <div class="mt-1.5 flex items-start gap-1.5">
                <AudioOutlined class="mt-1 shrink-0 text-[var(--app-text-muted)]" />
                <a-textarea
                  v-model:value="shotDrafts[index]"
                  :auto-size="{ minRows: 1, maxRows: 4 }"
                  placeholder="无旁白"
                  class="!text-[13px]"
                  @blur="saveShot(index)"
                />
              </div>
            </div>
          </div>

          <div v-else class="grid gap-2 px-4 py-4">
            <div class="text-[11px] text-[var(--app-text-muted)]">旁白全文（可改，保存后出片按新旁白）</div>
            <a-textarea v-model:value="voiceDraft" :auto-size="{ minRows: 6, maxRows: 16 }" placeholder="旁白内容" />
            <a-button size="small" type="primary" ghost :loading="savingScript" :disabled="!voiceDirty" @click="saveVoice">
              保存旁白
            </a-button>
          </div>

          <div v-if="flags.length > 0" class="mx-4 mb-4 grid gap-1 rounded-xl bg-amber-500/10 p-2.5">
            <div class="text-[11px] font-medium text-amber-600">合规提示</div>
            <div v-for="(flag, index) in flags" :key="index" class="text-xs text-amber-700 dark:text-amber-400">
              {{ FLAG_LABEL[flag.type] || flag.type }}：{{ flag.text }}
            </div>
          </div>
        </template>

        <!-- 提示词：出片提示词手改 -->
        <div v-else class="grid gap-2 px-4 py-4">
          <div class="text-[11px] text-[var(--app-text-muted)]">
            手改出片提示词（留空则使用旁白全文）。保存后点「出片」按此提示词生成。
          </div>
          <a-textarea v-model:value="promptDraft" :auto-size="{ minRows: 8, maxRows: 18 }" placeholder="出片提示词" />
          <a-button size="small" type="primary" ghost :loading="savingScript" :disabled="!promptDirty" @click="savePrompt">
            保存提示词
          </a-button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 border-t px-3 py-2.5" style="border-color: var(--app-surface-border)">
        <span class="w-full truncate px-1 text-xs text-[var(--app-text-muted)]" :title="videoModel || '未选择视频模型'">
          <VideoCameraOutlined class="mr-1" />
          {{ videoModel ? `出片模型：${videoModel}` : '未选择出片模型' }}
        </span>
        <span class="flex-1" />
        <a-button size="small" type="text" :disabled="!currentOutputUrl" @click="emit('download', script, currentOutputUrl)">
          <template #icon><DownloadOutlined /></template>
          下载
        </a-button>
        <a-button size="small" type="text" :disabled="!currentOutputUrl" @click="emit('share', script, currentOutputUrl)">
          <template #icon><LinkOutlined /></template>
          分享
        </a-button>
        <a-button
          size="small"
          type="primary"
          :loading="busyRenderId === script.id"
          :disabled="!videoModel || script.status === 'rendering'"
          :title="videoModel ? (script.status === 'ready' ? '按当前脚本再出一条' : '按当前脚本出片') : '请先选择出片视频模型'"
          @click="emit('render', script)"
        >
          <template #icon>
            <LoadingOutlined v-if="script.status === 'rendering'" spin />
            <ReloadOutlined v-else-if="script.status === 'ready'" />
            <PlayCircleOutlined v-else />
          </template>
          {{ script.status === 'ready' ? '重出' : '出片' }} ✦{{ videoPoints }}
        </a-button>
      </div>
    </template>

    <!-- 占位 -->
    <div v-else class="grid gap-3 p-4">
      <div class="h-4 w-1/2 animate-pulse rounded bg-black/10 dark:bg-white/10" />
      <div class="h-3 w-4/5 animate-pulse rounded bg-black/10 dark:bg-white/10" />
      <div class="h-32 animate-pulse rounded-2xl bg-black/10 dark:bg-white/10" />
    </div>
  </aside>
</template>

<script setup lang="ts">
import {
  AudioOutlined,
  CloseCircleOutlined,
  CodeOutlined,
  CopyOutlined,
  DownloadOutlined,
  FileTextOutlined,
  FireOutlined,
  LinkOutlined,
  LoadingOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  ScanOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { computed, ref, watch } from 'vue';
import type { AiGenTaskVO, AiStepRunVO } from '@/api/mkt/ai';
import {
  FLAG_LABEL,
  formatSeconds,
  latestTaskOfScript,
  parseFlags,
  parseReverse,
  parseShots,
  REF_SELECTION,
  SCRIPT_STATUS_LABEL,
  shotIndexAt,
  stepKeyOf,
  takesOfScript,
  type RoundView,
  type ScriptView
} from './workbench';

const props = defineProps<{
  round: RoundView | null;
  script: ScriptView | null;
  selection: string;
  steps: AiStepRunVO[];
  tasks: AiGenTaskVO[];
  angleMap: Record<string, string>;
  refDuration?: number;
  videoModel: string;
  videoPoints: number;
  busyRenderId: number | null;
  savingScript: boolean;
  retryingStepId: number | null;
}>();

const emit = defineEmits<{
  (e: 'save-script', script: ScriptView, patch: Record<string, unknown>): void;
  (e: 'render', script: ScriptView): void;
  (e: 'download', script: ScriptView, url: string): void;
  (e: 'share', script: ScriptView, url: string): void;
  (e: 'retry', stepRunId: number): void;
}>();

const tab = ref<'script' | 'prompt'>('script');
const tabs = [
  { value: 'script' as const, label: '脚本' },
  { value: 'prompt' as const, label: '提示词' }
];

const voiceDraft = ref('');
const promptDraft = ref('');
const shotDrafts = ref<string[]>([]);
const shotIndex = ref(-1);

const isRef = computed(() => props.selection === REF_SELECTION);
const reverse = computed(() => parseReverse(props.round));
const reverseEdited = computed(
  () => Boolean(props.round?.reverseOriginal) && props.round?.reverseJson !== props.round?.reverseOriginal
);
const reverseStep = computed(() => props.steps.find((step) => stepKeyOf(step.stepKey) === 'reverse'));
const hasReverse = computed(
  () => reverse.value.shots.length > 0 || Boolean(reverse.value.overall.whyViral || reverse.value.overall.style || reverse.value.overall.narrativeArc)
);

const shots = computed(() => parseShots(props.script?.shotsJson));
const flags = computed(() => parseFlags(props.script?.flagsJson));

const voiceDirty = computed(() => (props.script?.voice ?? '') !== voiceDraft.value);
const promptDirty = computed(() => (props.script?.promptEdit ?? '') !== promptDraft.value);

const currentOutputUrl = computed(() => {
  if (!props.script) return '';
  return takesOfScript(props.tasks, props.script.id)[0]?.outputUrl ?? latestTaskOfScript(props.tasks, props.script.id)?.outputUrl ?? '';
});

/** 当前播放头落在第几镜（没有播放器时钟，退回 0） */
watch(
  () => props.script?.id,
  () => {
    tab.value = 'script';
    voiceDraft.value = props.script?.voice ?? '';
    promptDraft.value = props.script?.promptEdit ?? '';
    shotDrafts.value = shots.value.map((shot) => shot.narration ?? '');
    shotIndex.value = shotIndexAt(shots.value, 0);
  },
  { immediate: true }
);

watch(
  () => props.script?.voice,
  (voice) => {
    if (!voiceDirty.value) voiceDraft.value = voice ?? '';
  }
);

watch(
  () => props.script?.promptEdit,
  (prompt) => {
    if (!promptDirty.value) promptDraft.value = prompt ?? '';
  }
);

const angleName = (angle?: string) => props.angleMap[String(angle ?? '')] ?? (angle === 'follow' ? '跟拍' : angle || '创意');

const statusColor = (status: string) => {
  if (status === 'ready') return 'success';
  if (status === 'failed') return 'error';
  if (status === 'rendering') return 'processing';
  return undefined;
};

const saveVoice = () => {
  if (props.script) emit('save-script', props.script, { voice: voiceDraft.value });
};

const savePrompt = () => {
  if (props.script) emit('save-script', props.script, { promptEdit: promptDraft.value });
};

/** 分镜旁白：整份写回 shotsJson，同时把拼好的全文写回 voice（后端出片用 voice） */
const saveShot = (index: number) => {
  if (!props.script || shotDrafts.value[index] === (shots.value[index]?.narration ?? '')) return;
  const next = shots.value.map((shot, i) => ({ ...shot, narration: i === index ? shotDrafts.value[i] : shot.narration ?? '' }));
  emit('save-script', props.script, {
    shotsJson: JSON.stringify(next),
    voice: next.map((shot) => shot.narration).filter(Boolean).join('\n')
  });
};
</script>
