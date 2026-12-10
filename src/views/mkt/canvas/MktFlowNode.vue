<template>
  <div class="owl-flow-node group relative select-none" :class="nodeWidthClass">
    <!-- 节点外部顶部极简标签（1:1 对标 OwlviewPro 参考图：图标 + 类型名 + 状态/删除） -->
    <div class="mb-2 flex items-center justify-between px-0.5 text-xs text-[var(--app-text-muted)]">
      <div class="flex items-center gap-1.5 min-w-0">
        <PictureOutlined v-if="nodeType === 'image_gen'" class="text-[13px] opacity-80" />
        <VideoCameraOutlined v-else-if="nodeType === 'video_gen'" class="text-[13px] opacity-80" />
        <ShoppingOutlined v-else-if="nodeType === 'product'" class="text-[13px] opacity-80" />
        <FileTextOutlined v-else class="text-[13px] opacity-80" />
        <span class="font-medium text-[var(--app-text-title)]">{{ typeLabel }}</span>
        <span v-if="data.label && data.label !== typeLabel" class="truncate text-[11px] opacity-60">
          · {{ data.label }}
        </span>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <span
          v-if="running || isTaskRunning"
          class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-500"
        >
          <LoadingOutlined spin />
          生成中
        </span>
        <span
          v-else-if="task"
          class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
          :class="statusBadgeClass"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-current" />
          {{ statusText }}
        </span>
        <button
          type="button"
          class="nodrag opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-500 cursor-pointer bg-transparent border-0 p-0.5 text-xs text-[var(--app-text-muted)]"
          title="删除节点"
          @click.stop="emit('remove', id)"
        >
          <CloseOutlined />
        </button>
      </div>
    </div>

    <!-- 节点主视觉画框（选中态亮白/主色细描边 + 左右圆形 + 连线端口） -->
    <div
      class="owl-node-frame relative flex flex-col overflow-hidden rounded-2xl border transition-all duration-150"
      :class="[nodeHeightClass, selected ? 'owl-node-selected' : 'owl-node-idle']"
    >
      <!-- 左侧输入端口（圆形 + 徽章） -->
      <Handle
        v-if="nodeType !== 'product'"
        type="target"
        :position="Position.Left"
        class="owl-handle owl-handle-left"
      >
        <span class="owl-handle-plus">+</span>
      </Handle>

      <!-- 有媒体预览时：整幅铺满展示 -->
      <div v-if="previewMediaUrl" class="relative h-full w-full overflow-hidden bg-black/90">
        <video
          v-if="isVideoPreview"
          :src="previewMediaUrl"
          controls
          class="nodrag h-full w-full object-contain bg-black"
        />
        <a-image
          v-else
          :src="previewMediaUrl"
          :preview="true"
          class="owl-node-media"
        />

        <!-- 悬停悬浮操作条 -->
        <div
          class="nodrag absolute right-2.5 top-2.5 flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100"
        >
          <button
            v-if="nodeType === 'video_gen'"
            type="button"
            class="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-black shadow cursor-pointer border-0 hover:bg-amber-400"
            @click.stop="emit('publish', previewMediaUrl)"
          >
            直发挂车
          </button>
          <button
            type="button"
            class="rounded-full bg-black/70 px-2.5 py-1 text-[11px] text-white backdrop-blur cursor-pointer border border-white/15 hover:bg-black/85"
            @click.stop="triggerUpload"
          >
            替换
          </button>
        </div>

        <!-- 底部渐变提示词预览 -->
        <div
          v-if="data.prompt"
          class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pb-2.5 pt-8 text-[11px] text-white/85 line-clamp-2"
        >
          {{ data.prompt }}
        </div>
      </div>

      <!-- 文本 / 素材节点：支持双击直接原地编辑文字（对标参考图 4） -->
      <div
        v-else-if="nodeType === 'asset'"
        class="flex h-full w-full flex-col items-center justify-center p-5 text-center"
        @dblclick.stop="editingText = true"
      >
        <textarea
          v-if="editingText || data.prompt"
          v-model="data.prompt"
          class="nodrag nopan h-full w-full resize-none border-0 bg-transparent text-left text-xs leading-relaxed text-[var(--app-text-title)] outline-none placeholder:text-[var(--app-text-muted)]"
          placeholder="输入脚本、分镜描述或卖点笔记..."
          @blur="editingText = false"
        />
        <template v-else>
          <FileTextOutlined class="mb-2.5 text-2xl text-[var(--app-text-muted)] opacity-55" />
          <div class="text-xs text-[var(--app-text-muted)]">双击输入文字</div>
          <div class="owl-action-pill nodrag mt-3.5 inline-flex items-center overflow-hidden rounded-full border">
            <button type="button" class="owl-pill-btn" :disabled="uploading" @click.stop="triggerUpload">
              <UploadOutlined />
              <span>{{ uploading ? '上传中...' : '上传素材' }}</span>
            </button>
            <span class="h-3 w-px bg-[var(--app-surface-border)]" />
            <button type="button" class="owl-pill-btn" @click.stop="emit('pick-library', id)">
              <FolderOpenOutlined />
              <span>素材库</span>
            </button>
          </div>
        </template>
      </div>

      <!-- 商品 / 图片 / 视频节点空状态（1:1 对标参考图 1 & 3） -->
      <div v-else class="flex h-full w-full flex-col items-center justify-center px-5 text-center">
        <PictureOutlined v-if="nodeType === 'image_gen'" class="mb-3 text-3xl text-[var(--app-text-muted)] opacity-45" />
        <VideoCameraOutlined
          v-else-if="nodeType === 'video_gen'"
          class="mb-3 text-3xl text-[var(--app-text-muted)] opacity-45"
        />
        <ShoppingOutlined v-else class="mb-3 text-3xl text-[var(--app-text-muted)] opacity-45" />

        <div class="text-xs text-[var(--app-text-muted)]">
          <template v-if="nodeType === 'image_gen'">选中后在下方输入提示词生成图片</template>
          <template v-else-if="nodeType === 'video_gen'">选中后在下方输入提示词生成视频</template>
          <template v-else>选中后在下方绑定商品库或上传商品图</template>
        </div>

        <!-- 上游参考图连线提示 -->
        <div
          v-if="inheritedImageUrl"
          class="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] text-amber-500"
        >
          <span>已连线上游参考图</span>
        </div>

        <!-- 胶囊操作组：上传 | 素材库 -->
        <div class="owl-action-pill nodrag mt-4 inline-flex items-center overflow-hidden rounded-full border">
          <button type="button" class="owl-pill-btn" :disabled="uploading" @click.stop="triggerUpload">
            <UploadOutlined />
            <span>{{ uploading ? '上传中...' : '上传' }}</span>
          </button>
          <span class="h-3 w-px bg-[var(--app-surface-border)]" />
          <button type="button" class="owl-pill-btn" @click.stop="emit('pick-library', id)">
            <FolderOpenOutlined />
            <span>{{ nodeType === 'product' ? '商品库' : '素材库' }}</span>
          </button>
        </div>

        <!-- 任务失败错误提示 -->
        <div v-if="task?.error" class="mt-3 max-w-full truncate rounded-lg bg-red-500/10 px-2.5 py-1 text-[11px] text-red-400">
          {{ task.error }}
        </div>
      </div>

      <!-- 右侧输出端口（圆形 + 徽章） -->
      <Handle
        v-if="nodeType !== 'asset'"
        type="source"
        :position="Position.Right"
        class="owl-handle owl-handle-right"
      >
        <span class="owl-handle-plus">+</span>
      </Handle>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      class="hidden"
      :accept="nodeType === 'video_gen' ? 'image/*,video/*' : 'image/*'"
      @change="handleFileChange"
    />
  </div>
