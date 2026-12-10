<template>
  <section class="mkt-section">
    <header v-if="title || description || $slots.extra" class="mkt-section__head">
      <div class="mkt-section__intro">
        <h2 v-if="title" class="mkt-section__title">{{ title }}</h2>
        <p v-if="description" class="mkt-section__desc">{{ description }}</p>
      </div>
      <div v-if="$slots.extra" class="mkt-section__extra">
        <slot name="extra" />
      </div>
    </header>
    <div class="mkt-section__body" :class="{ 'mkt-section__body--flush': flush }">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
/**
 * 商户侧分区卡片：统一卡片圆角、描边、内边距与标题层级。
 * 替代各页手写的 a-card :bordered="false" + 自定义 padding。
 */
withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    /** 内容区去掉内边距，用于整块表格或画廊 */
    flush?: boolean;
  }>(),
  { title: '', description: '', flush: false }
);
</script>

<style lang="scss" scoped>
.mkt-section {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-card);
  background: var(--app-surface-bg);
}

.mkt-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-3);
  flex-wrap: wrap;
  padding: var(--app-space-4) var(--app-space-4) 0;
}

.mkt-section__intro {
  min-width: 0;
}

.mkt-section__title {
  margin: 0;
  font-size: var(--app-font-md);
  font-weight: 600;
  line-height: 1.4;
  color: var(--app-text-title);
}

.mkt-section__desc {
  margin: var(--app-space-1) 0 0;
  font-size: var(--app-font-xs);
  line-height: 1.5;
  color: var(--app-text-muted);
}

.mkt-section__extra {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
  flex-shrink: 0;
}

.mkt-section__body {
  padding: var(--app-space-4);
  min-width: 0;
}

.mkt-section__body--flush {
  padding: 0;
}

.mkt-section__head + .mkt-section__body {
  padding-top: var(--app-space-3);
}
</style>
