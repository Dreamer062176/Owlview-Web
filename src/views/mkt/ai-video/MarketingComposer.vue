<template>
  <form
    class="mc"
    autocomplete="off"
    @submit.prevent="handleCreate"
    @dragover.prevent
    @drop.prevent="handleDrop"
  >
    <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 max-sm:grid-cols-1">
      <!-- 素材槽：商品 / 模特 / 参考（对照 owlviewpro composer-slots） -->
      <div class="flex shrink-0 items-start gap-3">
        <input ref="productInput" type="file" accept="image/*" multiple hidden @change="onProductInput" />
        <input ref="modelInput" type="file" accept="image/*" hidden @change="onModelInput" />
        <input ref="refInput" type="file" accept="video/*" hidden @change="onRefInput" />

        <!-- 商品图（1-4 张叠放，点开可增删） -->
        <a-popover
          v-if="form.productImages.length > 0"
          v-model:open="productOpen"
          trigger="click"
          placement="bottomLeft"
          overlay-class-name="mc-pop"
        >
          <template #content>
            <div class="w-[304px]">
              <div class="mb-2 text-xs tabular-nums text-[var(--app-text-muted)]">
                商品图 {{ form.productImages.length }}/4
              </div>
              <div class="flex flex-wrap gap-2">
                <div
                  v-for="(img, index) in form.productImages"
                  :key="`${img}-${index}`"
                  class="group/item relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border"
                  style="border-color: var(--app-surface-border)"
                >
                  <img :src="img" alt="" class="size-full object-cover" />
                  <span
                    v-if="index === 0"
                    class="absolute bottom-1 left-1 rounded-full bg-black/55 px-1 text-[10px] leading-4 text-white"
                  >
                    主图
                  </span>
                  <button
                    v-if="form.productImages.length > 1"
                    type="button"
                    class="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white"
                    title="移除这张"
                    @click="removeProduct(index)"
                  >
                    <CloseOutlined class="text-[10px]" />
                  </button>
                </div>
                <button
                  v-if="form.productImages.length < 4"
                  type="button"
                  class="mc-add-mini"
                  title="加商品图"
                  @click="pickProducts"
                >
                  <LoadingOutlined v-if="uploadingProduct" spin />
                  <PlusOutlined v-else />
                </button>
              </div>
            </div>
          </template>
          <button type="button" class="mc-tile" :title="`商品图 ${form.productImages.length}/4`">
            <span
              v-if="form.productImages.length > 1"
              class="absolute inset-0 translate-x-1 -translate-y-1 rotate-6 rounded-xl border"
              style="border-color: var(--app-surface-border); background: var(--app-surface-bg)"
            />
            <span class="absolute inset-0 overflow-hidden rounded-xl border" style="border-color: var(--app-surface-border)">
              <img :src="form.productImages[0]" alt="" class="size-full object-cover" />
              <span class="mc-tile-label">
                商品
                <span class="tabular-nums opacity-80">{{ form.productImages.length }}/4</span>
              </span>
              <span v-if="uploadingProduct" class="absolute inset-0 grid place-items-center bg-black/50 text-white">
                <LoadingOutlined spin />
              </span>
            </span>
          </button>
        </a-popover>

        <button v-else type="button" class="mc-add-tile" title="上传商品图（必填，1-4 张）" @click="pickProducts">
          <LoadingOutlined v-if="uploadingProduct" spin />
          <ShoppingOutlined v-else />
          <span>商品</span>
        </button>

        <!-- 模特图（可选） -->
        <div v-if="form.modelAsset" class="mc-tile-wrap">
          <button type="button" class="absolute inset-0 overflow-hidden rounded-xl border" style="border-color: var(--app-surface-border)" @click="pickModel">
            <img :src="form.modelAsset" alt="" class="size-full object-cover" />
            <span class="mc-tile-label">模特</span>
            <span v-if="uploadingModel" class="absolute inset-0 grid place-items-center bg-black/50 text-white">
              <LoadingOutlined spin />
            </span>
          </button>
          <button type="button" class="mc-tile-remove" title="移除模特图" @click="form.modelAsset = ''">
            <CloseOutlined class="text-[10px]" />
          </button>
        </div>
        <button v-else type="button" class="mc-add-tile" title="上传模特图（可选）" @click="pickModel">
          <LoadingOutlined v-if="uploadingModel" spin />
          <UserAddOutlined v-else />
          <span>模特</span>
        </button>

        <!-- 参考视频（可选，≤15 秒） -->
        <div v-if="form.refVideo" class="mc-tile-wrap">
          <div class="absolute inset-0 overflow-hidden rounded-xl border" style="border-color: var(--app-surface-border)">
            <video :src="form.refVideo" preload="metadata" muted class="size-full object-cover" />
            <span class="absolute inset-0 grid place-items-center text-white">
              <PlayCircleOutlined class="text-xl" />
            </span>
            <span class="mc-tile-label">
              {{ form.refVideoDurationSec ? `参考 ${form.refVideoDurationSec}s` : '参考' }}
            </span>
          </div>
          <button type="button" class="mc-tile-remove" title="移除参考视频" @click="clearRef">
            <CloseOutlined class="text-[10px]" />
          </button>
        </div>
        <button v-else type="button" class="mc-add-tile" title="上传爆款参考视频（可选，≤15 秒）" @click="pickRef">
          <LoadingOutlined v-if="uploadingRef" spin />
          <VideoCameraOutlined v-else />
          <span>参考</span>
        </button>
      </div>

      <!-- 描述 -->
      <div class="relative min-w-0">
        <textarea
          ref="textareaRef"
          v-model="form.description"
          rows="3"
          maxlength="1000"
          class="mc-textarea"
          aria-label="商品描述"
          placeholder="商品名、卖点、想要的感觉，也可以不写"
          @keydown="handleKeydown"
          @paste="handlePaste"
        />
      </div>

      <!-- 工具条：所有选项收进弹层（对照 owlviewpro composer-menus） -->
      <div class="col-span-full flex flex-wrap items-center gap-x-0.5 gap-y-1">
        <!-- 投放平台 -->
        <a-popover v-model:open="platformOpen" trigger="click" placement="bottomLeft" overlay-class-name="mc-pop">
          <template #content>
            <div class="w-[360px] p-0.5">
              <div v-if="options.platforms.length === 0" class="px-2.5 py-2 text-xs text-[var(--app-text-muted)]">
                暂无启用的投放平台
              </div>
              <button
                v-for="plt in options.platforms"
                :key="plt.platformKey"
                type="button"
                class="mc-menu-row"
                @click="pickPlatform(plt)"
              >
                <component :is="platformIcon(plt.platformKey)" class="size-4 shrink-0" />
                <span class="grid min-w-0 gap-0.5 text-left">
                  <span class="text-[13.5px] font-medium">{{ plt.name }}</span>
                  <span class="mc-row-desc">
                    {{ [plt.aspectRatio, plt.language === 'en' ? 'English 旁白' : '中文旁白', plt.style].filter(Boolean).join(' · ') }}
                  </span>
                </span>
                <CheckOutlined v-if="plt.platformKey === form.platform" class="ml-auto size-4 shrink-0" />
              </button>
            </div>
          </template>
          <button type="button" class="mc-bar mc-bar-accent" title="投放平台">
            <component :is="platformIcon(form.platform)" />
            <span class="max-w-[120px] truncate">{{ currentPlatform?.name || '平台' }}</span>
            <DownOutlined class="text-[10px] opacity-60" />
          </button>
        </a-popover>

        <!-- 创意角度 -->
        <a-popover v-model:open="angleOpen" trigger="click" placement="bottomLeft" overlay-class-name="mc-pop">
          <template #content>
            <div class="w-[360px] p-0.5">
              <button type="button" class="mc-menu-row" @click="autoAngle = true">
                <span class="grid gap-0.5 text-left">
                  <span class="text-[13.5px] font-medium">自动</span>
                  <span class="text-xs leading-snug text-[var(--app-text-muted)]">按商品挑角度</span>
                </span>
                <span class="mc-check ml-auto" :class="{ 'mc-check--on': autoAngle }">
                  <CheckOutlined v-if="autoAngle" class="text-[10px]" />
                </span>
              </button>
              <div v-if="autoAngle" class="flex flex-wrap gap-1.5 px-2.5 pb-2">
                <button
                  v-for="n in 4"
                  :key="n"
                  type="button"
                  class="mc-seg"
                  :class="{ 'mc-seg--on': autoCount === n }"
                  @click="autoCount = n"
                >
                  {{ n }} 个
                </button>
              </div>
              <div class="px-2.5 pt-1.5 text-xs text-[var(--app-text-muted)]">内置角度</div>
              <button
                v-for="angle in options.angles"
                :key="angle.key"
                type="button"
                class="mc-menu-row"
                :disabled="!form.angles.includes(angle.key) && form.angles.length >= 4"
                @click="toggleAngle(angle.key)"
              >
                <span class="grid gap-0.5 text-left">
                  <span class="text-[13.5px] font-medium">{{ angle.name }}</span>
                  <span class="mc-row-desc">{{ angle.desc }}</span>
                </span>
                <span class="mc-check ml-auto" :class="{ 'mc-check--on': form.angles.includes(angle.key) }">
                  <CheckOutlined v-if="form.angles.includes(angle.key)" class="text-[10px]" />
                </span>
              </button>
            </div>
          </template>
          <button type="button" class="mc-bar" title="创意角度">
            <BulbOutlined v-if="autoAngle" />
            <CopyOutlined v-else />
            <span class="max-w-[140px] truncate">{{ angleLabel }}</span>
            <DownOutlined class="text-[10px] opacity-60" />
          </button>
        </a-popover>

        <!-- 视频模型 -->
        <a-popover v-model:open="modelOpen" trigger="click" placement="bottomLeft" overlay-class-name="mc-pop">
          <template #content>
            <div class="w-[360px]">
              <a-input
                v-model:value="modelSearch"
                size="small"
                allow-clear
                placeholder="搜索模型"
                class="mb-1.5"
                @keydown.enter.prevent.stop
              >
                <template #prefix><SearchOutlined class="opacity-50" /></template>
              </a-input>
              <div class="max-h-[280px] overflow-y-auto">
                <button
                  v-for="m in filteredVideoModels"
                  :key="m.modelKey"
                  type="button"
                  class="mc-menu-row"
                  @click="pickVideoModel(m.modelKey)"
                >
                  <VideoCameraOutlined class="size-4 shrink-0 opacity-70" />
                  <span class="grid min-w-0 gap-0.5 text-left">
                    <span class="truncate text-[13px]">{{ m.name }}</span>
                    <span class="truncate text-xs text-[var(--app-text-muted)]">
                      {{ m.quotaWeight }} 点/条 · {{ m.modelKey }}
                    </span>
                  </span>
                  <CheckOutlined v-if="m.modelKey === form.videoModel" class="ml-auto size-4 shrink-0" />
                </button>
                <div v-if="filteredVideoModels.length === 0" class="px-2.5 py-2 text-xs text-[var(--app-text-muted)]">
                  {{ options.videoModels.length === 0 ? '后台未启用视频模型' : '没有匹配的模型' }}
                </div>
              </div>
            </div>
          </template>
          <button type="button" class="mc-bar" title="出片用的视频模型">
            <VideoCameraOutlined />
            <span class="max-w-[180px] truncate">{{ currentVideoModel?.name || '选择视频模型' }}</span>
            <DownOutlined class="text-[10px] opacity-60" />
          </button>
        </a-popover>

        <!-- 参数 -->
        <a-popover v-model:open="paramsOpen" trigger="click" placement="bottomLeft" overlay-class-name="mc-pop">
          <template #content>
            <div class="grid w-[360px] gap-3.5 p-2">
              <div>
                <div class="mc-field-label">画幅</div>
                <div class="flex flex-wrap gap-1.5">
                  <span class="mc-seg mc-seg--on">{{ currentPlatform?.aspectRatio || '9:16' }}</span>
                  <span class="mc-seg opacity-60">跟随平台</span>
                </div>
              </div>
              <div>
                <div class="mc-field-label">分辨率</div>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="item in ['720p', '1080p']"
                    :key="item"
                    type="button"
                    class="mc-seg"
                    :class="{ 'mc-seg--on': form.resolution === item }"
                    @click="form.resolution = item"
                  >
                    {{ item.toUpperCase() }}
                  </button>
                </div>
              </div>
              <div>
                <div class="mc-field-label">时长</div>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="item in [5, 10]"
                    :key="item"
                    type="button"
                    class="mc-seg"
                    :class="{ 'mc-seg--on': form.duration === item }"
                    @click="form.duration = item"
                  >
                    {{ item }}s
                  </button>
                </div>
              </div>
              <div>
                <div class="mc-field-label">旁白语言</div>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="item in [{ value: 'zh', label: '中文' }, { value: 'en', label: 'English' }]"
                    :key="item.value"
                    type="button"
                    class="mc-seg"
                    :class="{ 'mc-seg--on': form.language === item.value }"
                    @click="form.language = item.value"
                  >
                    {{ item.label }}
                  </button>
                </div>
              </div>
              <div>
                <div class="mc-field-label">写脚本的文本模型</div>
                <div class="grid gap-0.5">
                  <button type="button" class="mc-menu-row" @click="form.textModel = ''">
                    <span class="text-[13px]">自动选择</span>
                    <span class="mc-check ml-auto" :class="{ 'mc-check--on': !form.textModel }">
                      <CheckOutlined v-if="!form.textModel" class="text-[10px]" />
                    </span>
                  </button>
                  <button
                    v-for="m in options.textModels"
                    :key="m.modelKey"
                    type="button"
                    class="mc-menu-row"
                    @click="form.textModel = m.modelKey"
                  >
                    <span class="grid gap-0.5 text-left">
                      <span class="text-[13px]">{{ m.name }}</span>
                      <span class="truncate text-xs text-[var(--app-text-muted)]">{{ m.quotaWeight }} 点 · {{ m.modelKey }}</span>
                    </span>
                    <span class="mc-check ml-auto" :class="{ 'mc-check--on': form.textModel === m.modelKey }">
                      <CheckOutlined v-if="form.textModel === m.modelKey" class="text-[10px]" />
                    </span>
                  </button>
                  <div v-if="options.textModels.length === 0" class="px-2.5 py-2 text-xs text-[var(--app-text-muted)]">
                    没有可用的文本模型
                  </div>
                </div>
              </div>
            </div>
          </template>
          <button type="button" class="mc-bar tabular-nums" title="生成参数">
            <span class="truncate">{{ paramsLabel }}</span>
            <DownOutlined class="text-[10px] opacity-60" />
          </button>
        </a-popover>

        <span class="flex-1" />

        <span class="mc-credits" :title="`写脚本预估 ${quote.scriptPoints} 点；出片另计 ${quote.videoPointsPerScript} 点/条`">
          <ThunderboltOutlined />
          <span class="tabular-nums">{{ quote.scriptPoints }}</span>
        </span>
        <button
          type="submit"
          class="mc-send"
          :disabled="!canSend"
          :title="sendHint || '写脚本（Enter，Shift+Enter 换行）'"
          aria-label="写脚本并进入工作台"
        >
          <LoadingOutlined v-if="submitting" spin />
          <ArrowUpOutlined v-else />
        </button>
      </div>
    </div>

    <p class="mc-hint" :class="{ 'mc-hint--warn': sendHint }">
      {{ sendHint || (quote.totalEstimatedPoints ? `预估共 ${quote.totalEstimatedPoints} 点（写脚本 + ${angleCount} 条出片）` : '上传即代表你拥有所上传素材的合法使用授权') }}
    </p>
  </form>
