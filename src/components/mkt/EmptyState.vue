<template>
  <div class="mkt-empty" :class="{ 'mkt-empty--compact': compact }">
    <div class="mkt-empty__icon">
      <slot name="icon">
        <InboxOutlined />
      </slot>
    </div>
    <p class="mkt-empty__title">{{ title }}</p>
    <p v-if="description" class="mkt-empty__desc">{{ description }}</p>
    <div v-if="$slots.action" class="mkt-empty__action">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { InboxOutlined } from '@ant-design/icons-vue';

/**
 * 商户侧空态：统一图标尺寸、文案层级与按钮间距。
 */
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    /** 紧凑模式，用于卡片内部 */
    compact?: boolean;
  }>(),
  { description: '', compact: false }
);
</script>

<style lang="scss" scoped>
.mkt-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--app-space-2);
  padding: var(--app-space-6) var(--app-space-4);
  text-align: center;
  min-width: 0;
}

.mkt-empty--compact {
  padding: var(--app-space-4) var(--app-space-3);
}

.mkt-empty__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  line-height: 1;
  color: var(--app-text-muted);
  opacity: 0.55;
}

.mkt-empty__title {
  margin: 0;
  font-size: var(--app-font-sm);
  font-weight: 500;
  color: var(--app-text-title);
}

.mkt-empty__desc {
  margin: 0;
  max-width: 420px;
  font-size: var(--app-font-xs);
  line-height: 1.6;
  color: var(--app-text-muted);
}

.mkt-empty__action {
  margin-top: var(--app-space-1);
}
</style>
