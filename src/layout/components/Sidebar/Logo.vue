<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <transition :enter-active-class="animateConfig.logoAnimate.enter" mode="out-in">
      <router-link :key="collapse ? 'collapse' : 'expand'" class="sidebar-logo-link" to="/mkt-workbench/home">
        <span class="owl-mark">
          <span class="owl-beam" />
          <span class="owl-text">{{ logoMark }}</span>
        </span>
        <div v-if="!collapse" class="owl-brand-meta">
          <h1 class="sidebar-title">{{ logoTitle }}</h1>
        </div>
      </router-link>
    </transition>
  </div>
</template>

<script setup lang="ts">
import animateConfig from '@/animate';

const logoTitle = import.meta.env.VITE_APP_LOGO_TITLE || import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const logoMark = import.meta.env.VITE_APP_LOGO_MARK || logoTitle.slice(0, 2).toUpperCase();

defineProps({
  collapse: {
    type: Boolean,
    required: true
  }
});
</script>

<style lang="scss" scoped>
.sidebar-logo-container {
  position: relative;
  flex-shrink: 0;
  height: 48px;
  padding: 0 10px;
  margin-top: 8px;
  background: transparent;
  overflow: hidden;

  .sidebar-logo-link {
    height: 100%;
    width: 100%;
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    align-items: center !important;
    justify-content: flex-start;
    gap: 10px;
    padding: 0 12px;
    border-radius: 8px;
    background: transparent;
    border: none;
    transition: opacity 0.2s ease;

    &:hover {
      opacity: 0.85;
    }
  }

  .owl-mark {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: linear-gradient(135deg, #1677ff, #4096ff);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    flex-shrink: 0;
  }

  .owl-beam {
    position: absolute;
    right: -2px;
    top: -2px;
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: var(--app-beam, #f59e0b);
    box-shadow: 0 0 8px rgba(245, 158, 11, 0.7);
  }

  .sidebar-title {
    margin: 0;
    color: var(--app-text-title);
    font-weight: 600;
    line-height: 1;
    font-size: 14px;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }

  &.collapse .sidebar-logo-link {
    justify-content: center;
    padding: 0;
  }
}

html.dark .sidebar-logo-container .owl-mark {
  background: #f5f5f5;
  color: #171717;
}
</style>
