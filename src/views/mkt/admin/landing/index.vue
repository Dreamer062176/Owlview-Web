<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="font-medium text-base">首页与登录页展示配置</span>
            <div class="mt-1 text-xs text-gray-500">
              支持配置图片海报与短视频成片混排轮播，以及官网首页/登录页的品牌、主标题、副标题、胶囊文案与分块显隐；未配置时自动回退默认文案与深蓝主题。
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <el-button @click="openPreview('/')">预览官网首页</el-button>
            <el-button @click="openPreview('/login')">预览登录页</el-button>
            <el-button type="primary" :loading="savingSettings" @click="handleSaveSettings">保存全局设置</el-button>
          </div>
        </div>
      </template>

      <el-form v-loading="loading" :model="settings" label-width="130px" class="max-w-4xl">
        <div class="grid grid-cols-1 gap-x-6 md:grid-cols-2">
          <el-form-item label="启用多媒体轮播">
            <el-switch v-model="settings.enabled" />
            <span class="ml-3 text-xs text-gray-500">关闭后回退纯深色渐变背景</span>
          </el-form-item>

          <el-form-item label="省流量仅播封面">
            <el-switch v-model="settings.posterOnlyOnSaveData" />
            <span class="ml-3 text-xs text-gray-500">浏览器开启省流量时跳过视频加载</span>
          </el-form-item>

          <el-form-item label="登录页展示模式">
            <el-radio-group v-model="settings.layoutMode">
              <el-radio-button value="fullscreen">全屏背景舞台</el-radio-button>
              <el-radio-button value="split">左侧画框轮播</el-radio-button>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="默认停留秒数">
            <el-input-number v-model="settings.defaultDurationSec" :min="4" :max="15" :step="1" />
            <span class="ml-2 text-xs text-gray-500">秒（4–15s）</span>
          </el-form-item>

          <el-form-item label="品牌名称覆盖">
            <el-input v-model="settings.brandTitle" maxlength="64" placeholder="留空则使用默认品牌名" clearable />
          </el-form-item>

          <el-form-item label="品牌副标题覆盖">
            <el-input v-model="settings.brandSubtitle" maxlength="160" placeholder="留空则使用默认副标题" clearable />
          </el-form-item>

          <el-form-item label="官网主标题覆盖">
            <el-input v-model="settings.heroTitle" maxlength="120" placeholder="留空则使用下方「前缀 + 轮换词」" clearable />
            <span class="ml-3 text-xs text-gray-500">填写后整句静态显示，不再轮换</span>
          </el-form-item>

          <el-form-item label="官网副标题覆盖">
            <el-input v-model="settings.heroSubtitle" maxlength="255" placeholder="留空则使用默认官网副标题" clearable />
          </el-form-item>

          <el-form-item label="主标题前缀">
            <el-input v-model="settings.heroPrefix" maxlength="80" placeholder="默认：从一件商品，到一条" clearable />
          </el-form-item>

          <el-form-item label="主标题轮换词">
            <el-input
              v-model="settings.heroSwapWords"
              maxlength="255"
              placeholder="默认：爆款,大片,短片"
              clearable
            />
            <span class="ml-3 text-xs text-gray-500">英文逗号分隔，最多 6 个；缺标点自动补句号</span>
          </el-form-item>

          <el-form-item label="胶囊文案覆盖">
            <el-input v-model="settings.heroPill" maxlength="80" placeholder="默认：AI 电商短视频创作平台" clearable />
          </el-form-item>

          <el-form-item label="块级显隐" class="md:col-span-2">
            <div class="flex flex-wrap gap-x-6 gap-y-2">
              <el-checkbox v-model="settings.showBrand">顶部品牌区</el-checkbox>
              <el-checkbox v-model="settings.showPill">胶囊标签</el-checkbox>
              <el-checkbox v-model="settings.showHeroTitle">主标题</el-checkbox>
              <el-checkbox v-model="settings.showHeroSubtitle">副标题</el-checkbox>
              <el-checkbox v-model="settings.showIdeaDock">创作输入胶囊</el-checkbox>
            </div>
          </el-form-item>
        </div>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="font-medium text-base">展示素材列表（共 {{ items.length }} 条）</span>
            <div class="mt-1 text-xs text-gray-500">
              建议上传 16:9 横屏素材（图片建议 WebP/JPG，视频建议 MP4 且控制在 15MB 以内，加载更流畅）。
            </div>
          </div>
          <div class="flex gap-2">
            <el-button :loading="loading" @click="loadData">刷新</el-button>
            <el-button type="primary" @click="openCreateDialog">新增展示条目</el-button>
          </div>
        </div>
      </template>

      <div v-if="!loading && items.length === 0" class="py-10 text-center text-sm text-gray-400">
        暂未配置展示素材，点击右上角「新增展示条目」上传图片或视频即可生效。
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="(item, index) in items"
          :key="item.id"
          class="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200/80 p-3 transition dark:border-gray-700/80"
          :class="{ 'opacity-60': !item.enabled }"
        >
          <div class="flex flex-col gap-1">
            <el-button size="small" text :disabled="index === 0 || reordering" @click="moveItem(index, -1)">
              上移
            </el-button>
            <el-button
              size="small"
              text
              :disabled="index === items.length - 1 || reordering"
              @click="moveItem(index, 1)"
            >
              下移
            </el-button>
          </div>

          <div
            class="relative h-20 w-36 shrink-0 overflow-hidden rounded-lg bg-slate-900"
            @mouseenter="hoverId = item.id"
            @mouseleave="hoverId = null"
          >
            <video
              v-if="item.mediaType === 'video' && (hoverId === item.id || !item.posterUrl)"
              :src="item.mediaUrl"
              muted
              loop
              playsinline
              :autoplay="hoverId === item.id"
              preload="metadata"
              class="h-full w-full object-cover"
            />
            <img
              v-else-if="item.mediaType === 'image' || item.posterUrl"
              :src="item.mediaType === 'image' ? item.mediaUrl : item.posterUrl"
              alt=""
              class="h-full w-full object-cover"
            />
            <span
              class="absolute left-1.5 top-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[11px] font-medium text-white"
            >
              #{{ index + 1 }} · {{ item.mediaType === 'video' ? '视频' : '图片' }}
            </span>
          </div>

          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate font-medium text-sm">
                {{ item.title || '未命名展示条目' }}
              </span>
              <el-tag v-if="item.tag" size="small" effect="plain">{{ item.tag }}</el-tag>
              <el-tag size="small" :type="item.mediaType === 'video' ? 'primary' : 'success'" effect="light">
                {{ item.mediaType === 'video' ? '视频' : '图片' }}
              </el-tag>
            </div>
            <p class="m-0 line-clamp-2 text-xs text-gray-500">
              {{ item.subtitle || item.mediaUrl }}
            </p>
            <div class="flex flex-wrap gap-3 text-xs text-gray-400">
              <span v-if="item.durationSec > 0">停留 {{ item.durationSec }}s</span>
              <span v-else>跟随默认（{{ settings.defaultDurationSec }}s）</span>
              <span v-if="item.mediaType === 'video' && item.startSec > 0">从 {{ item.startSec }}s 起播</span>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <el-switch
              :model-value="item.enabled"
              :loading="busyId === item.id"
              @change="(val) => handleToggleEnabled(item, Boolean(val))"
            />
            <el-button size="small" @click="openEditDialog(item)">编辑</el-button>
            <el-popconfirm title="确认删除这条展示素材？" @confirm="handleDelete(item)">
              <template #reference>
                <el-button size="small" type="danger" plain :loading="busyId === item.id">删除</el-button>
              </template>
            </el-popconfirm>
          </div>
        </div>
      </div>
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑展示条目' : '新增展示条目'"
      width="620px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="媒体类型" prop="mediaType">
          <el-radio-group v-model="form.mediaType">
            <el-radio-button value="video">视频</el-radio-button>
            <el-radio-button value="image">图片</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item :label="form.mediaType === 'video' ? '视频地址' : '图片地址'" prop="mediaUrl">
          <div class="flex w-full gap-2">
            <el-input v-model="form.mediaUrl" placeholder="支持上传到 OSS 或直接粘贴 https:// 链接" clearable />
            <el-button :loading="uploadingMedia" @click="triggerUpload('media')">上传</el-button>
          </div>
          <input
            ref="mediaFileInput"
            type="file"
            class="hidden"
            :accept="form.mediaType === 'video' ? 'video/*' : 'image/*'"
            @change="(e) => handleFileSelected(e, 'media')"
          />
        </el-form-item>

        <el-form-item v-if="form.mediaType === 'video'" label="视频封面图">
          <div class="flex w-full gap-2">
            <el-input v-model="form.posterUrl" placeholder="可选：视频加载前及省流量模式下展示的封面" clearable />
            <el-button :loading="uploadingPoster" @click="triggerUpload('poster')">上传封面</el-button>
          </div>
          <input
            ref="posterFileInput"
            type="file"
            class="hidden"
            accept="image/*"
            @change="(e) => handleFileSelected(e, 'poster')"
          />
        </el-form-item>

        <el-form-item label="展示标题" prop="title">
          <el-input v-model="form.title" maxlength="80" placeholder="例如：AI 四环节 3 分钟出爆款带货片" />
        </el-form-item>

        <el-form-item label="副文案/提示词">
          <el-input
            v-model="form.subtitle"
            type="textarea"
            :rows="2"
            maxlength="255"
            placeholder="展示在舞台底部的补充说明或生成提示词"
          />
        </el-form-item>

        <el-form-item label="角标标签">
          <el-input v-model="form.tag" maxlength="48" placeholder="例如：抖音挂车 / 模板口播 / 精简画布" />
        </el-form-item>

        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <el-form-item label="停留秒数">
            <el-input-number v-model="form.durationSec" :min="0" :max="30" :step="1" />
            <span class="ml-2 text-xs text-gray-400">0=用全局默认</span>
          </el-form-item>

          <el-form-item v-if="form.mediaType === 'video'" label="起始秒数">
            <el-input-number v-model="form.startSec" :min="0" :max="3600" :step="0.5" :precision="1" />
          </el-form-item>
        </div>

        <el-form-item label="启用状态">
          <el-switch v-model="form.enabled" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingItem" @click="handleSubmitItem">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import {
  createAdminLandingItem,
  DEFAULT_LANDING_SETTINGS,
  deleteAdminLandingItem,
  getAdminLandingShowcase,
  reorderAdminLandingItems,
  updateAdminLandingItem,
  updateAdminLandingSettings,
  type LandingMediaType,
  type LandingSettings,
  type LandingShowcaseItem
} from '@/api/mkt/landing';
import { uploadOss } from '@/api/system/oss';

