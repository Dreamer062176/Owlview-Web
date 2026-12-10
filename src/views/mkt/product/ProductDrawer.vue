<template>
  <DrawerShell
    :open="visible"
    :title="isEdit ? '编辑商品' : '新建商品'"
    :width="680"
    confirm-text="保存商品"
    :confirm-loading="submitting"
    @update:open="emit('update:visible', $event)"
    @confirm="handleSubmit"
  >
    <div class="rounded-[var(--app-radius-control)] bg-[var(--app-fill-weak)] p-3">
      <div class="mb-2 text-xs text-[var(--app-text-muted)]">粘贴商品链接快速抓取（抓取失败可直接手填）</div>
      <div class="flex gap-2">
        <a-input v-model:value="scrapeUrlInput" placeholder="https://..." allow-clear />
        <a-button type="primary" ghost :loading="scraping" @click="handleScrape">抓取</a-button>
      </div>
    </div>

    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }">
      <a-divider orientation="left">基本信息</a-divider>
      <a-form-item label="商品类型" name="productType">
        <a-radio-group v-model:value="form.productType">
          <a-radio value="goods">实物商品</a-radio>
          <a-radio value="group_deal">团购套餐</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="类目" name="category">
        <a-select v-model:value="form.category" :options="categoryOptions" class="w-full" />
      </a-form-item>
      <a-form-item label="商品标题" name="title">
        <a-input v-model:value="form.title" :maxlength="200" show-count placeholder="请输入商品标题" />
      </a-form-item>
      <a-form-item label="价格（元）">
        <a-input-number v-model:value="priceYuan" :min="0" :precision="2" :step="1" class="w-[200px]" />
      </a-form-item>
      <a-form-item label="商品主图">
        <div class="w-full space-y-2">
          <div class="flex gap-2">
            <a-input v-model:value="form.coverUrl" placeholder="输入主图链接、链接抓取回填或右侧直接上传" />
            <a-upload :show-upload-list="false" :custom-request="handleUploadCover" accept="image/*">
              <a-button :loading="uploadingCover">上传主图</a-button>
            </a-upload>
          </div>
          <a-image
            v-if="form.coverUrl"
            :src="form.coverUrl"
            :width="112"
            :height="112"
            class="overflow-hidden rounded-[var(--app-radius-control)] border"
          />
        </div>
      </a-form-item>
      <a-form-item label="核心卖点">
        <a-textarea v-model:value="form.sellingPoints" :rows="3" placeholder="材质、功效、促销点等" />
      </a-form-item>
      <a-form-item label="可见性">
        <a-radio-group v-model:value="form.visibility">
          <a-radio value="team">团队可见</a-radio>
          <a-radio value="self">仅本人可见</a-radio>
        </a-radio-group>
      </a-form-item>

      <template v-if="form.productType === 'group_deal'">
        <a-divider orientation="left">团购套餐信息</a-divider>
        <a-form-item label="门店名称">
          <a-input v-model:value="dealInfo.storeName" placeholder="如：XX火锅（朝阳大悦城店）" />
        </a-form-item>
        <a-form-item label="门店地址">
          <a-input v-model:value="dealInfo.storeAddress" placeholder="省市区与详细地址" />
        </a-form-item>
        <a-form-item label="套餐内容">
          <a-textarea v-model:value="dealInfo.packageItems" :rows="2" placeholder="包含菜品/服务明细" />
        </a-form-item>
        <a-form-item label="核销有效期">
          <a-input v-model:value="dealInfo.validPeriod" placeholder="如：购买后 30 天内有效" />
        </a-form-item>
      </template>

      <a-divider orientation="left">
        <span>平台挂车与货盘 ID</span>
        <a-button type="link" size="small" class="ml-2" @click="itemIdGuideVisible = true">如何获取 item_id？</a-button>
      </a-divider>
      <div class="space-y-3">
        <div
          v-for="(link, idx) in form.links"
          :key="idx"
          class="space-y-2 rounded-[var(--app-radius-control)] border border-[var(--app-surface-border)] p-3"
        >
          <div class="flex items-center justify-between gap-2">
            <a-select
              v-model:value="link.platform"
              placeholder="选择投放平台"
              :options="platformOptions"
              class="w-[200px]"
              @change="onPlatformChange(link)"
            />
            <a-tag v-if="platformMap[link.platform]?.attachCart" color="success">
              支持{{ platformMap[link.platform]?.cartLabel || '挂车' }}
            </a-tag>
            <a-button type="link" danger @click="form.links.splice(idx, 1)">移除</a-button>
          </div>
          <a-input v-model:value="link.itemId" placeholder="平台商品 item_id（挂小黄车主键）" />
          <div class="grid grid-cols-2 gap-2">
            <a-input v-model:value="link.shopId" placeholder="店铺 / 橱窗 shop_id（选填）" />
            <a-input v-model:value="link.url" placeholder="平台商品链接 URL（选填）" />
          </div>
          <div
            v-for="field in platformMap[link.platform]?.extraFields ?? []"
            :key="field.key"
            class="flex items-center gap-2"
          >
            <span class="w-28 text-xs text-[var(--app-text-muted)]">
              {{ field.label }}<span v-if="field.required" class="text-red-500">*</span>
            </span>
            <a-input v-model:value="link.extra[field.key]" :placeholder="`请输入${field.label}`" />
          </div>
        </div>
        <a-button size="small" @click="addPlatformLink">+ 添加投放平台链接</a-button>
      </div>
    </a-form>

    <a-modal
      v-model:open="itemIdGuideVisible"
      title="如何获取平台商品 item_id？"
      :width="520"
      :footer="null"
    >
      <div class="space-y-3 text-sm leading-6">
        <div class="rounded-[var(--app-radius-control)] bg-[var(--app-accent-soft)] p-3 text-xs text-[var(--app-accent-strong)]">
          <strong>item_id</strong> 是挂小黄车/商品卡的唯一主键。未填写时仍可先生成成片与导出素材包，后续再补填。
        </div>
        <div>
          <strong>1. 抖音小店 / 抖店后台：</strong>
          进入「抖店后台 → 商品 → 商品管理」，在商品标题下方复制「商品 ID」（通常为 19 位纯数字，如 <code>369852147...</code>）。
        </div>
        <div>
          <strong>2. 抖音橱窗 / 精选联盟：</strong>
          在抖音 APP 选品广场点开商品 → 点击右上角「分享 → 复制链接」，链接中的 <code>id=</code> 后方数字即为 <code>item_id</code>。
        </div>
        <div>
          <strong>3. 抖音团购 / 本地生活：</strong>
          进入「抖音来客 → 商品管理 → 团购商品」，复制对应套餐的「商品 ID」即可。
        </div>
        <div>
          <strong>4. 官方货盘自动同步：</strong>
          官方接口审批通过并完成平台授权后，可在「商品库 → 平台货盘」一键拉取配对，无需手填。
        </div>
      </div>
      <template #footer>
        <a-button type="primary" @click="itemIdGuideVisible = false">我知道了</a-button>
      </template>
    </a-modal>
  </DrawerShell>
