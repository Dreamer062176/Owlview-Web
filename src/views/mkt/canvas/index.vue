<template>
  <div
    class="owl-canvas-stage relative h-[calc(100vh-84px)] w-full overflow-hidden"
    style="background: var(--canvas-bg, #f7f7f7)"
  >
    <!-- 1. 左上角悬浮胶囊（画布切换 + 原地改名 + 保存状态） -->
    <div class="owl-chrome-pill absolute left-4 top-4 z-20 flex items-center gap-1.5 px-2.5 py-1.5">
      <a-dropdown trigger="['click']">
        <button
          type="button"
          class="flex h-7 items-center gap-1.5 rounded-full px-2 text-xs font-medium text-[var(--app-text-title)] transition-colors hover:bg-[var(--app-accent-soft)] cursor-pointer bg-transparent border-0"
        >
          <AppstoreOutlined class="text-xs opacity-75" />
          <span class="text-[10px] opacity-60">▾</span>
        </button>
        <template #overlay>
          <a-menu @click="handleSwitchCanvas">
            <a-menu-item v-for="item in canvases" :key="item.id">
              <div class="flex w-48 items-center justify-between gap-2 text-xs">
                <span class="truncate" :class="current?.id === item.id ? 'font-semibold' : ''">{{ item.title }}</span>
                <span class="text-[10px] opacity-50">v{{ item.revision }}</span>
              </div>
            </a-menu-item>
            <a-menu-divider />
            <a-menu-item key="__new__">+ 新建空白画布</a-menu-item>
          </a-menu>
        </template>
      </a-dropdown>

      <div class="h-3.5 w-px bg-[var(--app-surface-border)]" />

      <input
        v-if="current"
        v-model="current.title"
        class="h-7 w-40 rounded-lg border-0 bg-transparent px-1.5 text-xs font-semibold text-[var(--app-text-title)] outline-none transition-colors hover:bg-[var(--app-accent-soft)] focus:bg-[var(--app-accent-soft)]"
        placeholder="未命名画布"
      />
      <span v-else class="px-1.5 text-xs text-[var(--app-text-muted)]">未命名画布</span>

      <button
        type="button"
        class="flex items-center gap-1 rounded-full bg-transparent border-0 px-2 py-0.5 text-[11px] text-[var(--app-text-muted)] cursor-pointer hover:text-[var(--app-text-title)]"
        :disabled="saving"
        @click="handleSave"
      >
        <LoadingOutlined v-if="saving" spin />
        <CheckOutlined v-else class="text-emerald-500" />
        <span>{{ saving ? '正在保存' : `已保存 v${current?.revision ?? 1}` }}</span>
      </button>
    </div>

    <!-- 2. 右上角悬浮胶囊（全流程运行 + 直发挂车） -->
    <div class="owl-chrome-pill absolute right-4 top-4 z-20 flex items-center gap-1.5 px-2 py-1.5">
      <a-button size="small" type="text" :loading="runningAll" @click="handleRunPipeline">
        <template #icon><ThunderboltOutlined /></template>
        运行全部
      </a-button>
      <div class="h-3.5 w-px bg-[var(--app-surface-border)]" />
      <a-button type="primary" size="small" class="!rounded-full !px-3.5 !font-medium" @click="publishVisible = true">
        直发并挂小黄车
      </a-button>
    </div>

    <!-- 3. 左侧居中竖排悬浮工具条（1:1 对标 OwlviewPro 左侧胶囊） -->
    <div class="owl-chrome-pill absolute left-4 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-2 px-1.5 py-2">
      <a-popover placement="rightTop" :trigger="['click']" :overlay-style="{ width: '216px' }">
        <template #content>
          <div class="space-y-1 p-0.5 text-xs">
            <div class="px-2 py-1 text-[11px] text-[var(--app-text-muted)]">添加节点到画布</div>
            <div class="owl-menu-row" @click="addNode('image_gen', '图片')">
              <span class="flex items-center gap-2"><PictureOutlined />图片生成</span>
              <span class="opacity-50">{{ canvasNodePoints }} 点</span>
            </div>
            <div class="owl-menu-row" @click="addNode('video_gen', '视频')">
              <span class="flex items-center gap-2"><VideoCameraOutlined />视频生成</span>
              <span class="opacity-50">{{ canvasVideoPoints }} 点</span>
            </div>
            <div class="owl-menu-row" @click="addNode('product', '商品')">
              <span class="flex items-center gap-2"><ShoppingOutlined />商品货盘</span>
              <span class="opacity-50">选品带图</span>
            </div>
            <div class="owl-menu-row" @click="addNode('asset', '文本 / 素材')">
              <span class="flex items-center gap-2"><FileTextOutlined />文本 / 素材</span>
              <span class="opacity-50">脚本/文件</span>
            </div>
          </div>
        </template>
        <button
          type="button"
          title="添加节点"
          class="owl-add-fab"
          :style="isDark ? { background: '#ffffff', color: '#0a0a0a' } : { background: '#1677ff', color: '#ffffff' }"
        >
          <PlusOutlined />
        </button>
      </a-popover>

      <div class="h-px w-5 bg-[var(--app-surface-border)]" />

      <a-tooltip title="自动整理布局" placement="right">
        <button type="button" class="owl-tool-btn" @click="autoLayout">
          <AppstoreOutlined />
        </button>
      </a-tooltip>

      <a-tooltip title="一键载入标准带货流水线" placement="right">
        <button type="button" class="owl-tool-btn" @click="loadSamplePipeline">
          <ThunderboltOutlined />
        </button>
      </a-tooltip>

      <a-tooltip title="清空当前画布" placement="right">
        <button type="button" class="owl-tool-btn hover:!text-red-400" @click="clearCanvas">
          <DeleteOutlined />
        </button>
      </a-tooltip>
    </div>

    <!-- 4. Vue Flow 无限点阵画布 -->
    <VueFlow
      v-model:nodes="flowNodes"
      v-model:edges="flowEdges"
      :default-viewport="{ zoom: 0.92, x: 120, y: 80 }"
      :min-zoom="0.3"
      :max-zoom="1.8"
      fit-view-on-init
      class="h-full w-full"
      @connect="handleConnect"
      @node-click="handleNodeClick"
      @pane-click="selectedNodeId = null"
    >
      <Background :pattern-color="isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)'" :gap="22" :size="1.2" />
      <Controls position="bottom-left" class="!bottom-4 !left-4" />
      <MiniMap
        v-if="showMiniMap"
        position="bottom-right"
        class="!bottom-14 !right-4"
        :node-color="isDark ? '#3f3f46' : '#a3a3a3'"
        pannable
        zoomable
      />

      <template #node-product="nodeProps">
        <MktFlowNode
          :id="nodeProps.id"
          node-type="product"
          :data="nodeProps.data"
          :selected="selectedNodeId === nodeProps.id || nodeProps.selected"
          :running="runningNodeId === nodeProps.id"
          @remove="removeNode"
          @pick-library="openLibraryModal"
        />
      </template>
      <template #node-image_gen="nodeProps">
        <MktFlowNode
          :id="nodeProps.id"
          node-type="image_gen"
          :data="nodeProps.data"
          :selected="selectedNodeId === nodeProps.id || nodeProps.selected"
          :task="latestTaskForNode(nodeProps.id)"
          :running="runningNodeId === nodeProps.id"
          :inherited-image-url="resolveUpstreamImage(nodeProps.id)"
          @remove="removeNode"
          @pick-library="openLibraryModal"
        />
      </template>
      <template #node-video_gen="nodeProps">
        <MktFlowNode
          :id="nodeProps.id"
          node-type="video_gen"
          :data="nodeProps.data"
          :selected="selectedNodeId === nodeProps.id || nodeProps.selected"
          :task="latestTaskForNode(nodeProps.id)"
          :running="runningNodeId === nodeProps.id"
          :inherited-image-url="resolveUpstreamImage(nodeProps.id)"
          @remove="removeNode"
          @publish="publishFromNode"
          @pick-library="openLibraryModal"
        />
      </template>
      <template #node-asset="nodeProps">
        <MktFlowNode
          :id="nodeProps.id"
          node-type="asset"
          :data="nodeProps.data"
          :selected="selectedNodeId === nodeProps.id || nodeProps.selected"
          :running="runningNodeId === nodeProps.id"
          @remove="removeNode"
          @pick-library="openLibraryModal"
        />
      </template>
    </VueFlow>

    <!-- 5. 空画布居中引导（1:1 复刻参考图 2：「从一个节点开始」+ 4 张方形入口卡） -->
    <div
      v-if="flowNodes.length === 0"
      class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
    >
      <div class="pointer-events-auto flex flex-col items-center px-4 text-center">
        <h2 class="m-0 text-lg font-semibold tracking-tight text-[var(--app-text-title)]">从一个节点开始</h2>
        <p class="mt-1.5 mb-6 text-xs text-[var(--app-text-muted)]">点下面的卡片，或点击左侧「+」按钮添加节点</p>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            v-for="card in starterCards"
            :key="card.type"
            type="button"
            class="owl-starter-card"
            @click="addNode(card.type, card.label)"
          >
            <component :is="card.icon" class="mb-3 text-base text-[var(--app-text-muted)]" />
            <div class="text-[13px] font-semibold text-[var(--app-text-title)]">{{ card.title }}</div>
            <div class="mt-1 text-[11px] leading-snug text-[var(--app-text-muted)]">{{ card.desc }}</div>
          </button>
        </div>

        <button
          type="button"
          class="mt-5 cursor-pointer border-0 bg-transparent text-xs text-[var(--app-text-muted)] transition-colors hover:text-[var(--app-accent-strong)]"
          @click="loadSamplePipeline"
        >
          或一键载入「商品 → 生图 → 生视频 → 归档」标准流水线 →
        </button>
      </div>
    </div>

    <!-- 6. 选中节点下方分离式浮动提示词/参数编排卡（1:1 复刻参考图 1 & 3） -->
    <transition name="el-zoom-in-bottom">
      <div
        v-if="selectedNode"
        class="owl-prompt-dock absolute bottom-5 left-1/2 z-20 w-[560px] max-w-[calc(100vw-320px)] -translate-x-1/2 rounded-2xl border p-4"
      >
        <!-- 顶部模式标题栏 -->
        <div class="mb-2.5 flex items-center justify-between text-xs text-[var(--app-text-muted)]">
          <div class="flex items-center gap-2">
            <span class="font-medium text-[var(--app-text-title)]">{{ composerModeTitle }}</span>
            <span v-if="selectedNodeEffectiveImage" class="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] text-amber-500">
              含参考图
            </span>
          </div>
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-1 text-xs text-[var(--app-text-muted)] hover:text-[var(--app-text-title)]"
            @click="selectedNodeId = null"
          >
            <CloseOutlined />
          </button>
        </div>

        <!-- 商品节点专属：快捷绑定商品库 -->
        <template v-if="selectedNode.type === 'product'">
          <div class="mb-2.5 flex items-center gap-2">
            <a-select
              v-model:value="selectedNode.data!.productId"
              allow-clear
              show-search
              placeholder="从商品库选择并自动带入封面与卖点"
              class="flex-1"
              :options="productOptions"
              :filter-option="filterProductOption"
              @change="handleProductPick"
            />
            <a-button size="small" :loading="dockUploading" @click="triggerDockUpload">上传主图</a-button>
          </div>
          <textarea
            v-model="selectedNode.data!.prompt"
            rows="2"
            class="owl-dock-textarea"
            placeholder="补充商品核心卖点、受众与拍摄风格（供下游生图/生视频节点引用）..."
          />
        </template>

        <!-- 生图 / 生视频节点：完全对标参考图 1 & 3 的提示词卡片 -->
        <template v-else-if="selectedNode.type === 'image_gen' || selectedNode.type === 'video_gen'">
          <div class="mb-2.5 flex items-center gap-2.5">
            <!-- 参考图方框（+ 上传 或 已连线/已上传缩略图） -->
            <div class="relative h-11 w-11 shrink-0">
              <img
                v-if="selectedNodeEffectiveImage"
                :src="selectedNodeEffectiveImage"
                class="h-11 w-11 rounded-xl border border-[var(--app-surface-border)] object-cover"
              />
              <button
                v-else
                type="button"
                title="上传参考图"
                class="flex h-11 w-11 items-center justify-center rounded-xl border border-dashed border-[var(--app-surface-border)] bg-[var(--app-elevated-soft-bg)] text-sm text-[var(--app-text-muted)] cursor-pointer hover:border-[var(--app-accent-strong)] hover:text-[var(--app-accent-strong)]"
                :disabled="dockUploading"
                @click="triggerDockUpload"
              >
                <LoadingOutlined v-if="dockUploading" spin />
                <PlusOutlined v-else />
              </button>
              <button
                v-if="selectedNode.data?.imageUrl"
                type="button"
                title="移除参考图"
                class="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-0 bg-black/80 text-[9px] text-white cursor-pointer"
                @click="selectedNode.data!.imageUrl = ''"
              >
                ✕
              </button>
            </div>

            <div class="min-w-0 flex-1 text-[11px] text-[var(--app-text-muted)]">
              <div v-if="selectedNode.data?.imageUrl" class="truncate text-[var(--app-text-title)]">已附加节点参考图</div>
              <div v-else-if="selectedNodeEffectiveImage" class="truncate text-amber-500">自动继承上游连线节点输出图</div>
              <div v-else>点击左侧「+」可上传参考图，或从上游节点连线传入</div>
            </div>
          </div>

          <textarea
            v-model="selectedNode.data!.prompt"
            rows="3"
            class="owl-dock-textarea"
            :placeholder="
              selectedNode.type === 'video_gen'
                ? '描述镜头怎么动、画面里发生什么。例如：镜头缓缓推近展示商品细节，自然光质感。Ctrl+Enter 生成'
                : '描述要生成的商品画面、光线与构图。例如：极简木纹桌面，柔光商业棚拍。Ctrl+Enter 生成'
            "
            @keydown.ctrl.enter.prevent="handleRunNode(selectedNode.id)"
          />

          <div class="mt-3 flex items-center justify-between gap-2 pt-1">
            <div class="flex items-center gap-2 text-xs text-[var(--app-text-muted)]">
              <span class="rounded-lg bg-[var(--app-elevated-soft-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--app-text-title)]">
                {{ selectedNode.type === 'video_gen' ? '9:16 · 5秒 · 720p' : '1:1 · 自动构图' }}
              </span>
              <a-button
                v-if="selectedNode.type === 'video_gen' && latestTaskForNode(selectedNode.id)?.outputUrl"
                size="small"
                @click="publishFromNode(latestTaskForNode(selectedNode.id)?.outputUrl)"
              >
                直发挂车
              </a-button>
            </div>

            <div class="flex items-center gap-3">
              <span class="text-xs font-medium text-[var(--app-credit)]">
                ✦ {{ selectedNode.type === 'video_gen' ? '30' : '15' }} 点
              </span>
              <button
                type="button"
                class="owl-send-btn"
                :disabled="runningNodeId === selectedNode.id || !selectedNode.data?.prompt?.trim()"
                title="生成（Ctrl+Enter）"
                @click="handleRunNode(selectedNode.id)"
              >
                <LoadingOutlined v-if="runningNodeId === selectedNode.id" spin />
                <ArrowUpOutlined v-else />
              </button>
            </div>
          </div>
        </template>

        <!-- 素材 / 文本节点 -->
        <template v-else>
          <textarea
            v-model="selectedNode.data!.prompt"
            rows="3"
            class="owl-dock-textarea"
            placeholder="输入脚本、分镜文本或素材说明..."
          />
          <div class="mt-2.5 flex items-center justify-between gap-2">
            <a-input v-model:value="selectedNode.data!.imageUrl" size="small" placeholder="可选：粘贴图片或视频 URL" class="flex-1" />
            <a-button size="small" :loading="dockUploading" @click="triggerDockUpload">上传素材</a-button>
          </div>
        </template>
      </div>
    </transition>

    <!-- 7. 右下角状态统计胶囊（对标参考图右下角：连线数 / 节点数 / 运行中 / 小地图开关） -->
    <div class="owl-chrome-pill absolute bottom-4 right-4 z-20 flex items-center gap-3 px-3 py-1.5 text-[11px] text-[var(--app-text-muted)]">
      <span>→ {{ flowEdges.length }}</span>
      <span>⊞ {{ flowNodes.length }}</span>
      <span :class="activeTaskCount > 0 ? 'text-amber-500 font-medium' : ''">⚡ {{ activeTaskCount }}</span>
      <button
        type="button"
        class="cursor-pointer border-0 bg-transparent p-0 text-[11px] text-[var(--app-text-muted)] hover:text-[var(--app-text-title)]"
        @click="showMiniMap = !showMiniMap"
      >
        {{ showMiniMap ? '隐藏缩略图' : '缩略图' }}
      </button>
    </div>

    <!-- 隐藏文件上传器（供底部 Prompt Dock 使用） -->
    <input ref="dockFileRef" type="file" class="hidden" accept="image/*,video/*" @change="handleDockFileChange" />

    <!-- 素材库 / 商品库快速选择弹窗 -->
    <a-modal v-model:open="libraryVisible" title="从商品库选择图片" :footer="null" width="600px">
      <div v-if="products.length === 0" class="py-8 text-center text-xs opacity-60">暂无商品数据，请先在「商品库」添加</div>
      <div v-else class="grid grid-cols-3 gap-3 max-h-[380px] overflow-y-auto p-1">
        <div
          v-for="p in products"
          :key="p.id"
          class="cursor-pointer overflow-hidden rounded-xl border border-[var(--app-surface-border)] transition-all hover:border-[var(--app-accent-strong)]"
          @click="pickProductForNode(p)"
        >
          <img v-if="p.coverUrl" :src="p.coverUrl" class="h-24 w-full object-cover" />
          <div v-else class="flex h-24 w-full items-center justify-center bg-[var(--app-elevated-soft-bg)] text-xs opacity-50">
            无主图
          </div>
          <div class="truncate px-2 py-1.5 text-xs font-medium">{{ p.title }}</div>
        </div>
      </div>
    </a-modal>

    <QuickPublishDrawer
      v-model:visible="publishVisible"
      :default-title="current?.title"
      :default-video-url="publishVideoUrl"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AppstoreOutlined,
  ArrowUpOutlined,
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  FileTextOutlined,
  LoadingOutlined,
  PictureOutlined,
  PlusOutlined,
  ShoppingOutlined,
  ThunderboltOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { Background } from '@vue-flow/background';
