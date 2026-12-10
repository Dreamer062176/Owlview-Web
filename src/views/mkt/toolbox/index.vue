<template>
  <PageShell
    title="创作工具"
    description="成片主链路之外的单点工具，按需进入即可。日常出片请走「出片」分组的商品库 → AI 成片 → 发布中心。"
  >
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <SectionCard v-for="tool in tools" :key="tool.path">
        <div class="flex items-start gap-4">
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--app-radius-control)] bg-[var(--app-accent-soft)] text-[18px] text-[var(--app-accent-strong)]"
          >
            <component :is="tool.icon" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <h3 class="m-0 text-[var(--app-font-md)] font-semibold text-[var(--app-text-title)]">{{ tool.title }}</h3>
              <a-tag :color="tool.tagColor">{{ tool.tag }}</a-tag>
            </div>
            <p class="m-0 mt-1 text-[var(--app-font-sm)] leading-6 text-[var(--app-text-muted)]">{{ tool.description }}</p>
            <a-button type="primary" ghost size="small" class="mt-3" @click="router.push(tool.path)">
              进入{{ tool.title }}
            </a-button>
          </div>
        </div>
      </SectionCard>
    </div>

    <SectionCard title="为什么这些工具不放在侧栏" description="侧栏只保留每天都要走的闭环，单点工具放这里按需取用。">
      <ul class="m-0 space-y-2 pl-5 text-sm leading-6 text-[var(--app-text-muted)]">
        <li>侧栏项越多，新同事越难判断「我该从哪儿开始」，闭环链路必须一眼可见。</li>
        <li>单点工具使用频次低，但每次都要用，放在聚合页既不占位也不会被遗忘。</li>
        <li>后续新增工具只需要在这里加一张卡，不改变侧栏结构。</li>
      </ul>
    </SectionCard>
  </PageShell>
</template>

<script setup lang="ts">
import {
  BgColorsOutlined,
  FileTextOutlined,
  ToolOutlined,
  VideoCameraAddOutlined
} from '@ant-design/icons-vue';
import { useRouter } from 'vue-router';
import PageShell from '@/components/mkt/PageShell.vue';
import SectionCard from '@/components/mkt/SectionCard.vue';

const router = useRouter();

const tools = [
  {
    title: '模板成片',
    path: '/mkt-asset/template',
    icon: VideoCameraAddOutlined,
    tag: 'ffmpeg',
    tagColor: 'processing',
    description: '上传素材套用后台配置的模板，批量产出统一风格成片，不消耗 AI 生成额度。'
  },
  {
    title: '平台文案',
    path: '/mkt-asset/copy',
    icon: FileTextOutlined,
    tag: '合规扫描',
    tagColor: 'success',
    description: '按平台规格生成标题与正文，并先跑一遍违禁词与极限词扫描，降低驳回率。'
  },
  {
    title: '工具箱',
    path: '/mkt-asset/tool',
    icon: ToolOutlined,
    tag: '单点能力',
    tagColor: 'default',
    description: '去水印、抠图、视频转码等零散能力集合，用完即走，不进入项目流程。'
  },
  {
    title: '精简画布',
    path: '/mkt-asset/canvas',
    icon: BgColorsOutlined,
    tag: '可视化编排',
    tagColor: 'warning',
    description: '用节点连线自由编排生图、生视频与文本，适合非标准流程的探索性创作。'
  }
];
</script>
