<template>
  <el-drawer
    :model-value="visible"
    :title="isEdit ? `设计平台类型：${form.name}` : '新增平台类型'"
    size="640px"
    destroy-on-close
    @update:model-value="emit('update:visible', $event)"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="115px">
      <el-divider content-position="left">1. 基本信息</el-divider>
      <el-form-item label="平台 Key" prop="platformKey">
        <el-input v-model="form.platformKey" :disabled="isEdit" placeholder="如 douyin、kuaishou" />
      </el-form-item>
      <el-form-item label="平台名称" prop="name">
        <el-input v-model="form.name" placeholder="如 抖音、小红书" />
      </el-form-item>
      <el-form-item label="分类" prop="kind">
        <el-select v-model="form.kind" class="w-full">
          <el-option label="短视频带货" value="short_video" />
          <el-option label="图文内容" value="content" />
          <el-option label="本地团购" value="group_deal" />
          <el-option label="跨境出海" value="overseas" />
        </el-select>
      </el-form-item>
      <el-form-item label="适用商品" prop="productTypes">
        <el-radio-group v-model="form.productTypes">
          <el-radio value="both">全部</el-radio>
          <el-radio value="goods">仅实物</el-radio>
          <el-radio value="group_deal">仅团购</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-divider content-position="left">2. 成片与文案</el-divider>
      <el-form-item label="默认画幅" prop="aspectRatio">
        <el-select v-model="form.aspectRatio" class="w-full">
          <el-option label="9:16 竖屏" value="9:16" />
          <el-option label="3:4 种草" value="3:4" />
          <el-option label="16:9 横屏" value="16:9" />
          <el-option label="1:1 方形" value="1:1" />
        </el-select>
      </el-form-item>
      <el-form-item label="默认语言" prop="language">
        <el-radio-group v-model="form.language">
          <el-radio value="zh">中文 (zh)</el-radio>
          <el-radio value="en">英文 (en)</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="口吻与写法">
        <el-input v-model="form.style" type="textarea" :rows="2" placeholder="一句话说明成片节奏与文案风格" />
      </el-form-item>
      <el-form-item label="国内极限词扫描">
        <el-switch v-model="form.domestic" />
      </el-form-item>

      <el-divider content-position="left">3. 发布能力（申请中先关闭直发）</el-divider>
      <el-form-item label="适配器 Key" prop="adapterKey">
        <el-input v-model="form.adapterKey" placeholder="如 douyin_official / export" />
      </el-form-item>
      <el-form-item label="能力开关">
        <div class="flex flex-wrap gap-4">
          <el-checkbox v-model="form.officialPublish">官方直发</el-checkbox>
          <el-checkbox v-model="form.shareSdk">APP 分享 SDK</el-checkbox>
          <el-checkbox v-model="form.exportOnly">导出降级</el-checkbox>
          <el-checkbox v-model="form.insights">效果回流</el-checkbox>
        </div>
      </el-form-item>

      <el-divider content-position="left">4. 挂车与附加字段</el-divider>
      <el-form-item label="支持挂车">
        <el-switch v-model="form.attachCart" />
      </el-form-item>
      <el-form-item v-if="form.attachCart" label="挂车展示名">
        <el-input v-model="form.cartLabel" placeholder="如 小黄车 / 商品卡" />
      </el-form-item>
      <el-form-item label="附加表单字段">
        <div class="w-full space-y-2">
          <div v-for="(field, idx) in form.extraFields" :key="idx" class="flex items-center gap-2">
            <el-input v-model="field.key" placeholder="字段 key" class="w-36" />
            <el-input v-model="field.label" placeholder="显示名称" class="flex-1" />
            <el-checkbox v-model="field.required">必填</el-checkbox>
            <el-button link type="danger" @click="form.extraFields.splice(idx, 1)">删</el-button>
          </div>
          <el-button size="small" @click="addExtraField">+ 添加字段</el-button>
        </div>
      </el-form-item>

      <el-divider content-position="left">5. 合规与排序</el-divider>
      <el-form-item label="片尾二维码风险">
        <el-switch v-model="form.qrRisk" />
      </el-form-item>
      <el-form-item label="平台禁令短句">
        <el-input
          v-model="bansText"
          type="textarea"
          :rows="3"
          placeholder="每行一条禁令，将注入提示词与合规校验"
        />
      </el-form-item>
      <el-form-item label="排序值">
        <el-input-number v-model="form.sort" :min="0" :max="9999" />
      </el-form-item>
      <el-form-item label="启用状态">
        <el-switch v-model="form.enabled" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { computed, reactive, ref, watch } from 'vue';
import { createAdminPlatformType, updateAdminPlatformType } from '@/api/mkt/platformType';
import type { PlatformTypeVO } from '@/api/mkt/types';

const props = defineProps<{
  visible: boolean;
  initialData: PlatformTypeVO | null;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  saved: [];
}>();

const formRef = ref<FormInstance>();
const submitting = ref(false);
const bansText = ref('');

const createDefaultForm = (): PlatformTypeVO => ({
  platformKey: '',
  name: '',
  kind: 'short_video',
  aspectRatio: '9:16',
  language: 'zh',
  style: '',
  domestic: true,
  attachCart: false,
  cartLabel: '',
  officialPublish: false,
  shareSdk: false,
  exportOnly: true,
  adapterKey: 'export',
  insights: false,
  qrRisk: false,
  productTypes: 'both',
  extraFields: [],
  bans: [],
  enabled: true,
  sort: 100
});

const form = reactive<PlatformTypeVO>(createDefaultForm());
const isEdit = computed(() => props.initialData !== null);

const rules: FormRules<PlatformTypeVO> = {
  platformKey: [
    { required: true, message: '请输入平台 key', trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_]{1,63}$/, message: '仅支持小写字母/数字/下划线', trigger: 'blur' }
  ],
  name: [{ required: true, message: '请输入平台名称', trigger: 'blur' }],
  kind: [{ required: true, message: '请选择分类', trigger: 'change' }],
  aspectRatio: [{ required: true, message: '请选择默认画幅', trigger: 'change' }],
  adapterKey: [{ required: true, message: '请输入适配器 key', trigger: 'blur' }]
};

watch(
  () => props.visible,
  (open) => {
    if (!open) {
      return;
    }
    const source = props.initialData ?? createDefaultForm();
    Object.assign(form, {
      ...source,
      extraFields: source.extraFields.map((item) => ({ ...item })),
      bans: [...source.bans]
    });
    bansText.value = source.bans.join('\n');
  }
);

const addExtraField = () => {
  form.extraFields.push({ key: '', label: '', required: false });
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
    const payload: PlatformTypeVO = {
      ...form,
      bans: bansText.value
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
    };
    if (isEdit.value) {
      await updateAdminPlatformType(payload.platformKey, payload);
      ElMessage.success('平台类型已更新');
    } else {
      await createAdminPlatformType(payload);
      ElMessage.success('平台类型已新增');
    }
    emit('update:visible', false);
    emit('saved');
  } finally {
    submitting.value = false;
  }
};
</script>
