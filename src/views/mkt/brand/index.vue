<template>
  <div class="p-4">
    <el-card shadow="never" class="max-w-2xl">
      <template #header><span class="font-medium text-base">品牌套装</span></template>
      <el-form v-loading="loading" :model="form" label-width="110px">
        <el-form-item label="品牌 Logo URL"><el-input v-model="form.logoUrl" /></el-form-item>
        <el-form-item label="品牌主色板 JSON"><el-input v-model="form.colorsJson" placeholder='["#FF4D4F","#1890FF"]' /></el-form-item>
        <el-form-item label="默认片尾引导"><el-input v-model="form.defaultEndText" placeholder="点击左下角小黄车立即抢购" /></el-form-item>
        <el-form-item label="免责声明"><el-input v-model="form.disclaimer" type="textarea" :rows="3" /></el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="handleSave">保存品牌套装</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import { getBrandKit, saveBrandKit, type BrandKitVO } from '@/api/mkt/m2';

const loading = ref(false);
const saving = ref(false);
const form = reactive<BrandKitVO>({
  logoUrl: '',
  colorsJson: '[]',
  defaultEndText: '',
  disclaimer: ''
});

onMounted(async () => {
  loading.value = true;
  try {
    const res = await getBrandKit();
    if (res.data) Object.assign(form, res.data);
  } finally {
    loading.value = false;
  }
});

const handleSave = async () => {
  saving.value = true;
  try {
    await saveBrandKit({ ...form });
    ElMessage.success('品牌套装已保存');
  } finally {
    saving.value = false;
  }
};
</script>
