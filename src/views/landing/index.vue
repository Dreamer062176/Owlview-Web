<template>
  <div class="landing-page">
    <!-- 顶部导航 -->
    <header class="landing-nav">
      <div class="nav-inner">
        <a href="#top" class="nav-brand">
          <img src="/owlview-mark.png" alt="" class="nav-mark" />
          <span class="nav-title">{{ brandTitle }}</span>
          <span class="nav-slogan">AI 电商短视频创作与多平台发布平台</span>
        </a>
        <div class="nav-actions">
          <button type="button" class="nav-ghost-btn" @click="openAuth('login')">登录</button>
          <button type="button" class="nav-primary-btn" @click="openAuth('register')">免费试用</button>
        </div>
      </div>
    </header>

    <!-- 首屏全屏多媒体舞台（支持图片/视频轮播 + 无配置时深蓝渐变兜底） -->
    <section id="top" class="hero-stage">
      <ShowcaseStage :player="player" strong-scrim />

      <div class="hero-content">
        <span class="hero-badge">AI 电商短视频 · 全链路创作与分发</span>
        <h1 class="hero-title">{{ heroTitle }}</h1>
        <p class="hero-subtitle">{{ heroSubtitle }}</p>

        <div class="hero-cta-row">
          <button type="button" class="cta-primary" @click="openAuth('register')">
            免费试用
          </button>
          <button type="button" class="cta-secondary" @click="openAuth('login')">
            登录工作台
          </button>
        </div>

        <div class="hero-chips">
          <span v-for="chip in highlights" :key="chip" class="hero-chip">{{ chip }}</span>
        </div>
      </div>

      <!-- 底部作品文案与轮播进度条（仅当配置了图片/视频素材时展示） -->
      <div v-if="player.current.value" class="hero-showcase-bar">
        <div class="showcase-caption">
          <span v-if="player.current.value.tag" class="caption-tag">{{ player.current.value.tag }}</span>
          <div class="caption-title">{{ player.current.value.title }}</div>
          <p v-if="player.current.value.subtitle" class="caption-sub">{{ player.current.value.subtitle }}</p>
        </div>

        <div class="showcase-progress-wrap">
          <div class="progress-bars">
            <button
              v-for="(item, idx) in player.items.value"
              :key="item.id"
              type="button"
              class="progress-track"
              :aria-label="`切换到第 ${idx + 1} 条`"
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
          <button type="button" class="pause-pill" @click="player.togglePause">
            {{ player.paused.value ? '继续播放' : '暂停' }}
          </button>
        </div>
      </div>
    </section>

    <!-- 核心能力闭环介绍 -->
    <section class="workflow-section">
      <div class="section-inner">
        <div class="section-head">
          <span class="section-eyebrow">CORE WORKFLOW</span>
          <h2>从商品卖点到多平台挂车成片，一条闭环跑通</h2>
          <p>专为电商商家与代运营团队打造，覆盖货盘管理、AI 四环节成片、精简画布与一键分发复盘。</p>
        </div>

        <div class="workflow-grid">
          <article v-for="(step, idx) in workflowSteps" :key="step.title" class="workflow-card">
            <span class="step-index">0{{ idx + 1 }}</span>
            <h3>{{ step.title }}</h3>
            <p>{{ step.desc }}</p>
            <div class="step-tags">
              <span v-for="tag in step.tags" :key="tag">{{ tag }}</span>
            </div>
          </article>
        </div>

        <div class="bottom-cta">
          <div>
            <h3>准备好批量生产你的下一条爆款带货视频了吗？</h3>
            <p>立即免费注册或登录，进入 {{ brandTitle }} 工作台体验 AI 创作闭环。</p>
          </div>
          <div class="bottom-cta-actions">
            <button type="button" class="cta-primary" @click="openAuth('register')">立即免费试用</button>
            <button type="button" class="cta-outline" @click="openAuth('login')">已有账号登录</button>
          </div>
        </div>
      </div>
    </section>

    <footer class="landing-footer">
      <div class="footer-inner">
        <span>Copyright © {{ currentYear }} {{ brandCopyright }} All Rights Reserved.</span>
        <div class="footer-links">
          <router-link to="/login">独立登录页</router-link>
        </div>
      </div>
    </footer>

    <!-- 就地登录 / 注册弹窗 -->
    <el-dialog
      v-model="authDialogVisible"
      width="440px"
      align-center
      destroy-on-close
      class="landing-auth-dialog"
    >
      <AuthFormCard
        modal
        :initial-mode="authMode"
        :brand-title-override="player.settings.value.brandTitle"
        redirect-path="/mkt/home"
        @success="authDialogVisible = false"
      />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import AuthFormCard from '@/components/Landing/AuthFormCard.vue';