import { Controls } from '@vue-flow/controls';
import { VueFlow, type Connection, type Edge, type Node, type NodeMouseEvent } from '@vue-flow/core';
import { MiniMap } from '@vue-flow/minimap';
import { message } from 'ant-design-vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  createCanvas,
  listCanvases,
  listCanvasTasks,
  runCanvasNode,
  saveCanvasGraph,
  type CanvasGraph,
  type CanvasNodeData,
  type CanvasNodeType,
  type CanvasTaskVO,
  type CanvasVO
} from '@/api/mkt/m3';
import { listProducts } from '@/api/mkt/product';
import { getQuotaPricing } from '@/api/mkt/quota';
import type { ProductVO } from '@/api/mkt/types';
import { uploadOss } from '@/api/system/oss';
import { useSettingsStore } from '@/store/modules/settings';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';
import MktFlowNode from './MktFlowNode.vue';

import '@vue-flow/core/dist/style.css';
import '@vue-flow/core/dist/theme-default.css';
import '@vue-flow/controls/dist/style.css';
import '@vue-flow/minimap/dist/style.css';

const settingsStore = useSettingsStore();
const isDark = computed(() => settingsStore.dark);

const canvases = ref<CanvasVO[]>([]);
const current = ref<CanvasVO | null>(null);
const products = ref<ProductVO[]>([]);
const tasks = ref<CanvasTaskVO[]>([]);
const saving = ref(false);
const runningAll = ref(false);
const canvasNodePoints = ref(15);
const canvasVideoPoints = ref(30);
const runningNodeId = ref<string | null>(null);
const selectedNodeId = ref<string | null>(null);
const showMiniMap = ref(false);
const publishVisible = ref(false);
const publishVideoUrl = ref('');

