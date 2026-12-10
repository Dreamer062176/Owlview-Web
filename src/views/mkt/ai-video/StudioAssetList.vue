<template>
  <aside class="studio-panel flex min-h-0 flex-col overflow-hidden">
    <div class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
      <div class="flex items-center gap-1.5 px-4 pb-2 pt-3.5 text-xs text-[var(--app-text-muted)]">
        <PictureOutlined />
        {{ round ? `第 ${round.roundNo} 轮 · 素材与成片` : '素材与成片' }}
      </div>

      <p v-if="round?.status === 'failed' && round.error" class="mx-4 mb-2 flex items-start gap-1.5 text-xs leading-snug text-amber-600">
        <WarningOutlined class="mt-0.5 shrink-0" />
        {{ round.error }}
      </p>

      <div class="grid gap-0.5 px-1.5 pb-3">
        <!-- 原片 -->
        <button
          v-if="round?.refVideo"
          type="button"
          class="studio-item"
          :class="selection === REF_SELECTION ? 'studio-item--active' : ''"
          @click="emit('select', REF_SELECTION)"
        >
          <span class="studio-mini">
            <video :src="`${round.refVideo}#t=0.1`" preload="metadata" muted playsinline class="size-full object-cover" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="flex items-center gap-1 text-[13px] font-semibold">
              <VideoCameraOutlined />
              原片
            </span>
            <span class="block truncate text-xs text-[var(--app-text-muted)]">
              参考拆解
              <template v-if="reverse.shots.length > 0"> · {{ reverse.shots.length }} 个镜头</template>
              · {{ formatSeconds(refDuration) }}
            </span>
          </span>
          <LoadingOutlined v-if="reverseStepRunning" spin class="text-[var(--app-accent-strong)]" />
          <CloseCircleOutlined v-else-if="reverseStepFailed" class="text-red-500" />
          <span v-else-if="reverseEdited" class="inline-block size-1.5 rounded-full bg-[var(--app-accent-strong)]" title="拆解有改动" />
        </button>

        <!-- 写脚本中的骨架 -->
        <template v-if="scripting && scripts.length === 0">
          <div v-for="index in 2" :key="index" class="flex items-center gap-2.5 py-2 pl-3 pr-2.5">
            <span class="studio-mini animate-pulse" />
            <span class="grid flex-1 gap-1.5">
              <span class="h-3 w-3/5 animate-pulse rounded bg-black/10 dark:bg-white/10" />
              <span class="h-2.5 w-4/5 animate-pulse rounded bg-black/10 dark:bg-white/10" />
            </span>
          </div>
        </template>

        <!-- 脚本 -->
        <button
          v-for="script in scripts"
          :key="script.id"
          type="button"
          class="studio-item"
          :class="selection === String(script.id) ? 'studio-item--active' : ''"
          @click="emit('select', String(script.id))"
        >
          <span class="studio-mini">
            <video
              v-if="posterOf(script.id)"
              :src="`${posterOf(script.id)}#t=0.1`"
              preload="metadata"
              muted
              playsinline
              class="size-full object-cover"
            />
            <img
              v-else-if="productImages[0]"
              :src="productImages[0]"
              alt=""
              class="size-full scale-125 object-cover opacity-70 blur-[5px] saturate-50"
            />
          </span>
          <span class="min-w-0 flex-1">
            <span class="flex items-center gap-1 text-[13px] font-semibold" :class="script.kind === 'follow' ? 'text-[var(--app-accent-strong)]' : ''">
              <CopyOutlined v-if="script.kind === 'follow'" />
              {{ angleName(script.angle) }}
            </span>
            <span class="block truncate text-xs text-[var(--app-text-muted)]" :title="script.title">
              {{ script.title || `脚本 #${script.id}` }}
            </span>
          </span>

          <!-- 状态角标：已出片（多条 ×N）/ 出片中 / 失败 / 旁白有问题 / 待出片 -->
          <span v-if="script.status === 'ready'" class="inline-flex items-center gap-1 text-[11.5px] text-[var(--app-text-muted)]" title="已出片">
            <i class="size-1.5 rounded-full bg-emerald-500" />
            <template v-if="takesOfScript(tasks, script.id).length > 1">×{{ takesOfScript(tasks, script.id).length }}</template>
          </span>
          <LoadingOutlined v-else-if="script.status === 'rendering'" spin class="text-[var(--app-accent-strong)]" />
          <CloseCircleOutlined v-else-if="script.status === 'failed'" class="text-red-500" />
          <WarningOutlined v-else-if="parseFlags(script.flagsJson).length > 0" class="text-amber-500" />
          <i v-else class="size-1.5 rounded-full bg-[var(--app-text-muted)] opacity-40" title="待出片" />
        </button>

        <!-- 没写出来的环节：虚线行 + 重试 -->
        <div
          v-for="step in failedScriptSteps"
          :key="step.id"
          class="flex items-center gap-2.5 rounded-2xl border border-dashed py-2 pl-3 pr-2"
          style="border-color: var(--app-surface-border)"
        >
          <span class="studio-mini grid place-items-center bg-transparent">
            <FileUnknownOutlined class="text-red-500" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-[13px] font-semibold">
              {{ stepKeyOf(step.stepKey) === 'follow' ? '跟拍版' : '创意版' }}没写出来
            </span>
            <span class="block truncate text-xs text-[var(--app-text-muted)]" :title="step.error">
              {{ step.error || '原因未知' }}
            </span>
          </span>
          <a-tooltip title="重试该环节">
            <a-button
              type="text"
              size="small"
              shape="circle"
              :loading="retryingStepId === step.id"
              @click.stop="emit('retry', step.id)"
            >
              <template #icon><ReloadOutlined /></template>
            </a-button>
          </a-tooltip>
        </div>
      </div>

      <!-- 商品信息（可折叠，对照 owlviewpro FactsPanel） -->
      <section class="grid gap-2.5 px-4 pb-4">
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-1.5 py-1 text-xs text-[var(--app-text-muted)] hover:text-[var(--app-text-title)]"
            @click="factsOpen = !factsOpen"
          >
            <ShoppingOutlined />
            商品信息
            <UpOutlined v-if="factsOpen" class="ml-auto" />
            <DownOutlined v-else class="ml-auto" />
          </button>
          <a-tooltip title="编辑商品信息">
            <a-button type="text" size="small" shape="circle" @click="emit('edit-facts')">
              <template #icon><EditOutlined /></template>
            </a-button>
          </a-tooltip>
        </div>

        <template v-if="factsOpen">
          <div class="flex flex-wrap gap-1.5">
            <span v-for="(url, index) in productImages" :key="`${url}-${index}`" class="relative block h-12 w-10 overflow-hidden rounded-lg">
              <img :src="url" alt="" class="size-full object-cover" />
              <span v-if="index === 0" class="absolute bottom-0.5 left-0.5 rounded-full bg-black/55 px-1 text-[9px] leading-3.5 text-white">商品</span>
            </span>
          </div>

          <template v-if="facts.raw">
            <pre class="whitespace-pre-wrap break-words text-xs leading-relaxed text-[var(--app-text-muted)]">{{ facts.raw }}</pre>
          </template>
          <template v-else>
            <FactSection
              v-for="section in factSections"
              :key="section.key"
              :section-key="section.key"
              :title="section.title"
              :items="section.items"
              :expanded="!!expandedSections[section.key]"
              @toggle="toggleSection(section.key)"
            />
            <div v-if="scripting && !facts.name" class="flex items-center gap-1.5 text-xs text-[var(--app-text-muted)]">
              <LoadingOutlined spin />
              正在生成商品事实卡
            </div>
          </template>
        </template>
      </section>
    </div>
  </aside>