import ShowcaseStage from '@/components/Landing/ShowcaseStage.vue';
import { useLandingShowcase } from '@/components/Landing/useLandingShowcase';

const defaultTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const defaultBrandTitle = import.meta.env.VITE_APP_LOGO_TITLE || defaultTitle;
const defaultBrandSubtitle =
  import.meta.env.VITE_APP_SUBTITLE || '聚焦「商品货盘 → AI 四环节成片 → 多平台直发与挂车」主闭环，让电商团队高效日更爆款短视频。';
const brandCopyright = import.meta.env.VITE_APP_COPYRIGHT || defaultBrandTitle;
const currentYear = new Date().getFullYear();

const player = useLandingShowcase();

const brandTitle = computed(() => player.settings.value.brandTitle || defaultBrandTitle);
const heroTitle = computed(() => player.settings.value.heroTitle || '让每一件商品，都有爆款短视频');
const heroSubtitle = computed(() => player.settings.value.heroSubtitle || defaultBrandSubtitle);

const highlights = ['AI 四环节成片', '精简画布编排', '模板口播渲染', '多平台直发/挂车', '广告法合规扫描'];

const workflowSteps = [
  {
    title: '商品货盘与卖点提炼',
    desc: '统一管理商品主图、卖点与目标平台规范，内置全站广告法极限词扫描护栏，生成前即规避违规风险。',
    tags: ['商品货盘', '卖点拆解', '合规词库']
  },
  {
    title: 'AI 四环节成片与精简画布',
    desc: '从脚本、分镜到口播配音与视频渲染一键串联，支持可视化精简画布自由连接素材与 AI 节点。',
    tags: ['AI 四环节', '模板口播', '精简画布']
  },
  {
    title: '多平台直发、挂车与复盘',
    desc: '打通主流短视频与种草平台，支持定时发布、挂车带货与播放/转化数据看板复盘，Web 与移动 H5 协同。',
    tags: ['多平台直发', '挂车转化', '数据复盘']
  }
];

const authDialogVisible = ref(false);
const authMode = ref<'login' | 'register'>('login');

const openAuth = (mode: 'login' | 'register') => {
  authMode.value = mode;
  authDialogVisible.value = true;
};
</script>

<style lang="scss" scoped>
.landing-page {
  min-height: 100vh;
  background: #071120;
  color: #f8fafc;
}

.landing-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
  height: 68px;
  background: rgba(7, 17, 32, 0.56);
  backdrop-filter: blur(18px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.nav-inner {
  max-width: 1240px;
  height: 100%;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.nav-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #ffffff;
  text-decoration: none;
}

.nav-mark {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: #ffffff;
}

.nav-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.nav-slogan {
  margin-left: 6px;
  padding-left: 12px;
  border-left: 1px solid rgba(255, 255, 255, 0.18);
  color: rgba(226, 232, 240, 0.72);
  font-size: 13px;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nav-ghost-btn {
  height: 38px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.14);
  }
}

.nav-primary-btn {
  height: 38px;
  padding: 0 18px;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: #ffffff;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(37, 99, 235, 0.36);
  transition: transform 0.15s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 12px 28px rgba(37, 99, 235, 0.48);
  }
}

.hero-stage {
  position: relative;
  min-height: 92vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 112px 24px 128px;
  overflow: hidden;
}

.hero-content {
  position: relative;
  z-index: 10;
  max-width: 900px;
  margin: 0 auto;
  text-align: center;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  padding: 7px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(12px);
  color: rgba(241, 245, 249, 0.94);
  font-size: 12.5px;
  letter-spacing: 0.06em;
}

.hero-title {
  margin: 24px 0 18px;
  font-size: clamp(38px, 5.6vw, 68px);
  line-height: 1.08;
  font-weight: 800;
  letter-spacing: -0.035em;
  text-shadow: 0 4px 36px rgba(0, 0, 0, 0.36);
}