</template>

<script setup lang="ts">
import {
  CloseOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  LoadingOutlined,
  PictureOutlined,
  ShoppingOutlined,
  UploadOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { Handle, Position } from '@vue-flow/core';
import { message } from 'ant-design-vue';
import { computed, ref } from 'vue';
import type { CanvasNodeData, CanvasNodeType, CanvasTaskVO } from '@/api/mkt/m3';
import { uploadOss } from '@/api/system/oss';

const props = defineProps<{
  id: string;
  nodeType: CanvasNodeType;
  data: CanvasNodeData;
  selected?: boolean;
  task?: CanvasTaskVO;
  running: boolean;
  inheritedImageUrl?: string;
}>();

const emit = defineEmits<{
  remove: [nodeId: string];
  publish: [url: string];
  'pick-library': [nodeId: string];
}>();

const editingText = ref(false);
const uploading = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);

const labelMap: Record<CanvasNodeType, string> = {
  product: '商品',
  image_gen: '图片',
  video_gen: '视频',
  asset: '文本 / 素材'
};

const typeLabel = computed(() => labelMap[props.nodeType] ?? '节点');

const nodeWidthClass = computed(() => {
  if (props.nodeType === 'video_gen') return 'w-[360px]';
  if (props.nodeType === 'asset') return 'w-[320px]';
  return 'w-[280px]';
});