</template>

<script setup lang="ts">
import type { FormInstance } from 'ant-design-vue';
import { message } from 'ant-design-vue';
import { computed, reactive, ref, watch } from 'vue';
import DrawerShell from '@/components/mkt/DrawerShell.vue';
import { createProduct, scrapeProductUrl, updateProduct } from '@/api/mkt/product';
import { uploadOss } from '@/api/system/oss';
import type {
  PlatformTypeVO,
  ProductBO,
  ProductDealInfo,
  ProductLinkItem,
  ProductVO
} from '@/api/mkt/types';

const props = defineProps<{
  visible: boolean;
  initialData: ProductVO | null;
  enabledPlatforms: PlatformTypeVO[];
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  saved: [];
}>();

const categoryOptions = [
  { value: 'beauty', label: '美妆个护' },
  { value: 'food', label: '食品饮料' },
  { value: 'apparel', label: '服饰鞋包' },
  { value: 'home', label: '家居日用' },
  { value: 'digital', label: '3C 数码' },
  { value: 'other', label: '其他类目' }
];

const formRef = ref<FormInstance>();
const submitting = ref(false);
const scraping = ref(false);
const uploadingCover = ref(false);
const itemIdGuideVisible = ref(false);

const handleUploadCover = async (opt: { file: any }) => {
  uploadingCover.value = true;
  try {
    const fd = new FormData();
    fd.append('file', opt.file);
    const res = await uploadOss(fd);
    form.coverUrl = res.data?.url ?? '';
    message.success('商品主图上传成功');
  } finally {
    uploadingCover.value = false;
  }
};
const scrapeUrlInput = ref('');
const priceYuan = ref<number | undefined>(undefined);