</template>

<script setup lang="ts">
import {
  ArrowUpOutlined,
  BulbOutlined,
  CheckOutlined,
  CloseOutlined,
  CopyOutlined,
  DownOutlined,
  GlobalOutlined,
  HeartOutlined,
  InstagramOutlined,
  LoadingOutlined,
  PlayCircleOutlined,
  PlaySquareOutlined,
  PlusOutlined,
  SearchOutlined,
  ShopOutlined,
  ShoppingOutlined,
  ThunderboltOutlined,
  UserAddOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import {
  createAiProject,
  getAiStudioOptions,
  quoteAiGeneration,
  type AiModelVO,
  type AiStudioOptionsVO
} from '@/api/mkt/ai';
import { getProductDetail } from '@/api/mkt/product';
import { uploadOss } from '@/api/system/oss';
import type { PlatformTypeVO } from '@/api/mkt/types';

const props = defineProps<{ productId?: number | string }>();
const emit = defineEmits<{ (event: 'created', id: number): void }>();

const MAX_PRODUCTS = 4;

const options = reactive<AiStudioOptionsVO>({
  platforms: [],
  angles: [],
  textModels: [],
  videoModels: []
});

const form = reactive({
  productId: undefined as number | undefined,
  productImages: [] as string[],
  modelAsset: '',
  refVideo: '',
  refVideoDurationSec: undefined as number | undefined,
  platform: '',
  language: 'zh',
  angles: [] as string[],
  textModel: '',
  videoModel: '',
  description: '',
  resolution: '720p',
  duration: 10
});

const productInput = ref<HTMLInputElement>();
const modelInput = ref<HTMLInputElement>();
const refInput = ref<HTMLInputElement>();
const textareaRef = ref<HTMLTextAreaElement>();

const uploadingProduct = ref(false);
const uploadingModel = ref(false);
const uploadingRef = ref(false);
const submitting = ref(false);

const productOpen = ref(false);
const platformOpen = ref(false);
const angleOpen = ref(false);
const modelOpen = ref(false);
const paramsOpen = ref(false);

const autoAngle = ref(true);
const autoCount = ref(2);
const modelSearch = ref('');

const quote = reactive({ scriptPoints: 10, videoPointsPerScript: 20, totalEstimatedPoints: 30 });

const linkedProductTitle = ref('');
const productDescription = ref('');

const currentPlatform = computed<PlatformTypeVO | undefined>(() =>
  options.platforms.find((item) => item.platformKey === form.platform)
);
const currentVideoModel = computed<AiModelVO | undefined>(() =>
  options.videoModels.find((item) => item.modelKey === form.videoModel)
);
const filteredVideoModels = computed(() => {
  const keyword = modelSearch.value.trim().toLowerCase();
  if (!keyword) return options.videoModels;
  return options.videoModels.filter(
    (item) => item.name.toLowerCase().includes(keyword) || item.modelKey.toLowerCase().includes(keyword)
  );
});

const angleCount = computed(() => (autoAngle.value ? autoCount.value : Math.max(1, form.angles.length)));
const angleLabel = computed(() => {
  if (autoAngle.value) return `自动 ×${autoCount.value}`;
  const first = options.angles.find((item) => item.key === form.angles[0]);
  return `${first?.name ?? '手动角度'}${form.angles.length > 1 ? ` 等 ${form.angles.length} 个` : ''}`;
});
const paramsLabel = computed(() =>
  [
    currentPlatform.value?.aspectRatio ?? '9:16',
    form.resolution.toUpperCase(),
    `${form.duration}s`,
    form.language === 'en' ? 'EN' : '中'
  ].join(' · ')
);

const sendHint = computed(() => {
  if (form.productImages.length === 0) return '先上传 1 张商品图';
  if (options.textModels.length === 0) return '后台未启用文本模型，请先在「营销平台配置 → 渠道与模型」中启用';
  return '';
});
const canSend = computed(() => !submitting.value && !sendHint.value);

const platformIcon = (key?: string) => {
  if (key === 'xhs') return HeartOutlined;
  if (key === 'douyin' || key === 'tiktok') return PlaySquareOutlined;
  if (key === 'tmall') return ShoppingOutlined;
  if (key === 'kuaishou') return ThunderboltOutlined;
  if (key === 'channels') return PlayCircleOutlined;
  if (key === 'douyin_deal') return ShopOutlined;
  if (key === 'reels') return InstagramOutlined;
  return GlobalOutlined;
};

const pickProducts = () => productInput.value?.click();
const pickModel = () => modelInput.value?.click();
const pickRef = () => refInput.value?.click();

const uploadFile = async (file: File): Promise<string> => {
  const fd = new FormData();
  fd.append('file', file);
  const res = await uploadOss(fd);
  return res.data?.url ?? '';
};

const addProductFiles = async (files: File[]) => {
  const room = MAX_PRODUCTS - form.productImages.length;
  const picked = files.filter((file) => file.type.startsWith('image/')).slice(0, Math.max(0, room));
  if (picked.length === 0) return;
  uploadingProduct.value = true;
  try {
    const urls = await Promise.all(picked.map(uploadFile));
    form.productImages = [...form.productImages, ...urls.filter(Boolean)].slice(0, MAX_PRODUCTS);
    if (form.productImages.length > 0) message.success('商品图已上传');
  } finally {
    uploadingProduct.value = false;
  }
};

const onProductInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  void addProductFiles(files);
};

