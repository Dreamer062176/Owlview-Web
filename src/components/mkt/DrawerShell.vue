<template>
  <a-drawer
    :open="open"
    :width="width"
    :title="title"
    :mask-closable="maskClosable"
    :body-style="{ padding: 0 }"
    @close="handleCancel"
  >
    <template v-if="$slots.extra" #extra>
      <slot name="extra" />
    </template>

    <div class="mkt-drawer__body">
      <slot />
    </div>

    <template v-if="showFooter" #footer>
      <slot name="footer">
        <div class="mkt-drawer__footer">
          <a-button @click="handleCancel">{{ cancelText }}</a-button>
          <a-button type="primary" :loading="confirmLoading" :disabled="confirmDisabled" @click="emit('confirm')">
            {{ confirmText }}
          </a-button>
        </div>
      </slot>
    </template>
  </a-drawer>
</template>

<script setup lang="ts">
/**
 * 商户侧抽屉外框：统一头部、滚动区与底部操作条。
 * 需要自定义底部时用 #footer 覆盖；不需要底部时传 show-footer=false。
 */
withDefaults(
  defineProps<{
    open: boolean;
    title?: string;
    width?: string | number;
    confirmText?: string;
    cancelText?: string;
    confirmLoading?: boolean;
    confirmDisabled?: boolean;
    maskClosable?: boolean;
    showFooter?: boolean;
  }>(),
  {
    title: '',
    width: 480,
    confirmText: '保存',
    cancelText: '取消',
    confirmLoading: false,
    confirmDisabled: false,
    maskClosable: false,
    showFooter: true
  }
);

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [];
  cancel: [];
}>();

const handleCancel = () => {
  emit('update:open', false);
  emit('cancel');
};
</script>

<style lang="scss" scoped>
.mkt-drawer__body {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-4);
  padding: var(--app-space-4);
  min-width: 0;
}

.mkt-drawer__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--app-space-2);
}
</style>
