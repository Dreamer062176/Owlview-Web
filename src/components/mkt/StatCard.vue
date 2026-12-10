<template>
  <div class="mkt-stat" :class="`mkt-stat--${tone}`">
    <span class="mkt-stat__label">{{ label }}</span>
    <div class="mkt-stat__row">
      <span class="mkt-stat__value">{{ displayValue }}</span>
      <span v-if="hint" class="mkt-stat__hint">{{ hint }}</span>
    </div>
    <p v-if="caption" class="mkt-stat__caption">{{ caption }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/**
 * 商户侧指标卡：标签 + 大数字 + 语义胶囊。
 * 卡片本身不可点，避免首页出现过多跳转入口。
 */
const props = withDefaults(
  defineProps<{
    label: string;
    value: string | number;
    /** 数字右侧的胶囊文案，如「冻结 12」 */
    hint?: string;
    /** 数字下方的补充说明 */
    caption?: string;
    tone?: 'default' | 'accent' | 'success' | 'warning';
  }>(),
  { hint: '', caption: '', tone: 'default' }
);

const displayValue = computed(() => {
  if (typeof props.value === 'number' && Number.isFinite(props.value)) {
    return props.value.toLocaleString('zh-CN');
  }
  return String(props.value ?? '-');
});
</script>

<style lang="scss" scoped>
.mkt-stat {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-2);
  min-width: 0;
  padding: var(--app-space-4);
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-card);
  background: var(--app-surface-bg);
}

.mkt-stat__label {
  font-size: var(--app-font-xs);
  line-height: 1.4;
  color: var(--app-text-muted);
}

.mkt-stat__row {
  display: flex;
  align-items: baseline;
  gap: var(--app-space-2);
  min-width: 0;
}

.mkt-stat__value {
  font-size: var(--app-font-2xl);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--app-text-title);
  font-variant-numeric: tabular-nums;
}

.mkt-stat__hint {
  display: inline-flex;
  align-items: center;
  padding: 1px var(--app-space-2);
  border-radius: 6px;
  font-size: var(--app-font-xs);
  font-weight: 500;
  white-space: nowrap;
  background: rgba(127, 127, 127, 0.12);
  color: var(--app-text-muted);
}

.mkt-stat__caption {
  margin: 0;
  font-size: var(--app-font-xs);
  line-height: 1.4;
  color: var(--app-text-muted);
}

.mkt-stat--accent .mkt-stat__hint {
  background: var(--app-accent-soft);
  color: var(--app-accent-strong);
}

.mkt-stat--success .mkt-stat__hint {
  background: var(--app-success-soft);
  color: var(--app-success);
}

.mkt-stat--warning .mkt-stat__hint {
  background: var(--app-warning-soft);
  color: var(--app-credit);
}
</style>
