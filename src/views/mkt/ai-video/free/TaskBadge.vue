<template>
  <span class="inline-flex items-center gap-1.5 rounded-full px-2 py-[2px] text-[11px] leading-4" :style="wrapperStyle">
    <span class="size-1.5 rounded-full" :style="{ background: dotColor }" :class="{ 'animate-pulse': isRunning }" />
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  status?: string;
  error?: string;
}>();

const isRunning = computed(() => ['pending', 'running', 'queued', 'submitted', 'polling'].includes(props.status ?? ''));

const label = computed(() => {
  const status = props.status ?? '';
  if (['pending', 'queued'].includes(status)) return '排队中';
  if (['running', 'submitted', 'polling'].includes(status)) return '生成中';
  if (status === 'succeeded') return '已完成';
  if (status === 'failed') return '失败 · 已退点';
  return status || '待生成';
});

const dotColor = computed(() => {
  const status = props.status ?? '';
  if (['pending', 'queued'].includes(status)) return '#8c8c8c';
  if (['running', 'submitted', 'polling'].includes(status)) return '#1677ff';
  if (status === 'succeeded') return '#52c41a';
  if (status === 'failed') return '#ff4d4f';
  return '#8c8c8c';
});

const wrapperStyle = computed(() => ({
  color: dotColor.value,
  background: `color-mix(in oklab, ${dotColor.value} 12%, transparent)`
}));
</script>
