<template>
  <div class="mkt-toolbar">
    <div class="mkt-toolbar__left">
      <slot />
    </div>
    <div v-if="$slots.right" class="mkt-toolbar__right">
      <slot name="right" />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 商户侧工具栏：左侧筛选/搜索，右侧主操作。
 * 统一高度与换行行为，避免各页各写一套 flex 导致对齐不一致。
 */
</script>

<style lang="scss" scoped>
.mkt-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-3);
  flex-wrap: wrap;
  min-width: 0;
}

.mkt-toolbar__left {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
  flex-wrap: wrap;
  min-width: 0;
}

.mkt-toolbar__right {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
  flex-wrap: wrap;
  margin-left: auto;
}

:deep(.ant-btn) {
  border-radius: var(--app-radius-control);
}
</style>
