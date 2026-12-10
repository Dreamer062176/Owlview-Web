<template>
  <main class="cinema-stage">
    <ShowcaseStage :player="player" />

    <!-- 完全透明悬浮顶栏（Pro 同款，不截断背景画面） -->
    <header class="stage-header" :class="{ 'is-brand-hidden': !showBrand }">
      <div v-if="showBrand" class="header-brand">
        <img src="/owlview-mark.png" alt="" class="brand-mark" />
        <span class="brand-name">{{ brandTitle }}</span>
        <span class="brand-slogan">{{ brandSlogan }}</span>
      </div>
      <div class="header-actions">
        <button type="button" class="nav-text-btn" @click="openCard('login')">登录</button>
        <button type="button" class="nav-glass-btn" @click="openCard('register')">免费注册</button>
      </div>
    </header>

    <!-- 中央舞台：单行巨幕大字 + 琥珀高光词轮换 + 胶囊 ⇄ 原地展开暗色登录卡 -->
    <section class="stage-center">
      <span v-if="showPill" class="stage-pill" :class="{ 'is-hidden': cardOpen }">
        <span class="pill-dot" />
        {{ pillText }}
      </span>

      <h1 v-if="showHeroTitle" class="stage-title" :class="{ 'is-lifted': cardOpen }">
        <template v-if="customHeroTitle">
          {{ customHeroTitle }}
        </template>
        <template v-else>
          {{ heroPrefix }}<span class="swap-slot">
            <span
              v-for="(word, idx) in swapWords"
              :key="`${idx}-${word}`"
              class="swap-word"
              :class="{ 'is-hidden': idx !== wordIdx }"
            >
              {{ word }}
            </span>
          </span>
        </template>
      </h1>

      <p v-if="showHeroSubtitle" class="stage-subtitle" :class="{ 'is-hidden': cardOpen }">
        {{ heroSubtitle }}
      </p>

      <!-- Pro 同款暗色磨砂胶囊 ⇄ 原地展开暗色登录/注册卡 -->
      <div v-show="showIdeaDock || cardOpen" class="dock-wrap">
        <div class="idea-dock" :class="{ 'is-open': cardOpen }">
          <!-- 收起态：胶囊输入框 -->
          <form v-show="!cardOpen" class="dock-capsule" @submit.prevent="openCard('register')">
            <input
              v-model="idea"
              type="text"
              class="capsule-input"
              placeholder="写下你的商品卖点或画面想法…"
              aria-label="写下你的商品卖点或画面想法"
            />
            <button type="submit" class="capsule-cta">
              <span>开始创作</span>
              <span class="cta-arrow">→</span>
            </button>
          </form>

          <!-- 展开态：深色毛玻璃登录/注册卡片 -->
          <div v-if="cardOpen" class="dock-card">
            <AuthFormCard
              dark-stage
              closable
              :initial-mode="authMode"
              :brand-title-override="player.settings.value.brandTitle"
              :carry-idea="idea.trim()"
              :redirect-path="redirectPath"
              @mode-change="(m) => (authMode = m)"
              @close="cardOpen = false"
              @success="cardOpen = false"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 底部：左下作品字幕 +「做同款」；右下 2px 极细分段进度条 + 1/N -->
    <footer v-if="player.current.value" class="stage-footer">
      <div class="caption-box">
        <span class="caption-eyebrow">
          ✦ {{ player.current.value.tag || '这段画面，由 AI 营销生成' }}
        </span>
        <p class="caption-quote">
          “{{ player.current.value.title || player.current.value.subtitle || brandTitle }}”
        </p>
        <button type="button" class="same-btn" @click="handleSame">
          <span>✦</span>
          <span>做同款</span>
        </button>
      </div>

      <div v-if="player.count.value > 1" class="progress-box" :class="{ 'is-hidden': cardOpen }">
        <div class="progress-segments">
          <button
            v-for="(item, idx) in player.items.value"
            :key="item.id"
            type="button"
            class="seg-btn"
            :aria-label="`第 ${idx + 1} 条，共 ${player.count.value} 条`"
            @click="player.goTo(idx)"
          >
            <span class="seg-track">
              <b
                :key="`${idx}-${player.index.value}`"
                class="seg-fill"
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
            </span>
          </button>
        </div>
        <span class="progress-counter">{{ player.index.value + 1 }} / {{ player.count.value }}</span>
      </div>
    </footer>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AuthFormCard from '@/components/Landing/AuthFormCard.vue';
import ShowcaseStage from '@/components/Landing/ShowcaseStage.vue';
import { useLandingShowcase } from '@/components/Landing/useLandingShowcase';