const libraryVisible = ref(false);
const libraryTargetNodeId = ref<string | null>(null);
const dockUploading = ref(false);
const dockFileRef = ref<HTMLInputElement | null>(null);

const flowNodes = ref<Node<CanvasNodeData>[]>([]);
const flowEdges = ref<Edge[]>([]);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const starterCards = [
  { type: 'image_gen' as CanvasNodeType, label: '图片', title: '图片生成', desc: '文字或参考图出图', icon: PictureOutlined },
  { type: 'video_gen' as CanvasNodeType, label: '视频', title: '视频生成', desc: '文生、图生短视频', icon: VideoCameraOutlined },
  { type: 'product' as CanvasNodeType, label: '商品', title: '商品货盘', desc: '挂载商品图与卖点', icon: ShoppingOutlined },
  { type: 'asset' as CanvasNodeType, label: '文本 / 素材', title: '文本 / 素材', desc: '脚本、图片或视频', icon: FileTextOutlined }
];

const selectedNode = computed(() => flowNodes.value.find((n) => n.id === selectedNodeId.value) ?? null);

const selectedNodeEffectiveImage = computed(() => {
  if (!selectedNode.value) return '';
  return selectedNode.value.data?.imageUrl?.trim() || resolveUpstreamImage(selectedNode.value.id);
});

