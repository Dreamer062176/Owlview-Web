<template>
  <a-drawer
    :open="visible"
    title="直发并挂小黄车"
    :width="560"
    destroy-on-close
    @close="emit('update:visible', false)"
  >
    <a-form layout="vertical">
      <a-form-item label="目标投放平台" required>
        <a-select v-model:value="form.platform" placeholder="选择已启用平台" class="w-full">
          <a-select-option v-for="plt in platforms" :key="plt.platformKey" :value="plt.platformKey">
            {{ plt.name }}
          </a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item v-if="platformAccounts.length > 0" label="多账号矩阵分发（可多选，留空则按单任务创建）">
        <a-select
          v-model:value="selectedAccountIds"
          mode="multiple"
          allow-clear
          placeholder="选择要同时分发的官方账号"
          class="w-full"
        >
          <a-select-option v-for="acc in platformAccounts" :key="acc.id" :value="acc.id">
            {{ acc.accountName }} (#{{ acc.id }})
          </a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item :label="`发布标题（建议 ≤ ${titleLimit} 字）`">
        <a-input
          v-model:value="form.title"
          :maxlength="titleLimit + 20"
          show-count
          placeholder="短视频标题与前 3 秒钩子（自动从成片/文案带入）"
        />
        <div v-if="form.title.length > titleLimit" class="mt-1 text-xs text-amber-600">
          当前标题 {{ form.title.length }} 字，超出 {{ form.platform }} 建议上限（{{ titleLimit }} 字），可能被平台截断
        </div>
      </a-form-item>

      <a-form-item label="发布正文 / 口播简介">
        <a-textarea
          v-model:value="form.body"
          :rows="3"
          placeholder="自动预填成片口播稿或文案正文，可微调"
        />
      </a-form-item>

      <a-form-item :label="`话题标签（建议 ≤ ${hashtagLimit} 个，空格或逗号分隔）`">
        <a-input
          v-model:value="hashtagInput"
          placeholder="如：好物推荐 居家必备 源头工厂"
        />
        <div v-if="parsedHashtags.length > hashtagLimit" class="mt-1 text-xs text-amber-600">
          当前已填 {{ parsedHashtags.length }} 个话题，超出平台建议上限（{{ hashtagLimit }} 个）
        </div>
      </a-form-item>

      <a-form-item label="成片视频 URL">
        <a-input v-model:value="form.videoUrl" placeholder="自动带入成片地址，或手动粘贴" />
      </a-form-item>

      <a-form-item label="视频封面图 URL（选填）">
        <a-input v-model:value="form.coverUrl" placeholder="留空将使用视频首帧，或粘贴封面图链接" />
      </a-form-item>

      <a-form-item label="待挂商品 item_id（多个用逗号分隔）">
        <a-input v-model:value="cartItemIdInput" placeholder="如：369852147（已关联商品时自动按平台匹配）" />
        <div v-if="autoMatchedTip" class="mt-1 text-xs text-emerald-600">{{ autoMatchedTip }}</div>
        <div v-if="!form.productId" class="mt-1 text-xs opacity-65">
          尚未关联商品？可先导出素材，或
          <a class="text-[#1677ff] underline" @click="goProductLib">去商品库补建并绑定 item_id</a>
        </div>
      </a-form-item>

      <a-form-item label="定时排期发布时间（选填，留空则立即提交）">
        <a-input
          v-model:value="form.scheduledAt"
          placeholder="如：2026-12-10 18:00:00（从发布日历点击日期将自动预填）"
        />
      </a-form-item>
    </a-form>

    <a-alert v-if="fallbackInfo" type="warning" show-icon :message="fallbackInfo" class="mt-3">
      <template #description>
        <div class="mt-1 text-xs opacity-80">
          降级闭环步骤：① 导出素材包 → ② 平台发布后标记已发 → ③ 手动挂车后标记已挂车 → ④ 回填播放/成交数据
        </div>
        <a-space wrap class="mt-2">
          <a-button size="small" :loading="exporting" @click="handleExport">1. 导出素材包</a-button>
          <a-button size="small" type="primary" :disabled="markedPublished" @click="handleMarkPublished">
            {{ markedPublished ? '✓ 已标记已发' : '2. 我已手动发布' }}
          </a-button>
          <a-button
            v-if="hasCartItems"
            size="small"
            :disabled="markedCartAttached"
            @click="handleMarkCartAttached"
          >
            {{ markedCartAttached ? '✓ 已标记挂车' : '3. 我已手动挂车' }}
          </a-button>
          <a-button size="small" type="link" @click="goPublishDetail">4. 去详情回填效果 →</a-button>
        </a-space>
      </template>
    </a-alert>

    <template #footer>
      <div class="flex justify-end gap-2">
        <a-button @click="emit('update:visible', false)">关闭</a-button>
        <a-button type="primary" :loading="submitting" @click="handleDirectSubmit">直发并挂小黄车</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import { getProductDetail } from '@/api/mkt/product';
import {
  createBatchPublishJobs,
  createPublishJob,
  exportPublishJob,
  listPlatformAccounts,
  markPublishCartAttached,
  markPublishJobDone,
  submitPublishJob,
  type PlatformAccountVO
} from '@/api/mkt/publish';
import type { PlatformTypeVO, ProductLinkItem } from '@/api/mkt/types';

const props = defineProps<{
  visible: boolean;
  defaultProductId?: number;
  defaultAssetId?: number;
  defaultTitle?: string;
  defaultBody?: string;
  defaultHashtags?: string[];
  defaultCoverUrl?: string;
  defaultItemId?: string;
  defaultVideoUrl?: string;
  defaultScheduledAt?: string;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  submitted: [];
}>();

const router = useRouter();
const platforms = ref<PlatformTypeVO[]>([]);
const allAccounts = ref<PlatformAccountVO[]>([]);
const selectedAccountIds = ref<number[]>([]);
const submitting = ref(false);
const exporting = ref(false);
const fallbackInfo = ref('');
const createdJobId = ref<number | null>(null);
const markedPublished = ref(false);
const markedCartAttached = ref(false);
const cartItemIdInput = ref('');
const hashtagInput = ref('');
const productLinks = ref<ProductLinkItem[]>([]);
const autoMatchedTip = ref('');

const form = reactive({
  platform: '',
  assetId: 0,
  productId: undefined as number | undefined,
  title: '',
  body: '',
  coverUrl: '',
  videoUrl: '',
  scheduledAt: ''
});

const titleLimit = computed(() => {
  if (form.platform === 'xhs') return 20;
  if (form.platform === 'douyin' || form.platform === 'kuaishou') return 55;
  return 60;
});

const hashtagLimit = computed(() => {
  if (form.platform === 'douyin') return 5;
  if (form.platform === 'xhs') return 10;
  return 8;
});

const parsedHashtags = computed(() =>
  hashtagInput.value
    .split(/[,，\s#]+/)
    .map((s) => s.trim())
    .filter(Boolean)
);

const hasCartItems = computed(() =>
  cartItemIdInput.value
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean).length > 0
);

const platformAccounts = computed(() =>
  allAccounts.value.filter((a) => a.platform === form.platform && a.status === 'active')
);

const loadPlatforms = async () => {
  const [res, accRes] = await Promise.all([
    listEnabledPlatformTypes(),
    listPlatformAccounts().catch(() => null)
  ]);
  platforms.value = res.data ?? [];
  allAccounts.value = accRes?.data ?? [];
  if (!form.platform && platforms.value.length > 0) {
    form.platform = platforms.value[0].platformKey;
  }
};

const syncMatchedItemIdForPlatform = () => {
  if (!form.platform || productLinks.value.length === 0) {
    autoMatchedTip.value = '';
    return;
  }
  const exact = productLinks.value.find((l) => l.platform === form.platform && l.itemId);
  if (exact?.itemId) {
    cartItemIdInput.value = exact.itemId;
    autoMatchedTip.value = `已自动匹配 ${form.platform} 平台 item_id：${exact.itemId}`;
  } else if (!props.defaultItemId) {
    cartItemIdInput.value = '';
    autoMatchedTip.value = '';
  }
};

watch(
  () => form.platform,
  () => {
    syncMatchedItemIdForPlatform();
  }
);

watch(
  () => props.visible,
  async (open) => {
    if (!open) return;
    fallbackInfo.value = '';
    createdJobId.value = null;
    markedPublished.value = false;
    markedCartAttached.value = false;
    selectedAccountIds.value = [];
    productLinks.value = [];
    autoMatchedTip.value = '';
    form.productId = props.defaultProductId;
    form.assetId = props.defaultAssetId ?? 0;
    form.title = props.defaultTitle ?? '';
    form.body = props.defaultBody ?? '';
    form.coverUrl = props.defaultCoverUrl ?? '';
    form.videoUrl = props.defaultVideoUrl ?? '';
    form.scheduledAt = props.defaultScheduledAt ?? '';
    cartItemIdInput.value = props.defaultItemId ?? '';
    hashtagInput.value = (props.defaultHashtags ?? []).join(' ');
    if (props.defaultProductId) {
      try {
        const res = await getProductDetail(props.defaultProductId);
        productLinks.value = res.data?.links ?? [];
        if (!props.defaultItemId) {
          syncMatchedItemIdForPlatform();
        }
      } catch {
        productLinks.value = [];
      }
    }
  }
);

const handleDirectSubmit = async () => {
  if (!form.platform) {
    message.warning('请选择投放平台');
    return;
  }
  submitting.value = true;
  try {
    const cartItemIds = cartItemIdInput.value
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const basePayload = {
      platform: form.platform,
      assetId: form.assetId,
      productId: form.productId,
      cartItemIds,
      title: form.title,
      body: form.body,
      hashtags: parsedHashtags.value,
      coverUrl: form.coverUrl,
      videoUrl: form.videoUrl,
      accountIds: selectedAccountIds.value,
      scheduledAt: form.scheduledAt.trim() || undefined
    };
    if (selectedAccountIds.value.length > 1) {
      const batchRes = await createBatchPublishJobs(basePayload);
      const ids = batchRes.data ?? [];
      message.success(`已为 ${ids.length} 个账号批量创建矩阵分发任务，可在发布中心分别跟踪与提交`);
      emit('submitted');
      emit('update:visible', false);
      return;
    }
    const createRes = await createPublishJob(basePayload);
    const jobId = createRes.data;
    createdJobId.value = jobId;
    if (form.scheduledAt.trim()) {
      message.success(`已创建定时排期任务（${form.scheduledAt.trim()}）`);
      emit('submitted');
      emit('update:visible', false);
      return;
    }
    const submitRes = await submitPublishJob(jobId);
    if (!submitRes.data?.accepted) {
      fallbackInfo.value = `${submitRes.data?.reason || '官方接口申请中'}，请按以下降级步骤完成闭环。`;
      emit('submitted');
      return;
    }
    message.success('已提交官方直发审核');
    emit('submitted');
    emit('update:visible', false);
  } finally {
    submitting.value = false;
  }
};

const handleExport = async () => {
  if (!createdJobId.value) return;
  exporting.value = true;
  try {
    const res = await exportPublishJob(createdJobId.value);
    const blob = new Blob([JSON.stringify(res.data ?? {}, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `publish-manifest-${createdJobId.value}.json`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('已导出素材包清单');
  } finally {
    exporting.value = false;
  }
};

const handleMarkPublished = async () => {
  if (!createdJobId.value) return;
  await markPublishJobDone(createdJobId.value);
  markedPublished.value = true;
  message.success('已标记为已发布');
  emit('submitted');
};

const handleMarkCartAttached = async () => {
  if (!createdJobId.value) return;
  await markPublishCartAttached(createdJobId.value);
  markedCartAttached.value = true;
  message.success('已标记为已挂车');
  emit('submitted');
};

const goPublishDetail = () => {
  if (!createdJobId.value) return;
  emit('update:visible', false);
  void router.push(`/mkt/publish/${createdJobId.value}`);
};

const goProductLib = () => {
  emit('update:visible', false);
  void router.push('/mkt/product');
};

onMounted(() => {
  void loadPlatforms();
});
</script>