const loading = ref(false);
const savingSettings = ref(false);
const savingItem = ref(false);
const reordering = ref(false);
const busyId = ref<number | string | null>(null);
const hoverId = ref<number | string | null>(null);

const settings = reactive<LandingSettings>({ ...DEFAULT_LANDING_SETTINGS });
const items = ref<LandingShowcaseItem[]>([]);

const dialogVisible = ref(false);
const editingId = ref<number | string | null>(null);
const formRef = ref<FormInstance>();
const uploadingMedia = ref(false);
const uploadingPoster = ref(false);
const mediaFileInput = ref<HTMLInputElement>();
const posterFileInput = ref<HTMLInputElement>();

const form = reactive<{
  mediaType: LandingMediaType;
  mediaUrl: string;
  posterUrl: string;
  title: string;
  subtitle: string;
  tag: string;
  startSec: number;
  durationSec: number;
  enabled: boolean;
}>({
  mediaType: 'video',
  mediaUrl: '',
  posterUrl: '',
  title: '',
  subtitle: '',
  tag: '',
  startSec: 0,
  durationSec: 0,
  enabled: true
});

const formRules: FormRules = {
  mediaType: [{ required: true, message: '请选择媒体类型', trigger: 'change' }],
  mediaUrl: [{ required: true, message: '请上传或填写媒体地址', trigger: 'blur' }]
};