const composerModeTitle = computed(() => {
  const t = selectedNode.value?.type;
  if (t === 'image_gen') return selectedNodeEffectiveImage.value ? '图生图 · 参考图' : '文生图 · 自动';
  if (t === 'video_gen') return selectedNodeEffectiveImage.value ? '图生视频 · 参考图' : '文生视频 · 自动';
  if (t === 'product') return '商品货盘节点';
  return '文本 / 素材节点';
});

const activeTaskCount = computed(
  () => tasks.value.filter((t) => ['pending', 'running', 'submitted', 'polling'].includes(t.status)).length
);

const productOptions = computed(() => products.value.map((p) => ({ label: p.title, value: p.id })));

const filterProductOption = (input: string, option?: { label?: string }) =>
  (option?.label ?? '').toLowerCase().includes(input.toLowerCase());

const edgeStyle = () => ({
  stroke: isDark.value ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.24)',
  strokeWidth: 1.75
});

const latestTaskForNode = (nodeId: string): CanvasTaskVO | undefined => {
  if (!current.value) return undefined;
  const key = `${current.value.id}:${nodeId}`;
  return tasks.value.find((t) => t.bizId === key);
};

const resolveUpstreamImage = (targetNodeId: string): string => {
  const incoming = flowEdges.value.filter((e) => e.target === targetNodeId);
  for (const edge of incoming) {
    const src = flowNodes.value.find((n) => n.id === edge.source);
    if (!src) continue;
    const taskOutput = latestTaskForNode(src.id)?.outputUrl;
    if (taskOutput) return taskOutput;
    if (src.data?.imageUrl) return src.data.imageUrl;
  }
  return '';
};