</template>

<script setup lang="ts">
import {
  CloseCircleOutlined,
  CopyOutlined,
  DownOutlined,
  EditOutlined,
  FileUnknownOutlined,
  LoadingOutlined,
  PictureOutlined,
  ReloadOutlined,
  ShoppingOutlined,
  UpOutlined,
  VideoCameraOutlined,
  WarningOutlined
} from '@ant-design/icons-vue';
import { computed, ref } from 'vue';
import type { AiGenTaskVO, AiProjectVO, AiStepRunVO } from '@/api/mkt/ai';
import {
  parseFacts,
  parseFlags,
  parseProductImages,
  parseReverse,
  REF_SELECTION,
  stepKeyOf,
  takesOfScript,
  formatSeconds,
  type RoundView,
  type ScriptView
} from './workbench';
import FactSection from './FactSection.vue';

const props = defineProps<{
  project: AiProjectVO | null;
  round: RoundView | null;
  scripts: ScriptView[];
  steps: AiStepRunVO[];
  tasks: AiGenTaskVO[];
  selection: string;
  angleMap: Record<string, string>;
  scripting: boolean;
  refDuration?: number;
  retryingStepId: number | null;
}>();

const emit = defineEmits<{
  (e: 'select', key: string): void;
  (e: 'retry', stepRunId: number): void;
  (e: 'edit-facts'): void;
}>();

const factsOpen = ref(true);
const expandedSections = ref<Record<string, boolean>>({});

const productImages = computed(() => parseProductImages(props.project?.productAssetJson));
const facts = computed(() => parseFacts(props.project?.factsJson));
const reverse = computed(() => parseReverse(props.round));
const reverseEdited = computed(
  () => Boolean(props.round?.reverseOriginal) && props.round?.reverseJson !== props.round?.reverseOriginal
);

const reverseStep = computed(() => props.steps.find((step) => stepKeyOf(step.stepKey) === 'reverse'));
const reverseStepRunning = computed(() => reverseStep.value?.status === 'running' || reverseStep.value?.status === 'pending');
const reverseStepFailed = computed(() => reverseStep.value?.status === 'failed');

const failedScriptSteps = computed(() =>
  props.steps.filter((step) => ['follow', 'create'].includes(stepKeyOf(step.stepKey)) && step.status === 'failed')
);

const angleName = (angle?: string) => props.angleMap[String(angle ?? '')] ?? (angle === 'follow' ? '跟拍' : angle || '创意');

const posterOf = (scriptId: number): string => takesOfScript(props.tasks, scriptId)[0]?.outputUrl ?? '';

const toggleSection = (key: string) => {
  expandedSections.value = { ...expandedSections.value, [key]: !expandedSections.value[key] };
};

const factSections = computed(() =>
  [
    { key: 'anchors', title: '外观锚点', items: facts.value.anchors },
    { key: 'selling', title: '卖点', items: facts.value.sellingPoints },
    { key: 'prohibited', title: '禁用说法', items: facts.value.prohibited },
    { key: 'cta', title: '引导下单', items: facts.value.cta ? [facts.value.cta] : [] }
  ].filter((section) => section.items.length > 0)
);
</script>
