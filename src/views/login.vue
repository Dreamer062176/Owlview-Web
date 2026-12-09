<template>
  <div class="login" :class="{ 'is-fullscreen': isFullscreen }">
    <!-- 全屏背景舞台（方案 A：配置了图片/视频时全屏轮播，未配置时为深蓝柔光渐变） -->
    <ShowcaseStage v-if="isFullscreen" :player="player" strong-scrim />

    <header class="login-topbar">
      <router-link to="/" class="topbar-brand">
        <img src="/owlview-mark.png" alt="" class="topbar-mark" />
        <span>{{ brandTitle }}</span>
      </router-link>
      <router-link to="/" class="topbar-link">返回官网首页</router-link>
    </header>

    <div class="login-shell">
      <!-- 左侧：分栏画框模式（split）或全屏模式下的品牌/作品展示区 -->
      <section class="login-brand" :class="{ 'is-split-media': !isFullscreen && player.count.value > 0 }">
        <ShowcaseStage v-if="!isFullscreen && player.count.value > 0" :player="player" framed />

        <div class="brand-content">
          <div>
            <span class="brand-pill">
              {{ player.current.value?.tag || brandTitle }}
            </span>
            <h1 class="brand-title">
              {{ player.current.value?.title || brandSubtitle }}
            </h1>
            <p class="brand-desc">
              {{
                player.current.value?.subtitle ||
                '聚焦「商品货盘 → AI 四环节成片 → 多平台直发与挂车」主闭环，支持精简画布编排、模板口播渲染与数据复盘。'
              }}
            </p>
          </div>

          <div v-if="player.count.value === 0" class="brand-fallback-extra">
            <div class="brand-highlights">
              <span v-for="item in highlights" :key="item" class="highlight-chip">{{ item }}</span>
            </div>
            <div class="brand-metrics">
              <article v-for="item in quickStats" :key="item.label" class="metric-card">
                <strong>{{ item.value }}</strong>
                <span>{{ item.label }}</span>
              </article>
            </div>
          </div>

          <div v-else class="showcase-controls">
            <div class="progress-bars">
              <button
                v-for="(item, idx) in player.items.value"
                :key="item.id"
                type="button"
                class="progress-track"
                :aria-label="`切换到第 ${idx + 1} 条展示`"
                @click="player.goTo(idx)"
              >
                <span
                  class="progress-fill"
                  :class="{
                    'is-done': idx < player.index.value,
                    'is-active': idx === player.index.value,
                    'is-running': idx === player.index.value && player.running.value
                  }"
                  :style="
                    idx === player.index.value
                      ? { animationDuration: `${player.currentDurationMs.value}ms` }
                      : undefined
                  "
                  @animationend="idx === player.index.value && player.advance()"
                />
              </button>
            </div>
            <button type="button" class="pause-btn" @click="player.togglePause">
              {{ player.paused.value ? '继续播放' : '暂停轮播' }}
            </button>
          </div>
        </div>
      </section>

      <!-- 右侧：登录/注册卡片 -->
      <div class="login-card-wrap">
        <AuthFormCard
          :initial-mode="initialMode"
          :brand-title-override="player.settings.value.brandTitle"
          :redirect-path="redirect"
        />
      </div>
    </div>

    <div class="el-login-footer">
      <span>Copyright © {{ currentYear }} {{ brandCopyright }} All Rights Reserved.</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import AuthFormCard from '@/components/Landing/AuthFormCard.vue';
import ShowcaseStage from '@/components/Landing/ShowcaseStage.vue';
import { useLandingShowcase } from '@/components/Landing/useLandingShowcase';

const defaultTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const defaultBrandTitle = import.meta.env.VITE_APP_LOGO_TITLE || defaultTitle;
const defaultBrandSubtitle = import.meta.env.VITE_APP_SUBTITLE || 'AI 电商短视频创作与多平台发布平台';
const brandCopyright = import.meta.env.VITE_APP_COPYRIGHT || defaultBrandTitle;
const currentYear = new Date().getFullYear();

const quickStats = [
  { label: '核心闭环', value: '选品 → 成片 → 发布' },
  { label: '多端协同', value: 'Web + 移动 H5' },
  { label: '安全护栏', value: '额度幂等 · 合规扫描' }
];
const highlights = ['AI 四环节成片', '精简画布编排', '多平台直发/挂车', '深浅色主题'];

const router = useRouter();
const player = useLandingShowcase();

const redirect = ref('/mkt/home');
const initialMode = ref<'login' | 'register'>('login');