const pickModelFile = async (file?: File) => {
  if (!file || !file.type.startsWith('image/')) return;
  uploadingModel.value = true;
  try {
    const url = await uploadFile(file);
    if (url) form.modelAsset = url;
  } finally {
    uploadingModel.value = false;
  }
};

const onModelInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  void pickModelFile(file);
};

const detectVideoDuration = (file: File): Promise<number | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? Math.ceil(video.duration) : null);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    video.src = url;
  });

const pickRefFile = async (file?: File) => {
  if (!file || !file.type.startsWith('video/')) return;
  const seconds = await detectVideoDuration(file);
  if (seconds !== null && seconds > 15) {
    message.error(`参考视频 ${seconds} 秒，超过 15 秒上限，请裁剪后再上传`);
    return;
  }
  uploadingRef.value = true;
  try {
    const url = await uploadFile(file);
    if (url) {
      form.refVideo = url;
      form.refVideoDurationSec = seconds === null ? undefined : Math.max(1, Math.min(15, seconds));
      message.success(seconds ? `参考视频已上传（${seconds} 秒）` : '参考视频已上传');
    }
  } finally {
    uploadingRef.value = false;
  }
};

const onRefInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  void pickRefFile(file);
};

const clearRef = () => {
  form.refVideo = '';
  form.refVideoDurationSec = undefined;
};