.hero-subtitle {
  margin: 0 auto;
  max-width: 680px;
  color: rgba(226, 232, 240, 0.9);
  font-size: clamp(15px, 1.8vw, 18px);
  line-height: 1.75;
}

.hero-cta-row {
  margin-top: 34px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
}

.cta-primary {
  height: 48px;
  padding: 0 28px;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 14px 32px rgba(37, 99, 235, 0.42);
  transition: transform 0.15s ease, filter 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    filter: brightness(1.06);
  }
}

.cta-secondary,
.cta-outline {
  height: 48px;
  padding: 0 26px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(15, 23, 42, 0.42);
  color: #f8fafc;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  backdrop-filter: blur(12px);
  transition: background 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.16);
  }
}

.hero-chips {
  margin-top: 32px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.hero-chip {
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: rgba(241, 245, 249, 0.9);
  font-size: 13px;
  backdrop-filter: blur(8px);
}

.hero-showcase-bar {
  position: absolute;
  left: 24px;
  right: 24px;
  bottom: 28px;
  z-index: 12;
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
}

.showcase-caption {
  max-width: 560px;
}

.caption-tag {
  display: inline-block;
  margin-bottom: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.28);
  border: 1px solid rgba(96, 165, 250, 0.4);
  color: #dbeafe;
  font-size: 11.5px;
}

.caption-title {
  font-size: 17px;
  font-weight: 600;
  color: #ffffff;
}

.caption-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(226, 232, 240, 0.8);
}

.showcase-progress-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 240px;
  flex: 0 1 340px;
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
  background: rgba(255, 255, 255, 0.26);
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
    animation-name: hero-progress;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
    animation-play-state: paused;
  }

  &.is-running {
    animation-play-state: running;
  }
}

@keyframes hero-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.pause-pill {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(15, 23, 42, 0.45);
  color: #f8fafc;
  font-size: 12px;
  cursor: pointer;
}

.workflow-section {
  position: relative;
  background: linear-gradient(180deg, #071120 0%, #0b172c 100%);
  padding: 84px 24px 92px;
}

.section-inner {
  max-width: 1200px;
  margin: 0 auto;
}

.section-head {
  text-align: center;
  max-width: 720px;
  margin: 0 auto 48px;

  .section-eyebrow {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #60a5fa;
  }

  h2 {
    margin: 12px 0 14px;
    font-size: clamp(26px, 3.2vw, 38px);
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    color: rgba(203, 213, 225, 0.8);
    font-size: 15px;
    line-height: 1.75;
  }
}

.workflow-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.workflow-card {
  padding: 28px 24px;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.09);
  display: flex;
  flex-direction: column;
  gap: 12px;

  .step-index {
    font-size: 13px;
    font-weight: 700;
    color: #60a5fa;
    letter-spacing: 0.08em;
  }

  h3 {
    margin: 0;
    font-size: 20px;
    color: #ffffff;
  }

  p {
    margin: 0;
    color: rgba(203, 213, 225, 0.82);
    font-size: 14px;
    line-height: 1.75;
    flex: 1;
  }
}

.step-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;

  span {
    padding: 5px 10px;
    border-radius: 999px;
    background: rgba(59, 130, 246, 0.14);
    border: 1px solid rgba(96, 165, 250, 0.24);
    color: #bfdbfe;
    font-size: 12px;
  }
}

.bottom-cta {
  margin-top: 48px;
  padding: 32px 34px;
  border-radius: 28px;
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.26) 0%, rgba(14, 165, 233, 0.16) 100%);
  border: 1px solid rgba(96, 165, 250, 0.26);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px;

  h3 {
    margin: 0 0 6px;
    font-size: 22px;
  }

  p {
    margin: 0;
    color: rgba(226, 232, 240, 0.82);
    font-size: 14px;
  }
}

.bottom-cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.landing-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 24px;
  background: #060e1b;
}

.footer-inner {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: rgba(148, 163, 184, 0.8);
  font-size: 12.5px;
}

.footer-links a {
  color: rgba(148, 163, 184, 0.9);
  text-decoration: none;

  &:hover {
    color: #ffffff;
  }
}

@media (max-width: 900px) {
  .nav-slogan {
    display: none;
  }

  .workflow-grid {
    grid-template-columns: 1fr;
  }
}
</style>