const loadData = async () => {
  loading.value = true;
  try {
    const res = await getAdminLandingShowcase();
    Object.assign(settings, DEFAULT_LANDING_SETTINGS, res.data?.settings || {});
    items.value = res.data?.items || [];
  } finally {
    loading.value = false;
  }
};

const handleSaveSettings = async () => {
  savingSettings.value = true;
  try {
    const res = await updateAdminLandingSettings({ ...settings });
    Object.assign(settings, DEFAULT_LANDING_SETTINGS, res.data || {});
    ElMessage.success('全局展示设置已保存');
  } finally {
    savingSettings.value = false;
  }
};

const openCreateDialog = () => {
  editingId.value = null;
  Object.assign(form, {
    mediaType: 'video',
    mediaUrl: '',
    posterUrl: '',
    title: '',
    subtitle: '',
    tag: '',
    startSec: 0,
    durationSec: 0,
    enabled: true
  });
  dialogVisible.value = true;
};

const openEditDialog = (item: LandingShowcaseItem) => {
  editingId.value = item.id;
  Object.assign(form, {
    mediaType: item.mediaType || 'video',
    mediaUrl: item.mediaUrl || '',
    posterUrl: item.posterUrl || '',
    title: item.title || '',
    subtitle: item.subtitle || '',
    tag: item.tag || '',
    startSec: Number(item.startSec || 0),
    durationSec: Number(item.durationSec || 0),
    enabled: item.enabled !== false
  });
  dialogVisible.value = true;
};

