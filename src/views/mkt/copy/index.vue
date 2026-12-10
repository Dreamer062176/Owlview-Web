<template>
  <div class="flex h-[calc(100vh-88px)] flex-col gap-4 p-4 lg:flex-row">
    <!-- 左栏：四段文案编辑器（固定 460px，全高吸底操作栏） -->
    <a-card
      :bordered="false"
      title="平台四段文案与合规扫描"
      class="flex w-full shrink-0 flex-col lg:w-[460px]"
      :body-style="{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', padding: '16px' }"
    >
      <div class="flex-1 overflow-y-auto pr-1">
        <a-form layout="vertical">
          <a-row :gutter="12">
            <a-col :span="14">
              <a-form-item label="关联商品" class="!mb-3">
                <a-select
                  v-model:value="form.productId"
                  allow-clear
                  show-search
                  option-filter-prop="label"
                  placeholder="可选：按商品卖点生成"
                >
                  <a-select-option v-for="p in products" :key="p.id" :value="p.id" :label="p.title">
                    {{ p.title }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="10">
              <a-form-item label="投放平台" class="!mb-3">
                <a-select v-model:value="form.platform">
                  <a-select-option v-for="p in platforms" :key="p.platformKey" :value="p.platformKey">
                    {{ p.name }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>

          <a-form-item label="卖点提示" class="!mb-3">
            <a-input v-model:value="hint" placeholder="可选：补充促销机制/人群/场景，用于 AI 生成" />
          </a-form-item>
          <a-form-item label="标题" class="!mb-3">
            <a-input v-model:value="form.title" placeholder="前3秒抓眼标题" />
          </a-form-item>
          <a-form-item label="正文" class="!mb-3">
            <a-textarea v-model:value="form.body" :rows="4" />
          </a-form-item>
          <a-form-item label="话题标签" class="!mb-3">
            <a-input v-model:value="form.hashtags" placeholder="#好物推荐 #夏季防晒" />
          </a-form-item>
          <a-form-item label="口播稿" class="!mb-2">
            <a-textarea v-model:value="form.voiceover" :rows="3" />
          </a-form-item>
        </a-form>

        <a-alert v-if="hits.length > 0" type="error" show-icon message="命中合规风险词" class="mt-3">
          <template #description>
            <a-space wrap class="mt-1">
              <a-tag v-for="(h, i) in hits" :key="i" color="error">
                {{ h.word }}（{{ h.reason }}）
              </a-tag>
              <a-button size="small" danger @click="handleStripRiskWords">一键剔除风险词</a-button>
            </a-space>
          </template>
        </a-alert>
      </div>

      <div class="mt-4 border-t pt-3" style="border-color: var(--app-surface-border)">
        <a-space wrap class="w-full justify-between">
          <a-button type="primary" :loading="generating" @click="handleGenerate">AI 生成（{{ copyPoints }} 点）</a-button>
          <a-space>
            <a-button :loading="scanning" @click="handleScan">合规扫描</a-button>
            <a-button @click="handleCopyAll">复制</a-button>
            <a-button type="dashed" :loading="saving" @click="handleSave">保存</a-button>
            <a-button v-if="publishEnabled" @click="publishVisible = true">带文案直发</a-button>
          </a-space>
        </a-space>
      </div>
    </a-card>

    <!-- 右栏：已保存文案列表（全高） -->
    <a-card
      :bordered="false"
      title="已保存文案（点击行可回填编辑）"
      class="flex min-w-0 flex-1 flex-col"
      :body-style="{ flex: 1, overflowY: 'auto', padding: '16px' }"
    >
      <template #extra>
        <a-button size="small" @click="loadCopies">刷新</a-button>
      </template>
      <a-table
        :columns="columns"
        :data-source="rows"
        row-key="id"
        :pagination="false"
        :custom-row="customRow"
      />
    </a-card>

    <QuickPublishDrawer
      v-model:visible="publishVisible"
      :default-product-id="form.productId"
      :default-title="form.title"
      :default-body="form.body || form.voiceover"
      :default-hashtags="form.hashtags ? form.hashtags.split(/[\s,#，]+/).filter(Boolean) : []"
    />
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, reactive, ref } from 'vue';
import {
  generateCopyByAi,
  pageCopies,
  saveCopyRecord,
  scanCopyText,
  type ComplianceHit,
  type CopyVO
} from '@/api/mkt/m2';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import { listProducts } from '@/api/mkt/product';
import { getQuotaPricing } from '@/api/mkt/quota';
import type { PlatformTypeVO, ProductVO } from '@/api/mkt/types';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const columns = [
  { title: '平台', dataIndex: 'platform', width: 100 },
  { title: '标题', dataIndex: 'title', ellipsis: true },
  { title: '标签', dataIndex: 'hashtags', width: 150, ellipsis: true },
  { title: '创建时间', dataIndex: 'createTime', width: 165 }
];

const platforms = ref<PlatformTypeVO[]>([]);
const products = ref<ProductVO[]>([]);
const rows = ref<CopyVO[]>([]);
const hits = ref<ComplianceHit[]>([]);
const hint = ref('');
const generating = ref(false);
const scanning = ref(false);
const saving = ref(false);
const copyPoints = ref(5);
const publishVisible = ref(false);
// P0 只做 AI 生成与下载，发布入口统一隐藏（接口与组件保留）
const publishEnabled = false;

const form = reactive({
  productId: undefined as number | undefined,
  platform: 'douyin',
  title: '',
  body: '',
  hashtags: '',
  voiceover: ''
});

const loadCopies = async () => {
  const res = await pageCopies({ pageNum: 1, pageSize: 20 });
  rows.value = res.data?.rows ?? [];
};

const customRow = (record: CopyVO) => ({
  style: { cursor: 'pointer' },
  onClick: () => {
    form.productId = record.productId;
    form.platform = record.platform;
    form.title = record.title;
    form.body = record.body;
    form.hashtags = record.hashtags;
    form.voiceover = record.voiceover;
  }
});

const handleGenerate = async () => {
  if (!form.productId && !hint.value.trim()) {
    message.warning('请先选择一个商品或填写卖点提示');
    return;
  }
  generating.value = true;
  try {
    const res = await generateCopyByAi({
      productId: form.productId,
      platform: form.platform,
      hint: hint.value.trim()
    });
    if (res.data) {
      form.title = res.data.title || '';
      form.body = res.data.body || '';
      form.hashtags = res.data.hashtags || '';
      form.voiceover = res.data.voiceover || '';
      hits.value = res.data.flags ?? [];
      message.success(`已由 ${res.data.modelKey} 生成四段文案`);
    }
  } finally {
    generating.value = false;
  }
};

const handleScan = async () => {
  scanning.value = true;
  try {
    const content = `${form.title}\n${form.body}\n${form.voiceover}`;
    const res = await scanCopyText(form.platform, content);
    hits.value = res.data ?? [];
    if (hits.value.length === 0) message.success('未命中广告法极限词与功效禁词');
  } finally {
    scanning.value = false;
  }
};

const handleCopyAll = async () => {
  const parts = [
    form.title ? `【标题】${form.title}` : '',
    form.body ? `【正文】\n${form.body}` : '',
    form.hashtags ? `【标签】${form.hashtags}` : '',
    form.voiceover ? `【口播稿】\n${form.voiceover}` : ''
  ].filter(Boolean);
  if (parts.length === 0) {
    message.warning('当前文案为空');
    return;
  }
  await navigator.clipboard.writeText(parts.join('\n\n'));
  message.success('已复制全套四段文案');
};

const handleStripRiskWords = async () => {
  const words = hits.value.map((h) => h.word).filter(Boolean);
  for (const w of words) {
    form.title = form.title.replaceAll(w, '');
    form.body = form.body.replaceAll(w, '');
    form.voiceover = form.voiceover.replaceAll(w, '');
  }
  message.success(`已剔除 ${words.length} 处风险词`);
  await handleScan();
};

const handleSave = async () => {
  saving.value = true;
  try {
    await saveCopyRecord({ ...form });
    message.success('文案已保存至作品库');
    await loadCopies();
  } finally {
    saving.value = false;
  }
};

onMounted(async () => {
  const [pltRes, prodRes, priceRes] = await Promise.all([
    listEnabledPlatformTypes(),
    listProducts({ pageNum: 1, pageSize: 50 }),
    getQuotaPricing().catch(() => null),
    loadCopies()
  ]);
  platforms.value = pltRes.data ?? [];
  products.value = prodRes.data?.rows ?? [];
  if (priceRes?.data?.copyGenerate) copyPoints.value = priceRes.data.copyGenerate;
  if (platforms.value.length > 0) form.platform = platforms.value[0].platformKey;
});
</script>