const removeProduct = (index: number) => {
  if (form.productImages.length <= 1) return;
  form.productImages.splice(index, 1);
};

const pickPlatform = (plt: PlatformTypeVO) => {
  form.platform = plt.platformKey;
  form.language = plt.language === 'en' ? 'en' : 'zh';
  platformOpen.value = false;
};

const pickVideoModel = (key: string) => {
  form.videoModel = key;
  modelOpen.value = false;
};

const toggleAngle = (key: string) => {
  autoAngle.value = false;
  const index = form.angles.indexOf(key);
  if (index >= 0) {
    form.angles.splice(index, 1);
    if (form.angles.length === 0) autoAngle.value = true;
    return;
  }
  if (form.angles.length >= 4) {
    message.info('最多选 4 个角度');
    return;
  }
  form.angles.push(key);
};

const handleDrop = (event: DragEvent) => {
  const files = Array.from(event.dataTransfer?.files ?? []);
  if (files.length === 0) return;
  void addProductFiles(files);
  const video = files.find((file) => file.type.startsWith('video/'));
  if (video) void pickRefFile(video);
};

const handlePaste = (event: ClipboardEvent) => {
  const files = Array.from(event.clipboardData?.files ?? []);
  if (files.length === 0) return;
  event.preventDefault();
  void addProductFiles(files);
  const video = files.find((file) => file.type.startsWith('video/'));
  if (video) void pickRefFile(video);
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  if (canSend.value) void handleCreate();
};