const serializeGraph = (): string => {
  const payload: CanvasGraph = {
    nodes: flowNodes.value.map((n) => ({
      id: n.id,
      type: (n.type as CanvasNodeType) || 'asset',
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
      data: {
        label: n.data?.label ?? '',
        prompt: n.data?.prompt ?? '',
        imageUrl: n.data?.imageUrl ?? '',
        productId: n.data?.productId
      }
    })),
    edges: flowEdges.value.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      animated: false
    }))
  };
  return JSON.stringify(payload);
};

const syncPolling = () => {
  const active = tasks.value.some((t) => ['pending', 'running', 'submitted', 'polling'].includes(t.status));
  if (active && current.value) {
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        if (current.value) void loadTasks(current.value.id);
      }, 4000);
    }
  } else if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const loadTasks = async (canvasId: number) => {
  try {
    const res = await listCanvasTasks(canvasId);
    tasks.value = res.data ?? [];
    syncPolling();
  } catch {
    tasks.value = [];
  }
};

const selectCanvas = (item: CanvasVO) => {
  current.value = item;
  selectedNodeId.value = null;
  try {
    const parsed = JSON.parse(item.graphJson || '{"nodes":[],"edges":[]}') as CanvasGraph;
    flowNodes.value = (parsed.nodes ?? []).map((raw, idx) => ({
      id: raw.id,
      type: raw.type,
      position: raw.position ?? { x: 140 + (idx % 3) * 380, y: 100 + Math.floor(idx / 3) * 320 },
      data: {
        label: raw.data?.label ?? raw.label ?? '',
        prompt: raw.data?.prompt ?? raw.prompt ?? '',
        imageUrl: raw.data?.imageUrl ?? raw.imageUrl ?? '',
        productId: raw.data?.productId
      }
    }));
    flowEdges.value = (parsed.edges ?? []).map((e, idx) => ({
      id: e.id || `edge-${e.source}-${e.target}-${idx}`,
      source: e.source,
      target: e.target,
      style: edgeStyle()
    }));
  } catch {
    flowNodes.value = [];
    flowEdges.value = [];
  }
  void loadTasks(item.id);
};