const triggerUpload = (target: 'media' | 'poster') => {
  if (target === 'media') {
    mediaFileInput.value?.click();
  } else {
    posterFileInput.value?.click();
  }
};

const handleFileSelected = async (event: Event, target: 'media' | 'poster') => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const fd = new FormData();
  fd.append('file', file);
  if (target === 'media') uploadingMedia.value = true;
  else uploadingPoster.value = true;
  try {
    const res = await uploadOss(fd);
    const url = res.data?.url;
    if (!url) {
      ElMessage.error('上传成功但未返回地址');
      return;
    }
    if (target === 'media') {
      form.mediaUrl = url;
    } else {
      form.posterUrl = url;
    }
    ElMessage.success('上传成功');
  } finally {
    if (target === 'media') uploadingMedia.value = false;
    else uploadingPoster.value = false;
    input.value = '';
  }
};

const handleSubmitItem = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  savingItem.value = true;
  try {
    const payload = {
      mediaType: form.mediaType,
      mediaUrl: form.mediaUrl.trim(),
      posterUrl: form.mediaType === 'video' ? form.posterUrl.trim() : '',
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      tag: form.tag.trim(),
      startSec: form.mediaType === 'video' ? Number(form.startSec || 0) : 0,
      durationSec: Number(form.durationSec || 0),
      enabled: form.enabled
    };
    if (editingId.value) {
      await updateAdminLandingItem(editingId.value, payload);
      ElMessage.success('展示条目已更新');
    } else {
      await createAdminLandingItem(payload);
      ElMessage.success('展示条目已新增');
    }
    dialogVisible.value = false;
    await loadData();
  } finally {
    savingItem.value = false;
  }
};

const handleToggleEnabled = async (item: LandingShowcaseItem, enabled: boolean) => {
  busyId.value = item.id;
  try {
    await updateAdminLandingItem(item.id, { enabled });
    item.enabled = enabled;
    ElMessage.success(enabled ? '已启用' : '已停用');
  } finally {
    busyId.value = null;
  }
};

const handleDelete = async (item: LandingShowcaseItem) => {
  busyId.value = item.id;
  try {
    await deleteAdminLandingItem(item.id);
    ElMessage.success('已删除');
    await loadData();
  } finally {
    busyId.value = null;
  }
};

const moveItem = async (index: number, delta: number) => {
  const target = index + delta;
  if (target < 0 || target >= items.value.length) return;
  const copy = [...items.value];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  items.value = copy;
  reordering.value = true;
  try {
    await reorderAdminLandingItems(copy.map((it) => it.id));
    ElMessage.success('排序已保存');
  } catch {
    await loadData();
  } finally {
    reordering.value = false;
  }
};

const openPreview = (path: string) => {
  window.open(path, '_blank', 'noopener,noreferrer');
};

onMounted(() => {
  void loadData();
});
</script>