const refreshQuote = async () => {
  try {
    const res = await quoteAiGeneration({
      textModel: form.textModel || undefined,
      videoModel: form.videoModel || undefined,
      angleCount: angleCount.value,
      hasRefVideo: Boolean(form.refVideo)
    });
    if (res.data) Object.assign(quote, res.data);
  } catch {
    // 保持默认报价
  }
};

watch(
  () => [angleCount.value, form.refVideo, form.textModel, form.videoModel],
  () => {
    void refreshQuote();
  }
);

watch(
  () => form.description,
  () => {
    const el = textareaRef.value;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }
);

const loadOptions = async () => {
  const res = await getAiStudioOptions();
  if (res.data) {
    Object.assign(options, res.data);
    if (!form.platform && options.platforms.length > 0) {
      form.platform = options.platforms[0].platformKey;
      form.language = options.platforms[0].language === 'en' ? 'en' : 'zh';
    }
    if (!form.videoModel && options.videoModels.length > 0) {
      form.videoModel = options.videoModels[0].modelKey;
    }
  }
};

const prefillFromProduct = async () => {
  if (!props.productId) return;
  const res = await getProductDetail(String(props.productId));
  const product = res.data;
  if (!product) return;
  form.productId = product.id;
  linkedProductTitle.value = product.title;
  productDescription.value = product.sellingPoints || product.description || '';
  const images = [product.coverUrl, ...(product.images ?? [])].filter(Boolean).slice(0, MAX_PRODUCTS);
  if (images.length > 0) form.productImages = images;
  if (!form.description) {
    form.description = [product.title, productDescription.value].filter(Boolean).join('\n');
  }
};