// a-menu 的 click 回调签名为 { key, keyPath, item, domEvent }，key 即原 el-dropdown 的 command
const handleSwitchCanvas = ({ key }: { key: string | number }) => {
  if (key === '__new__') {
    void handleCreate();
    return;
  }
  const found = canvases.value.find((c) => c.id === key);
  if (found) selectCanvas(found);
};

const loadList = async () => {
  const res = await listCanvases();
  canvases.value = res.data ?? [];
  if (!current.value && canvases.value.length > 0) {
    selectCanvas(canvases.value[0]);
  }
};

const addNode = (type: CanvasNodeType, label: string) => {
  const idx = flowNodes.value.length;
  const newId = `${type}-${Date.now()}`;
  flowNodes.value.push({
    id: newId,
    type,
    position: { x: 240 + (idx % 3) * 380, y: 90 + Math.floor(idx / 3) * 320 },
    data: { label, prompt: '', imageUrl: '' }
  });
  selectedNodeId.value = newId;
};

const removeNode = (nodeId: string) => {
  flowNodes.value = flowNodes.value.filter((n) => n.id !== nodeId);
  flowEdges.value = flowEdges.value.filter((e) => e.source !== nodeId && e.target !== nodeId);
  if (selectedNodeId.value === nodeId) selectedNodeId.value = null;
};

const clearCanvas = () => {
  flowNodes.value = [];
  flowEdges.value = [];
  selectedNodeId.value = null;
};

const handleNodeClick = (event: NodeMouseEvent) => {
  selectedNodeId.value = event.node.id;
};

const handleConnect = (conn: Connection) => {
  if (!conn.source || !conn.target || conn.source === conn.target) return;
  if (flowEdges.value.some((e) => e.source === conn.source && e.target === conn.target)) return;
  flowEdges.value.push({
    id: `edge-${conn.source}-${conn.target}-${Date.now()}`,
    source: conn.source,
    target: conn.target,
    style: edgeStyle()
  });
};

const autoLayout = () => {
  const order: Record<string, number> = { product: 0, image_gen: 1, video_gen: 2, asset: 3 };
  const sorted = flowNodes.value.toSorted((a, b) => (order[a.type ?? 'asset'] ?? 9) - (order[b.type ?? 'asset'] ?? 9));
  const laneCount: Record<number, number> = {};
  flowNodes.value = sorted.map((node) => {
    const col = order[node.type ?? 'asset'] ?? 3;
    const row = laneCount[col] ?? 0;
    laneCount[col] = row + 1;
    return {
      ...node,
      position: { x: 100 + col * 390, y: 90 + row * 320 }
    };
  });
};

const loadSamplePipeline = () => {
  const ts = Date.now();
  const pId = `product-${ts}`;
  const iId = `image_gen-${ts + 1}`;
  const vId = `video_gen-${ts + 2}`;
  const aId = `asset-${ts + 3}`;
  const firstProd = products.value[0];

  flowNodes.value = [
    {
      id: pId,
      type: 'product',
      position: { x: 90, y: 90 },
      data: {
        label: firstProd?.title || '主推商品',
        productId: firstProd?.id,
        imageUrl: firstProd?.coverUrl || '',
        prompt: firstProd?.sellingPoints || '轻盈透气，夏日通勤百搭'
      }
    },
    {
      id: iId,
      type: 'image_gen',
      position: { x: 440, y: 90 },
      data: {
        label: '场景主图',
        prompt: '自然光商业棚拍，突出面料质感与细节，干净中性背景',
        imageUrl: ''
      }
    },
    {
      id: vId,
      type: 'video_gen',
      position: { x: 790, y: 112 },
      data: {
        label: '9:16 短视频',
        prompt: '镜头缓慢推近展示商品质感，节奏利落',
        imageUrl: ''
      }
    },
    {
      id: aId,
      type: 'asset',
      position: { x: 1220, y: 122 },
      data: {
        label: '成片脚本',
        prompt: '成片自动沉淀至作品库，可直接一键直发并挂小黄车',
        imageUrl: ''
      }
    }
  ];
  flowEdges.value = [
    { id: `e-${pId}-${iId}`, source: pId, target: iId, style: edgeStyle() },
    { id: `e-${iId}-${vId}`, source: iId, target: vId, style: edgeStyle() },
    { id: `e-${vId}-${aId}`, source: vId, target: aId, style: edgeStyle() }
  ];
  selectedNodeId.value = iId;
};