const brandTitle = computed(() => player.settings.value.brandTitle || defaultBrandTitle);
const brandSubtitle = computed(() => player.settings.value.brandSubtitle || defaultBrandSubtitle);
const isFullscreen = computed(() => player.settings.value.layoutMode !== 'split');

watch(
  () => router.currentRoute.value,
  (newRoute: any) => {
    const raw = newRoute.query?.redirect;
    redirect.value = typeof raw === 'string' && raw ? decodeURIComponent(raw) : '/mkt/home';
    initialMode.value = newRoute.query?.tab === 'register' ? 'register' : 'login';
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.login {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 84px 24px 72px;
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 12%, rgba(53, 109, 255, 0.22), transparent 24%),
    radial-gradient(circle at 88% 18%, rgba(14, 165, 233, 0.18), transparent 24%),
    linear-gradient(135deg, #071120 0%, #0f1b33 42%, #15345f 100%);
}

.login-topbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 20;
  height: 64px;
  padding: 0 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.topbar-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #f8fbff;
  font-size: 15px;
  font-weight: 700;
  text-decoration: none;
}

.topbar-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #ffffff;
}

.topbar-link {
  padding: 7px 14px;
  border-radius: 999px;
  color: rgba(241, 245, 249, 0.9);
  font-size: 13px;
  text-decoration: none;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(12px);
  transition: background 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.18);
  }
}

.login-shell {
  position: relative;
  z-index: 10;
  width: min(1180px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(360px, 440px);
  gap: 28px;
  align-items: stretch;
}

.login-brand {
  position: relative;
  overflow: hidden;
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 30px 80px rgba(2, 8, 23, 0.34);
  backdrop-filter: blur(16px);
  color: #eef4ff;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02)),
    linear-gradient(135deg, rgba(53, 109, 255, 0.28), rgba(15, 23, 42, 0.34));
}

.login.is-fullscreen .login-brand {
  background: linear-gradient(180deg, rgba(10, 18, 34, 0.38), rgba(10, 18, 34, 0.56));
}

.brand-content {
  position: relative;
  z-index: 8;
  height: 100%;
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 28px;
}

.brand-pill {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.94);
  font-size: 12px;
  letter-spacing: 0.06em;
}

.brand-title {
  margin: 20px 0 14px;
  font-size: clamp(32px, 3.8vw, 48px);
  line-height: 1.12;
  letter-spacing: -0.03em;
  text-shadow: 0 2px 24px rgba(0, 0, 0, 0.28);
}

.brand-desc {
  margin: 0;
  max-width: 560px;
  color: rgba(226, 232, 240, 0.9);
  font-size: 15px;
  line-height: 1.8;
}

.brand-highlights {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 24px;
}

.highlight-chip {
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #f8fbff;
  font-size: 13px;
}

.brand-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  padding: 16px 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  gap: 6px;

  strong {
    font-size: 20px;
    color: #fff;
  }

  span {
    color: rgba(226, 232, 240, 0.78);
    font-size: 12.5px;
  }
}

.showcase-controls {
  display: flex;
  align-items: center;
  gap: 14px;
}

.progress-bars {
  flex: 1;
  display: flex;
  gap: 8px;
}

.progress-track {
  position: relative;
  flex: 1;
  height: 4px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.24);
  overflow: hidden;
  cursor: pointer;
}

.progress-fill {
  position: absolute;
  inset: 0;
  width: 0;
  background: #ffffff;
  border-radius: inherit;

  &.is-done {
    width: 100%;
  }

  &.is-active {
    width: 100%;
    transform-origin: left center;
    animation-name: showcase-progress;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
    animation-play-state: paused;
  }

  &.is-running {
    animation-play-state: running;
  }
}

@keyframes showcase-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.pause-btn {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(15, 23, 42, 0.42);
  color: rgba(248, 250, 252, 0.92);
  font-size: 12px;
  cursor: pointer;
  backdrop-filter: blur(8px);
}

.login-card-wrap {
  display: flex;
  align-items: center;
}

.el-login-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 10;
  height: 40px;
  line-height: 40px;
  text-align: center;
  color: rgba(226, 232, 240, 0.72);
  font-size: 12px;
  letter-spacing: 0.06em;
}

@media (max-width: 960px) {
  .login {
    padding: 76px 14px 64px;
  }

  .login-shell {
    grid-template-columns: 1fr;
  }

  .brand-content {
    padding: 28px 22px;
  }

  .brand-metrics {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .login-brand {
    display: none;
  }
}
</style>