const resolveTitle = () => {
  const firstLine = form.description.split('\n').map((line) => line.trim()).find(Boolean);
  return (firstLine || linkedProductTitle.value || '营销成片项目').slice(0, 60);
};

const handleCreate = async () => {
  if (!canSend.value) {
    if (sendHint.value) message.warning(sendHint.value);
    return;
  }
  submitting.value = true;
  try {
    const res = await createAiProject({
      productId: form.productId,
      title: resolveTitle(),
      productImages: [...form.productImages],
      modelAsset: form.modelAsset,
      refVideo: form.refVideo,
      refVideoDurationSec: form.refVideoDurationSec,
      platform: form.platform,
      language: form.language,
      angles: autoAngle.value ? [] : [...form.angles],
      textModel: form.textModel,
      videoModel: form.videoModel,
      description: form.description,
      resolution: form.resolution,
      duration: form.duration
    });
    message.success('已开始四环节生成，正在进入工作台');
    if (res.data) emit('created', res.data);
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  void Promise.all([loadOptions(), prefillFromProduct()]);
});
</script>

<style scoped>
.mc {
  position: relative;
  display: block;
  padding: 16px;
  border: 1px solid var(--app-surface-border);
  border-radius: 24px;
  background: var(--app-surface-bg);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.04),
    0 18px 40px -28px rgba(0, 0, 0, 0.35);
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.mc:focus-within {
  border-color: color-mix(in oklab, var(--app-text-title) 25%, transparent);
}