const handleProductPick = (productId: unknown) => {
  if (!selectedNode.value?.data) return;
  const found = products.value.find((p) => p.id === productId);
  if (!found) return;
  selectedNode.value.data.label = found.title;
  selectedNode.value.data.imageUrl = found.coverUrl || '';
  if (!selectedNode.value.data.prompt && found.sellingPoints) {
    selectedNode.value.data.prompt = found.sellingPoints;
  }
};

const openLibraryModal = (nodeId: string) => {
  libraryTargetNodeId.value = nodeId;
  libraryVisible.value = true;
};

const pickProductForNode = (prod: ProductVO) => {
  const target = flowNodes.value.find((n) => n.id === libraryTargetNodeId.value);
  if (target?.data) {
    target.data.imageUrl = prod.coverUrl || '';
    if (target.type === 'product') {
      target.data.productId = prod.id;
      target.data.label = prod.title;
      if (!target.data.prompt && prod.sellingPoints) target.data.prompt = prod.sellingPoints;
    }
  }
  libraryVisible.value = false;
};

const triggerDockUpload = () => {
  dockFileRef.value?.click();
};

const handleDockFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || !selectedNode.value?.data) return;
  dockUploading.value = true;
  try {
    const fd = new FormData();
    fd.append('file', file);
    const res = await uploadOss(fd);
    if (res.data?.url) {
      selectedNode.value.data.imageUrl = res.data.url;
      message.success('上传成功');
    }
  } finally {
    dockUploading.value = false;
    input.value = '';
  }
};

const handleCreate = async () => {
  const res = await createCanvas(`未命名画布 ${canvases.value.length + 1}`, JSON.stringify({ nodes: [], edges: [] }));
  message.success('已新建画布');
  await loadList();
  if (res.data) selectCanvas(res.data);
};

const handleSave = async () => {
  if (!current.value) {
    await handleCreate();
    return;
  }
  saving.value = true;
  try {
    const res = await saveCanvasGraph(current.value.id, current.value.title, serializeGraph());
    if (res.data) current.value = res.data;
    message.success(`已保存 v${current.value?.revision ?? 1}`);
    await loadList();
  } finally {
    saving.value = false;
  }
};

const handleRunNode = async (nodeId: string) => {
  if (!current.value) await handleCreate();
  if (!current.value) return;
  const node = flowNodes.value.find((n) => n.id === nodeId);
  if (!node) return;
  const prompt = node.data?.prompt?.trim() ?? '';
  if (!prompt) {
    message.warning('请先在下方输入提示词');
    return;
  }
  const effectiveImage = node.data?.imageUrl?.trim() || resolveUpstreamImage(node.id);
  runningNodeId.value = node.id;
  try {
    await saveCanvasGraph(current.value.id, current.value.title, serializeGraph());
    await runCanvasNode(current.value.id, node.id, {
      nodeType: node.type as CanvasNodeType,
      prompt,
      imageUrl: effectiveImage
    });
    message.success('已提交节点生成任务');
    await loadTasks(current.value.id);
  } finally {
    runningNodeId.value = null;
  }
};

const waitNodesTerminal = async (canvasId: number, nodeIds: string[], maxWaitMs = 90_000) => {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    await loadTasks(canvasId);
    const allDone = nodeIds.every((nid) => {
      const t = tasks.value.find((item) => item.bizId === `${canvasId}:${nid}`);
      return t && (t.status === 'succeeded' || t.status === 'failed');
    });
    if (allDone) return;
    await new Promise((r) => setTimeout(r, 3000));
  }
};

