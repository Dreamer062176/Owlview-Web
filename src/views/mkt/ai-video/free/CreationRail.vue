<template>
  <div class="flex h-full flex-col gap-4">
    <div class="flex items-center gap-2">
      <span class="text-[13px] font-semibold">本次创作</span>
      <span class="text-[11px] text-[var(--app-text-muted)]">{{ total }} 个产物</span>
    </div>

    <div class="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
      <!-- 文案 -->
      <section>
        <div class="mb-1.5 flex items-center justify-between text-[11px] text-[var(--app-text-muted)]">
          <span>文案</span>
          <span>{{ copyItems.length }}</span>
        </div>
        <div v-if="copyItems.length === 0" class="rounded-lg border border-dashed px-2 py-3 text-center text-[11px] text-[var(--app-text-muted)]" style="border-color: var(--app-surface-border)">
          还没有文案版本
        </div>
        <div v-else class="space-y-1.5">
          <div
            v-for="item in copyItems"
            :key="item.id"
            class="rounded-lg border px-2.5 py-2"
            style="border-color: var(--app-surface-border)"
          >
            <div class="truncate text-[12px] font-medium">{{ extraOf(item).title || '文案版本' }}</div>
            <div class="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--app-text-muted)]">
              <span>{{ extraOf(item).platform || '通用' }}</span>
              <span v-if="extraOf(item).score" class="ml-auto tabular-nums">{{ extraOf(item).score }} 分</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 图片 -->
      <section>
        <div class="mb-1.5 flex items-center justify-between text-[11px] text-[var(--app-text-muted)]">
          <span>图片</span>
          <span>{{ imageItems.length }}</span>
        </div>
        <div v-if="imageItems.length === 0 && runningImages.length === 0" class="rounded-lg border border-dashed px-2 py-3 text-center text-[11px] text-[var(--app-text-muted)]" style="border-color: var(--app-surface-border)">
          还没有图片
        </div>
        <div v-else class="grid grid-cols-2 gap-1.5">
          <div
            v-for="task in runningImages"
            :key="`t-${task.genTaskId}`"
            class="grid aspect-square place-items-center rounded-lg border text-[10px] text-[var(--app-text-muted)]"
            style="border-color: var(--app-surface-border)"
          >
            <TaskBadge :status="task.status" />
          </div>
          <button
            v-for="item in imageItems"
            :key="item.id"
            type="button"
            class="group relative aspect-square overflow-hidden rounded-lg border"
            :style="{
              borderColor: selectedImageUrl === item.url ? 'var(--app-accent-strong)' : 'var(--app-surface-border)'
            }"
            @click="emit('use-image', item.url, item.id)"
          >
            <img :src="item.url" alt="" class="size-full object-cover" />
            <span class="absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100">
              用作首帧
            </span>
          </button>
        </div>
      </section>

      <!-- 视频 -->
      <section>
        <div class="mb-1.5 flex items-center justify-between text-[11px] text-[var(--app-text-muted)]">
          <span>视频</span>
          <span>{{ videoItems.length }}</span>
        </div>
        <div v-if="videoItems.length === 0 && runningVideos.length === 0" class="rounded-lg border border-dashed px-2 py-3 text-center text-[11px] text-[var(--app-text-muted)]" style="border-color: var(--app-surface-border)">
          还没有视频
        </div>
        <div v-else class="grid grid-cols-2 gap-1.5">
          <div
            v-for="task in runningVideos"
            :key="`t-${task.genTaskId}`"
            class="grid aspect-square place-items-center rounded-lg border text-[10px] text-[var(--app-text-muted)]"
            style="border-color: var(--app-surface-border)"
          >
            <TaskBadge :status="task.status" :error="task.error" />
          </div>
          <button
            v-for="item in videoItems"
            :key="item.id"
            type="button"
            class="relative aspect-square overflow-hidden rounded-lg border"
            style="border-color: var(--app-surface-border); background: rgba(127, 127, 127, 0.12)"
            @click="emit('preview', item.url)"
          >
            <video :src="item.url" class="size-full object-cover" muted preload="metadata" />
            <span class="absolute inset-0 grid place-items-center bg-black/25 text-white">
              <PlayCircleOutlined />
            </span>
          </button>
        </div>
      </section>
    </div>

    <div class="rounded-lg px-2.5 py-2 text-[11px] leading-relaxed text-[var(--app-text-muted)]" style="background: rgba(127, 127, 127, 0.08)">
      产物会自动进入作品库；点图片可直接作为视频首帧。
    </div>
  </div>
</template>

<script setup lang="ts">
import { PlayCircleOutlined } from '@ant-design/icons-vue';
import { computed } from 'vue';
import type { CreationTaskItem } from '@/api/mkt/creation';
import type { AssetVO } from '@/api/mkt/m2';
import TaskBadge from './TaskBadge.vue';

const props = defineProps<{
  assets: AssetVO[];
  tasks: CreationTaskItem[];
  selectedImageUrl?: string;
}>();

const emit = defineEmits<{
  (e: 'use-image', url: string, assetId?: number): void;
  (e: 'preview', url: string): void;
}>();

const copyItems = computed(() => props.assets.filter((item) => item.kind === 'copy'));
const imageItems = computed(() => props.assets.filter((item) => item.kind === 'image' && item.url));
const videoItems = computed(() => props.assets.filter((item) => item.kind === 'video' && item.url));

const isRunning = (status: string) => ['pending', 'running'].includes(status);
const runningImages = computed(() =>
  props.tasks.filter((task) => isRunning(task.status) && !(task.mode ?? '').startsWith('video.'))
);
const runningVideos = computed(() =>
  props.tasks.filter((task) => isRunning(task.status) && (task.mode ?? '').startsWith('video.'))
);

const total = computed(() => copyItems.value.length + imageItems.value.length + videoItems.value.length);

const extraOf = (item: AssetVO): Record<string, any> => {
  if (!item.extraJson) return {};
  try {
    return JSON.parse(item.extraJson);
  } catch {
    return {};
  }
};
</script>