const createDefaultForm = (): ProductBO => ({
  productType: 'goods',
  category: 'other',
  title: '',
  sellingPoints: '',
  price: undefined,
  coverUrl: '',
  images: [],
  description: '',
  status: 'active',
  visibility: 'team',
  sourceUrl: '',
  links: []
});

const form = reactive<ProductBO>(createDefaultForm());
const dealInfo = reactive<ProductDealInfo>({
  storeName: '',
  storeAddress: '',
  packageItems: '',
  validPeriod: ''
});

const isEdit = computed(() => props.initialData !== null);

const platformMap = computed<Record<string, PlatformTypeVO>>(() => {
  const map: Record<string, PlatformTypeVO> = {};
  for (const item of props.enabledPlatforms) {
    map[item.platformKey] = item;
  }
  return map;
});

const platformOptions = computed(() =>
  props.enabledPlatforms.map((item) => ({ label: item.name, value: item.platformKey }))
);

const rules = {
  productType: [{ required: true, message: '请选择商品类型', trigger: 'change' }],
  category: [{ required: true, message: '请选择类目', trigger: 'change' }],
  title: [{ required: true, message: '请输入商品标题', trigger: 'blur' }]
};

watch(
  () => props.visible,
  (open) => {
    if (!open) {
      return;
    }
    const source = props.initialData;
    Object.assign(form, createDefaultForm());
    Object.assign(dealInfo, { storeName: '', storeAddress: '', packageItems: '', validPeriod: '' });
    scrapeUrlInput.value = source?.sourceUrl ?? '';
    priceYuan.value = source?.price !== undefined ? Number((source.price / 100).toFixed(2)) : undefined;
    if (source) {
      Object.assign(form, {
        productType: source.productType,
        category: source.category,
        title: source.title,
        sellingPoints: source.sellingPoints,
        price: source.price,
        coverUrl: source.coverUrl,
        images: [...source.images],
        description: source.description,
        status: source.status,
        visibility: source.visibility,
        sourceUrl: source.sourceUrl,
        links: source.links.map((item) => ({ ...item, extra: { ...item.extra } }))
      });
      if (source.dealInfo) {
        Object.assign(dealInfo, source.dealInfo);
      }
    }
  }
);

const addPlatformLink = () => {
  const firstKey = props.enabledPlatforms[0]?.platformKey ?? '';
  form.links.push({
    platform: firstKey,
    url: '',
    shopId: '',
    itemId: '',
    titleOnPlatform: '',
    extra: {}
  });
};

const onPlatformChange = (link: ProductLinkItem) => {
  link.extra = {};
};

const handleScrape = async () => {
  if (!scrapeUrlInput.value.trim()) {
    message.warning('请先粘贴商品链接');
    return;
  }
  scraping.value = true;
  try {
    const res = await scrapeProductUrl(scrapeUrlInput.value.trim());
    const data = res.data;
    form.sourceUrl = scrapeUrlInput.value.trim();
    if (data?.success) {
      if (data.title) form.title = data.title;
      if (data.coverUrl) form.coverUrl = data.coverUrl;
      if (data.description && !form.sellingPoints) form.sellingPoints = data.description;
      if (data.price !== undefined) priceYuan.value = Number((data.price / 100).toFixed(2));
      message.success(data.message || '抓取成功');
    } else {
      message.warning(data?.message || '未能提取商品信息，请手动填写');
    }
  } finally {
    scraping.value = false;
  }
};

const handleSubmit = async () => {
  if (!formRef.value) {
    return;
  }
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }
  submitting.value = true;
  try {
    const payload: ProductBO = {
      ...form,
      price: priceYuan.value !== undefined ? Math.round(priceYuan.value * 100) : undefined,
      images: form.coverUrl ? [form.coverUrl] : form.images,
      dealInfo: form.productType === 'group_deal' ? { ...dealInfo } : undefined
    };
    if (props.initialData) {
      await updateProduct(props.initialData.id, payload);
      message.success('商品已更新');
    } else {
      await createProduct(payload);
      message.success('商品已创建');
    }
    emit('update:visible', false);
    emit('saved');
  } finally {
    submitting.value = false;
  }
};
</script>