const handleRunPipeline = async () => {
  if (!current.value) await handleCreate();
  if (!current.value) return;
  const imageNodes = flowNodes.value.filter((n) => n.type === 'image_gen' && n.data?.prompt?.trim());
  const videoNodes = flowNodes.value.filter((n) => n.type === 'video_gen' && n.data?.prompt?.trim());
  if (imageNodes.length === 0 && videoNodes.length === 0) {
    message.warning('请先填写至少一个生图/生视频节点提示词');
    return;
  }
  runningAll.value = true;
  try {
    const cid = current.value.id;
    await saveCanvasGraph(cid, current.value.title, serializeGraph());

    // 阶段 1：先执行所有上游生图节点
    if (imageNodes.length > 0) {
      for (const node of imageNodes) {
        const effectiveImage = node.data?.imageUrl?.trim() || resolveUpstreamImage(node.id);
        await runCanvasNode(cid, node.id, {
          nodeType: 'image_gen',
          prompt: node.data!.prompt!.trim(),
          imageUrl: effectiveImage
        });
      }
      if (videoNodes.length > 0) {
        message.info(`已提交 ${imageNodes.length} 个生图节点，等待上游完成后自动触发下游生视频...`);
        await waitNodesTerminal(
          cid,
          imageNodes.map((n) => n.id)
        );
      }
    }

    // 阶段 2：上游产物就绪后再提交下游生视频节点（自动拿到上游 outputUrl）
    for (const node of videoNodes) {
      const effectiveImage = node.data?.imageUrl?.trim() || resolveUpstreamImage(node.id);
      await runCanvasNode(cid, node.id, {
        nodeType: 'video_gen',
        prompt: node.data!.prompt!.trim(),
        imageUrl: effectiveImage
      });
    }
    message.success(`串行流水线已提交完毕（生图 ${imageNodes.length} + 生视频 ${videoNodes.length}）`);
    await loadTasks(cid);
  } finally {
    runningAll.value = false;
  }
};

const publishFromNode = (url?: string) => {
  publishVideoUrl.value = url ?? '';
  publishVisible.value = true;
};

onMounted(async () => {
  const [prodRes, priceRes] = await Promise.all([
    listProducts({ pageNum: 1, pageSize: 50 }),
    getQuotaPricing().catch(() => null),
    loadList()
  ]);
  products.value = prodRes.data?.rows ?? [];
  if (priceRes?.data?.canvasNode) canvasNodePoints.value = priceRes.data.canvasNode;
  if (priceRes?.data?.aiVideoDefault) canvasVideoPoints.value = priceRes.data.aiVideoDefault;
});

onBeforeUnmount(() => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});
</script>

<style lang="scss" scoped>
.owl-chrome-pill {
  border-radius: 999px;
  border: 1px solid var(--app-surface-border);
  background: color-mix(in srgb, var(--app-surface-bg) 90%, transparent);
  backdrop-filter: blur(12px);
  box-shadow: var(--app-shadow-sm);
}

:global(html.dark) .owl-chrome-pill {
  background: rgba(20, 20, 20, 0.92);
  border-color: rgba(255, 255, 255, 0.09);
}

.owl-add-fab {
  display: flex;
  height: 36px;
  width: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 0;
  background: #1677ff;
  color: #ffffff;
  font-size: 16px;
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.15s ease;

  &:hover {
    transform: scale(1.06);
  }
}

:global(html.dark) .owl-add-fab {
  background: #ffffff;
  color: #0a0a0a;
}

.owl-tool-btn {
  display: flex;
  height: 32px;
  width: 32px;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--app-text-muted);
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background: var(--app-accent-soft);
    color: var(--app-text-title);
  }
}

.owl-menu-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  border-radius: 8px;
  cursor: pointer;
  color: var(--app-text-title);
  transition: background-color 0.15s ease;

  &:hover {
    background: var(--app-accent-soft);
  }
}

.owl-starter-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 144px;
  min-height: 112px;
  padding: 16px 14px;
  border-radius: 16px;
  border: 1px solid var(--app-surface-border);
  background: var(--app-surface-bg);
  text-align: left;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, background-color 0.16s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--app-accent-strong);
  }
}

:global(html.dark) .owl-starter-card {
  background: #141414;
  border-color: rgba(255, 255, 255, 0.08);

  &:hover {
    background: #1a1a1a;
    border-color: rgba(245, 158, 11, 0.5);
  }
}

.owl-prompt-dock {
  background: var(--app-surface-bg);
  border-color: var(--app-surface-border);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.18);
}

:global(html.dark) .owl-prompt-dock {
  background: #161616;
  border-color: rgba(255, 255, 255, 0.1);
  box-shadow: 0 24px 56px rgba(0, 0, 0, 0.65);
}

.owl-dock-textarea {
  width: 100%;
  resize: none;
  border: 0;
  background: transparent;
  color: var(--app-text-title);
  font-size: 13px;
  line-height: 1.6;
  outline: none;

  &::placeholder {
    color: var(--app-text-muted);
  }
}

.owl-send-btn {
  display: flex;
  height: 32px;
  width: 32px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 0;
  background: #1677ff;
  color: #ffffff;
  font-size: 14px;
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.15s ease;

  &:hover:not(:disabled) {
    transform: scale(1.06);
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

:global(html.dark) .owl-send-btn {
  background: #f59e0b;
  color: #0a0a0a;
}
</style>
