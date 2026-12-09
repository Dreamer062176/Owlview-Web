<template>
  <el-drawer
    :model-value="visible"
    :title="isEdit ? '编辑商品' : '新建商品'"
    size="680px"
    destroy-on-close
    @update:model-value="emit('update:visible', $event)"
  >
    <div class="mb-4 rounded bg-gray-50 p-3">
      <div class="mb-2 text-xs text-gray-600">粘贴商品链接快速抓取（抓取失败可直接手填）</div>
      <div class="flex gap-2">
        <el-input v-model="scrapeUrlInput" placeholder="https://..." clearable />
        <el-button type="primary" plain :loading="scraping" @click="handleScrape">抓取</el-button>
      </div>
    </div>

    <el-form ref="formRef" :model="form" :rules="rules" label-width="105px">
      <el-divider content-position="left">基本信息</el-divider>
      <el-form-item label="商品类型" prop="productType">
        <el-radio-group v-model="form.productType">
          <el-radio value="goods">实物商品</el-radio>
          <el-radio value="group_deal">团购套餐</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="类目" prop="category">
        <el-select v-model="form.category" class="w-full">
          <el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="商品标题" prop="title">
        <el-input v-model="form.title" maxlength="200" show-word-limit placeholder="请输入商品标题" />
      </el-form-item>
      <el-form-item label="价格（元）">
        <el-input-number v-model="priceYuan" :min="0" :precision="2" :step="1" class="w-48" />
      </el-form-item>
      <el-form-item label="商品主图">
        <div class="w-full space-y-2">
          <div class="flex gap-2">
            <el-input v-model="form.coverUrl" placeholder="输入主图链接、链接抓取回填或右侧直接上传" />
            <el-upload :show-file-list="false" :http-request="handleUploadCover" accept="image/*">
              <el-button :loading="uploadingCover">上传主图</el-button>
            </el-upload>
          </div>
          <el-image
            v-if="form.coverUrl"
            :src="form.coverUrl"
            :preview-src-list="[form.coverUrl]"
            fit="cover"
            class="h-28 w-28 rounded-lg border"
          />
        </div>
      </el-form-item>
      <el-form-item label="核心卖点">
        <el-input v-model="form.sellingPoints" type="textarea" :rows="3" placeholder="材质、功效、促销点等" />
      </el-form-item>
      <el-form-item label="可见性">
        <el-radio-group v-model="form.visibility">
          <el-radio value="team">团队可见</el-radio>
          <el-radio value="self">仅本人可见</el-radio>
        </el-radio-group>
      </el-form-item>

      <template v-if="form.productType === 'group_deal'">
        <el-divider content-position="left">团购套餐信息</el-divider>
        <el-form-item label="门店名称">
          <el-input v-model="dealInfo.storeName" placeholder="如：XX火锅（朝阳大悦城店）" />
        </el-form-item>
        <el-form-item label="门店地址">
          <el-input v-model="dealInfo.storeAddress" placeholder="省市区与详细地址" />
        </el-form-item>
        <el-form-item label="套餐内容">
          <el-input v-model="dealInfo.packageItems" type="textarea" :rows="2" placeholder="包含菜品/服务明细" />
        </el-form-item>
        <el-form-item label="核销有效期">
          <el-input v-model="dealInfo.validPeriod" placeholder="如：购买后 30 天内有效" />
        </el-form-item>
      </template>

      <el-divider content-position="left">平台挂车与货盘 ID</el-divider>
      <div class="space-y-3">
        <div
          v-for="(link, idx) in form.links"
          :key="idx"
          class="rounded border border-gray-200 p-3 space-y-2"
        >
          <div class="flex items-center justify-between gap-2">
            <el-select v-model="link.platform" placeholder="选择投放平台" class="w-48" @change="onPlatformChange(link)">
              <el-option
                v-for="plt in enabledPlatforms"
                :key="plt.platformKey"
                :label="plt.name"
                :value="plt.platformKey"
              />
            </el-select>
            <el-tag v-if="platformMap[link.platform]?.attachCart" type="success" size="small">
              支持{{ platformMap[link.platform]?.cartLabel || '挂车' }}
            </el-tag>
            <el-button link type="danger" @click="form.links.splice(idx, 1)">移除</el-button>
          </div>
          <el-input v-model="link.itemId" placeholder="平台商品 item_id（挂小黄车主键）" />
          <div class="grid grid-cols-2 gap-2">
            <el-input v-model="link.shopId" placeholder="店铺 / 橱窗 shop_id（选填）" />
            <el-input v-model="link.url" placeholder="平台商品链接 URL（选填）" />
          </div>
          <div
            v-for="field in platformMap[link.platform]?.extraFields ?? []"
            :key="field.key"
            class="flex items-center gap-2"
          >
            <span class="w-28 text-xs text-gray-600">
              {{ field.label }}<span v-if="field.required" class="text-red-500">*</span>
            </span>
            <el-input v-model="link.extra[field.key]" :placeholder="`请输入${field.label}`" />
          </div>
        </div>
        <el-button size="small" @click="addPlatformLink">+ 添加投放平台链接</el-button>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">保存商品</el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules, UploadRequestOptions } from 'element-plus';
import { ElMessage } from 'element-plus';
import { computed, reactive, ref, watch } from 'vue';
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

const handleUploadCover = async (opt: UploadRequestOptions) => {
  uploadingCover.value = true;
  try {
    const fd = new FormData();
    fd.append('file', opt.file);
    const res = await uploadOss(fd);
    form.coverUrl = res.data?.url ?? '';
    ElMessage.success('商品主图上传成功');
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

const rules: FormRules<ProductBO> = {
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
    ElMessage.warning('请先粘贴商品链接');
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
      ElMessage.success(data.message || '抓取成功');
    } else {
      ElMessage.warning(data?.message || '未能提取商品信息，请手动填写');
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
      ElMessage.success('商品已更新');
    } else {
      await createProduct(payload);
      ElMessage.success('商品已创建');
    }
    emit('update:visible', false);
    emit('saved');
  } finally {
    submitting.value = false;
  }
};
</script>