const props = withDefaults(
  defineProps<{
    defaultOpen?: boolean;
    defaultMode?: 'login' | 'register';
    redirectPath?: string;
  }>(),
  {
    defaultOpen: false,
    defaultMode: 'login',
    redirectPath: '/mkt-workbench/home'
  }
);

const defaultTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const defaultBrandTitle = import.meta.env.VITE_APP_LOGO_TITLE || defaultTitle;

const player = useLandingShowcase();

const brandTitle = computed(() => player.settings.value.brandTitle || defaultBrandTitle);
const brandSlogan = computed(() => player.settings.value.brandSubtitle || '让每一件好物，都有高光时刻。');
const customHeroTitle = computed(() => player.settings.value.heroTitle || '');
const heroSubtitle = computed(
  () =>
    player.settings.value.heroSubtitle ||
    '写下商品卖点与画面灵感，AI 帮你生成脚本、分镜与成片，一键直发多平台并挂车转化。'
);

const showBrand = computed(() => player.settings.value.showBrand !== false);
const showPill = computed(() => player.settings.value.showPill !== false);
const showHeroTitle = computed(() => player.settings.value.showHeroTitle !== false);
const showHeroSubtitle = computed(() => player.settings.value.showHeroSubtitle !== false);
const showIdeaDock = computed(() => player.settings.value.showIdeaDock !== false);

const DEFAULT_HERO_PREFIX = '从一件商品，到一条';
const DEFAULT_HERO_SWAP_WORDS = ['爆款。', '大片。', '短片。'];
const DEFAULT_HERO_PILL = 'AI 电商短视频创作平台';

const pillText = computed(() => (player.settings.value.heroPill || '').trim() || DEFAULT_HERO_PILL);
const heroPrefix = computed(() => (player.settings.value.heroPrefix || '').trim() || DEFAULT_HERO_PREFIX);

/** 轮换词支持中英文逗号分隔；缺标点时补句号，最多 6 个 */
const swapWords = computed(() => {
  const raw = (player.settings.value.heroSwapWords || '').trim();
  if (!raw) return DEFAULT_HERO_SWAP_WORDS;
  const words = raw
    .split(/[,，]/)
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, 6)
    .map((w) => (/[。！？!?…]$/.test(w) ? w : `${w}。`));
  return words.length ? words : DEFAULT_HERO_SWAP_WORDS;
});

const wordIdx = ref(0);
let swapTimer: number | undefined;

// 配置变更后重置轮换下标，避免下标越界导致所有词都被隐藏
watch(swapWords, () => {
  wordIdx.value = 0;
});

const cardOpen = ref(props.defaultOpen);
const authMode = ref<'login' | 'register'>(props.defaultMode);
const idea = ref('');

watch(
  () => props.defaultOpen,
  (val) => {
    cardOpen.value = val;
  }
);
watch(
  () => props.defaultMode,
  (val) => {
    authMode.value = val;
  }
);

const openCard = (mode: 'login' | 'register') => {
  authMode.value = mode;
  cardOpen.value = true;
};

const handleSame = () => {
  const cur = player.current.value;
  if (cur) {
    idea.value = cur.subtitle || cur.title || '';
  }
  openCard('register');
};

const onKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && cardOpen.value) {
    cardOpen.value = false;
  }
};

onMounted(() => {
  swapTimer = window.setInterval(() => {
    wordIdx.value = (wordIdx.value + 1) % swapWords.value.length;
  }, 2800);
  window.addEventListener('keydown', onKeyDown);
});

onBeforeUnmount(() => {
  window.clearInterval(swapTimer);
  window.removeEventListener('keydown', onKeyDown);
});
</script>

<style lang="scss" scoped>
.cinema-stage {
  position: relative;
  width: 100%;
  height: 100svh;
  min-height: 620px;
  overflow: hidden;
  background: #101012;
  color: #fafafa;
}

.stage-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 20;
  height: 72px;
  padding: 0 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 品牌区关闭时让右上按钮贴右，不留空位 */
.stage-header.is-brand-hidden {
  justify-content: flex-end;
}

.brand-mark {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: #ffffff;
}

.brand-name {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #ffffff;
}

.brand-slogan {
  margin-left: 4px;
  padding-left: 12px;
  border-left: 1px solid rgba(255, 255, 255, 0.22);
  color: rgba(255, 255, 255, 0.68);
  font-size: 13px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-text-btn {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: #fafafa;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.16s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
  }
}

.nav-glass-btn {
  height: 36px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.1);
  color: #fafafa;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  backdrop-filter: blur(16px);
  transition: background 0.16s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.18);
  }
}

.stage-center {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 20px 8svh;
}

.stage-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 28px;
  padding: 0 13px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  color: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  letter-spacing: 0.1em;
  transition: opacity 0.2s ease;

  &.is-hidden {
    opacity: 0;
    pointer-events: none;
  }
}