const nodeHeightClass = computed(() => {
  if (props.nodeType === 'video_gen') return 'h-[228px]';
  if (props.nodeType === 'asset') return 'h-[208px]';
  return 'h-[272px]';
});

const previewMediaUrl = computed(() => {
  if (props.task?.outputUrl) return props.task.outputUrl;
  if (props.data.imageUrl) return props.data.imageUrl;
  return '';
});

const isVideoPreview = computed(() => {
  if (props.nodeType === 'video_gen' && props.task?.outputUrl) return true;
  return /\.(mp4|mov|webm)(\?|$)/i.test(previewMediaUrl.value);
});

const isTaskRunning = computed(() =>
  ['pending', 'running', 'submitted', 'polling'].includes(props.task?.status ?? '')
);

const statusText = computed(() => {
  const s = props.task?.status ?? '';
  if (s === 'succeeded') return '已完成';
  if (s === 'failed') return '失败';
  return s;
});

const statusBadgeClass = computed(() => {
  const s = props.task?.status ?? '';
  if (s === 'succeeded') return 'bg-emerald-500/15 text-emerald-500';
  if (s === 'failed') return 'bg-red-500/15 text-red-400';
  return 'bg-amber-500/15 text-amber-500';
});

const triggerUpload = () => {
  fileInputRef.value?.click();
};

const handleFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploading.value = true;
  try {
    const fd = new FormData();
    fd.append('file', file);
    const res = await uploadOss(fd);
    const url = res.data?.url;
    if (url) {
      props.data.imageUrl = url;
      message.success('上传成功');
    }
  } finally {
    uploading.value = false;
    input.value = '';
  }
};
</script>

<style lang="scss" scoped>
.owl-node-frame {
  background: var(--app-surface-bg);
  border-color: var(--app-surface-border);
}

.owl-node-idle {
  &:hover {
    border-color: color-mix(in srgb, var(--app-text-title) 28%, transparent);
  }
}

.owl-node-selected {
  border-color: #1677ff;
  box-shadow: 0 0 0 1px rgba(22, 119, 255, 0.35), 0 16px 36px rgba(0, 0, 0, 0.14);
}

:global(html.dark) .owl-node-frame {
  background: #181818;
  border-color: rgba(255, 255, 255, 0.12);
}

:global(html.dark) .owl-node-selected {
  border-color: rgba(255, 255, 255, 0.82);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25), 0 20px 44px rgba(0, 0, 0, 0.6);
}

.owl-action-pill {
  background: var(--app-elevated-soft-bg);
  border-color: var(--app-surface-border);
}

.owl-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: var(--app-text-title);
  font-size: 11px;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:hover {
    background: var(--app-accent-soft);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

:deep(.owl-handle) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--app-surface-border);
  background: var(--app-surface-bg);
  color: var(--app-text-muted);
  transition: transform 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    transform: scale(1.12);
    border-color: var(--app-accent-strong);
    color: var(--app-accent-strong);
  }
}

:global(html.dark) :deep(.owl-handle) {
  background: #141414;
  border-color: rgba(255, 255, 255, 0.22);
  color: #a3a3a3;
}

.owl-handle-left {
  left: -11px;
}

.owl-handle-right {
  right: -11px;
}

.owl-handle-plus {
  pointer-events: none;
  font-size: 12px;
  line-height: 1;
  font-weight: 500;
}

// a-image 默认按图片原始尺寸展示，节点内需要铺满并裁切
.owl-node-media {
  display: block;
  width: 100%;
  height: 100%;

  :deep(.ant-image) {
    width: 100%;
    height: 100%;
  }

  :deep(.ant-image-img) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}
</style>
