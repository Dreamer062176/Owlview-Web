<template>
  <div>
    <h4 class="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--app-text-muted)]">
      <ScanOutlined v-if="sectionKey === 'anchors'" />
      <TagsOutlined v-else-if="sectionKey === 'selling'" />
      <StopOutlined v-else-if="sectionKey === 'prohibited'" />
      <ShoppingCartOutlined v-else />
      {{ title }}
    </h4>
    <ul class="mt-1 grid gap-0.5 text-[12.5px] leading-relaxed">
      <li v-for="item in shownItems" :key="item" class="relative pl-2.5 before:absolute before:left-0 before:top-[0.68em] before:size-1 before:rounded-full before:bg-[var(--app-text-muted)] before:opacity-50">
        {{ item }}
      </li>
    </ul>
    <button
      v-if="folded"
      type="button"
      class="mt-0.5 text-xs text-[var(--app-text-muted)] hover:text-[var(--app-text-title)]"
      @click="emit('toggle')"
    >
      +{{ items.length - FOLD_AFTER }} 条
    </button>
  </div>
</template>

<script setup lang="ts">
import { ScanOutlined, ShoppingCartOutlined, StopOutlined, TagsOutlined } from '@ant-design/icons-vue';
import { computed } from 'vue';

/** 每段最多先显示几条，超出折叠成「+N 条」（对照 owlviewpro FactSection） */
const FOLD_AFTER = 4;

const props = defineProps<{
  sectionKey: string;
  title: string;
  items: string[];
  expanded: boolean;
}>();

const emit = defineEmits<{ (e: 'toggle'): void }>();

const folded = computed(() => !props.expanded && props.items.length > FOLD_AFTER);
const shownItems = computed(() => (folded.value ? props.items.slice(0, FOLD_AFTER) : props.items));
</script>