.mc-textarea {
  display: block;
  width: 100%;
  min-height: 84px;
  max-height: 240px;
  padding: 2px 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--app-text-title);
  font-size: 15px;
  line-height: 1.65;
  resize: none;
}

.mc-textarea::placeholder {
  color: var(--app-text-muted);
}

.mc-add-tile,
.mc-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 80px;
  width: 64px;
  flex-shrink: 0;
  border-radius: 12px;
  font-size: 12px;
  color: var(--app-text-muted);
  outline: none;
}

.mc-add-tile {
  border: 1px dashed color-mix(in oklab, var(--app-text-title) 18%, transparent);
  background: rgba(127, 127, 127, 0.08);
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.mc-add-tile:hover {
  color: var(--app-text-title);
  border-color: color-mix(in oklab, var(--app-text-title) 32%, transparent);
}

.mc-add-mini {
  display: grid;
  place-items: center;
  height: 80px;
  width: 64px;
  flex-shrink: 0;
  border: 1px dashed color-mix(in oklab, var(--app-text-title) 18%, transparent);
  border-radius: 12px;
  background: rgba(127, 127, 127, 0.08);
  color: var(--app-text-muted);
}

.mc-tile-label {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 12px 4px 4px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.62), transparent);
  color: #fff;
  font-size: 11px;
  line-height: 1.2;
}