.pill-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #f5a640;
}

.stage-title {
  margin: 20px 0 0;
  text-align: center;
  font-size: clamp(36px, 5.4vw, 74px);
  line-height: 1.08;
  font-weight: 700;
  letter-spacing: -0.035em;
  color: #fafafa;
  text-shadow: 0 2px 30px rgba(0, 0, 0, 0.38);
  transition: transform 0.44s cubic-bezier(0.32, 0.72, 0, 1);

  &.is-lifted {
    transform: translateY(-10px) scale(0.84);
  }
}

.swap-slot {
  display: inline-grid;
  text-align: left;
  color: #f5a640;
}

.swap-word {
  grid-column: 1;
  grid-row: 1;
  transition:
    opacity 0.32s ease,
    transform 0.42s cubic-bezier(0.23, 1, 0.32, 1),
    filter 0.32s ease;

  &.is-hidden {
    opacity: 0;
    transform: translateY(0.18em);
    filter: blur(6px);
  }
}

.stage-subtitle {
  margin: 16px auto 0;
  max-width: 580px;
  text-align: center;
  color: rgba(255, 255, 255, 0.74);
  font-size: clamp(14px, 1.4vw, 16.5px);
  line-height: 1.65;
  text-shadow: 0 1px 18px rgba(0, 0, 0, 0.35);
  transition: opacity 0.2s ease;

  &.is-hidden {
    opacity: 0;
    pointer-events: none;
  }
}

.dock-wrap {
  margin-top: 32px;
  width: 100%;
  display: flex;
  justify-content: center;
}

.idea-dock {
  width: min(600px, calc(100vw - 32px));
  border-radius: 31px;
  background: rgba(24, 24, 26, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.13);
  box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(24px) saturate(150%);
  transition:
    width 0.44s cubic-bezier(0.32, 0.72, 0, 1),
    border-radius 0.44s cubic-bezier(0.32, 0.72, 0, 1);

  &.is-open {
    width: min(420px, calc(100vw - 32px));
    border-radius: 28px;
  }
}

.dock-capsule {
  height: 62px;
  padding: 6px 6px 6px 24px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.capsule-input {
  min-width: 0;
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  color: #fafafa;
  font-size: 15.5px;

  &::placeholder {
    color: rgba(255, 255, 255, 0.56);
  }
}

.capsule-cta {
  height: 100%;
  padding: 0 24px;
  border: none;
  border-radius: 999px;
  background: #fafafa;
  color: #111113;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: opacity 0.16s ease;

  &:hover {
    opacity: 0.9;

    .cta-arrow {
      transform: translateX(2px);
    }
  }
}

.cta-arrow {
  transition: transform 0.2s ease;
}

.dock-card {
  padding: 24px;
}

.stage-footer {
  position: absolute;
  left: 32px;
  right: 32px;
  bottom: 28px;
  z-index: 12;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
}

.caption-box {
  max-width: 460px;
}

.caption-eyebrow {
  display: block;
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.62);
}

.caption-quote {
  margin: 5px 0 10px;
  font-size: 14px;
  color: #fafafa;
  text-shadow: 0 1px 12px rgba(0, 0, 0, 0.45);
}

.same-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.1);
  color: #fafafa;
  font-size: 12px;
  cursor: pointer;
  backdrop-filter: blur(12px);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background 0.16s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.2);
  }
}

.progress-box {
  display: flex;
  align-items: center;
  gap: 10px;
  transition: opacity 0.18s ease;

  &.is-hidden {
    opacity: 0;
    pointer-events: none;
  }
}

.progress-segments {
  display: flex;
  gap: 5px;
}

.seg-btn {
  height: 20px;
  width: 26px;
  padding: 0;
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  cursor: pointer;

  &:hover .seg-track {
    height: 4px;
  }
}

.seg-track {
  position: relative;
  display: block;
  width: 100%;
  height: 2px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.24);
  overflow: hidden;
  transition: height 0.12s ease;
}

.seg-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: #fafafa;
  border-radius: inherit;
  transform: scaleX(0);

  &.is-done {
    transform: scaleX(1);
  }

  &.is-active {
    animation-name: seg-fill-anim;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
    animation-play-state: paused;
  }

  &.is-running {
    animation-play-state: running;
  }
}

@keyframes seg-fill-anim {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.progress-counter {
  min-width: 34px;
  text-align: right;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.68);
}

@media (max-width: 768px) {
  .stage-header {
    padding: 0 16px;
  }

  .brand-slogan {
    display: none;
  }

  .stage-footer {
    left: 16px;
    right: 16px;
    bottom: 20px;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}
</style>
