<template>
  <div class="mkt-page" :class="{ 'mkt-page--narrow': narrow }">
    <header v-if="title || description || $slots.actions" class="mkt-page__head">
      <div class="mkt-page__intro">
        <h1 v-if="title" class="mkt-page__title">{{ title }}</h1>
        <p v-if="description" class="mkt-page__desc">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="mkt-page__actions">
        <slot name="actions" />
      </div>
    </header>
    <div class="mkt-page__body">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 商户侧页面外框：唯一负责页面外边距、标题区与分区间距。
 * 使用本组件后，页面根节点不要再套 app-container 或重复写 p-5 / space-y-5。
 */
withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    /** 内容居中并限制 1280px，适合成片、工作台类页面 */
    narrow?: boolean;
  }>(),
  { title: '', description: '', narrow: false }
);
</script>

<style lang="scss" scoped>
.mkt-page {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-5);
  padding: var(--app-space-4);
  min-width: 0;
}

.mkt-page--narrow {
  max-width: 1280px;
  margin: 0 auto;
}

.mkt-page__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--app-space-4);
  flex-wrap: wrap;
}

.mkt-page__intro {
  min-width: 0;
}

.mkt-page__title {
  margin: 0;
  font-size: var(--app-font-xl);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: var(--app-text-title);
}

.mkt-page__desc {
  margin: var(--app-space-1) 0 0;
  font-size: var(--app-font-sm);
  line-height: 1.5;
  color: var(--app-text-muted);
}

.mkt-page__actions {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
  flex-wrap: wrap;
}

.mkt-page__body {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-4);
  min-width: 0;
}

@media (max-width: 768px) {
  .mkt-page {
    padding: var(--app-space-3);
    gap: var(--app-space-4);
  }

  .mkt-page__title {
    font-size: var(--app-font-lg);
  }
}
</style>