.mc-tile-remove {
  position: absolute;
  top: -6px;
  right: -6px;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.62);
  color: #fff;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.mc-tile-wrap {
  position: relative;
  height: 80px;
  width: 64px;
  flex-shrink: 0;
}

.mc-tile-wrap:hover .mc-tile-remove {
  opacity: 1;
}

.mc-bar {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  max-width: 240px;
  padding: 0 10px;
  border-radius: 10px;
  color: var(--app-text-title);
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  transition: background 0.15s ease;
}

.mc-bar:hover {
  background: rgba(127, 127, 127, 0.12);
}

.mc-bar-accent {
  color: var(--app-accent-strong);
  font-weight: 600;
}

.mc-credits {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 4px;
  font-size: 13px;
  color: var(--app-text-muted);
}

.mc-send {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 999px;
  background: var(--app-text-title);
  color: var(--app-surface-bg);
  transition: opacity 0.15s ease;
}

.mc-send:disabled {
  background: rgba(127, 127, 127, 0.22);
  color: var(--app-text-muted);
}

.mc-send:not(:disabled):hover {
  opacity: 0.88;
}

.mc-hint {
  min-height: 18px;
  margin: 6px 4px 0;
  font-size: 12px;
  color: var(--app-text-muted);
}

.mc-hint--warn {
  color: #d48806;
}

.mc-menu-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 6px 10px;
  border-radius: 10px;
  text-align: left;
  transition: background 0.15s ease;
}

.mc-menu-row:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.mc-menu-row:hover {
  background: rgba(127, 127, 127, 0.12);
}

.mc-row-desc {
  display: -webkit-box;
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 12px;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.mc-check {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  border: 1px solid var(--app-surface-border);
  border-radius: 5px;
  color: var(--app-surface-bg);
}

.mc-check--on {
  border-color: var(--app-text-title);
  background: var(--app-text-title);
}

.mc-seg {
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--app-surface-border);
  border-radius: 999px;
  background: transparent;
  font-size: 13px;
  color: var(--app-text-muted);
  font-variant-numeric: tabular-nums;
  transition: background 0.12s ease;
}

.mc-seg:hover {
  background: rgba(127, 127, 127, 0.12);
}

.mc-seg--on {
  border-color: transparent;
  background: rgba(127, 127, 127, 0.16);
  color: var(--app-text-title);
  font-weight: 500;
}

.mc-field-label {
  padding: 0 2px 6px;
  font-size: 12px;
  color: var(--app-text-muted);
}
</style>

<style>
/* 弹层会被 teleport 到 body，必须把按钮 reset 放到全局，否则弹层里的行会带着浏览器默认边框 */
:where(.mc, .mc-pop) button {
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: inherit;
}

.mc-pop .ant-popover-inner {
  max-height: min(58vh, 360px);
  padding: 6px;
  overflow-y: auto;
}
</style>
