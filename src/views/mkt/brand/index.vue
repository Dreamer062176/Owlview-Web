<template>
  <div class="p-4">
    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :lg="14">
        <a-card :bordered="false" title="品牌套装配置">
          <a-spin :spinning="loading">
            <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
              <a-form-item label="品牌 Logo">
                <div class="space-y-2">
                  <a-space class="w-full">
                    <a-input v-model:value="form.logoUrl" placeholder="Logo URL 或右侧上传" />
                    <a-upload :show-upload-list="false" :custom-request="handleUploadLogo" accept="image/*">
                      <a-button :loading="uploading">上传 Logo</a-button>
                    </a-upload>
                  </a-space>
                  <a-image v-if="form.logoUrl" :src="form.logoUrl" :height="64" class="rounded border p-1" />
                </div>
              </a-form-item>

              <a-form-item label="品牌主色板">
                <div class="flex flex-wrap items-center gap-2.5">
                  <div
                    v-for="(_, idx) in colorList"
                    :key="idx"
                    class="flex items-center gap-1.5 rounded-lg border px-2 py-1"
                  >
                    <input v-model="colorList[idx]" type="color" class="h-6 w-6 cursor-pointer border-0 bg-transparent p-0" />
                    <span class="font-mono text-xs">{{ colorList[idx] }}</span>
                    <a-button v-if="colorList.length > 1" type="link" size="small" danger @click="colorList.splice(idx, 1)">
                      ✕
                    </a-button>
                  </div>
                  <a-button v-if="colorList.length < 6" size="small" @click="colorList.push('#1677ff')">
                    + 添加颜色
                  </a-button>
                </div>
              </a-form-item>

              <a-form-item label="默认片尾引导">
                <a-input v-model:value="form.defaultEndText" placeholder="点击左下角小黄车立即抢购" />
              </a-form-item>

              <a-form-item label="合规免责声明">
                <a-textarea v-model:value="form.disclaimer" :rows="3" placeholder="例如：画面仅供参考，请以实物为准" />
              </a-form-item>

              <a-form-item :wrapper-col="{ offset: 5 }">
                <a-button type="primary" :loading="saving" @click="handleSave">保存品牌套装</a-button>
              </a-form-item>
            </a-form>
          </a-spin>
        </a-card>
      </a-col>

      <a-col :xs="24" :lg="10">
        <a-card :bordered="false" title="片尾视觉实时预览">
          <div
            class="flex h-72 flex-col items-center justify-center rounded-xl p-6 text-center text-white shadow-inner"
            :style="{
              background: `linear-gradient(135deg, ${colorList[0] || '#1677ff'}, ${colorList[1] || '#001529'})`
            }"
          >
            <img v-if="form.logoUrl" :src="form.logoUrl" alt="Logo" class="mb-4 max-h-14 rounded bg-white/90 p-1.5" />
            <div v-else class="mb-4 rounded-lg border border-white/30 px-4 py-2 text-xs text-white/80">品牌 Logo 预览区</div>
            <div class="text-lg font-bold">{{ form.defaultEndText || '点击左下角小黄车立即抢购' }}</div>
            <div class="mt-3 max-w-xs text-xs text-white/75">{{ form.disclaimer || '免责声明将展示在片尾底部' }}</div>
          </div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, reactive, ref } from 'vue';
import { getBrandKit, saveBrandKit, type BrandKitVO } from '@/api/mkt/m2';
import { uploadOss } from '@/api/system/oss';

const loading = ref(false);
const saving = ref(false);
const uploading = ref(false);
const colorList = ref<string[]>(['#1677ff', '#001529']);

const form = reactive<BrandKitVO>({
  logoUrl: '',
  colorsJson: '["#1677ff","#001529"]',
  defaultEndText: '',
  disclaimer: ''
});

const handleUploadLogo = async (opt: { file: Blob | string }) => {
  if (!(opt.file instanceof Blob)) return;
  uploading.value = true;
  try {
    const fd = new FormData();
    fd.append('file', opt.file);
    const res = await uploadOss(fd);
    form.logoUrl = res.data?.url ?? '';
    message.success('Logo 上传成功');
  } finally {
    uploading.value = false;
  }
};

onMounted(async () => {
  loading.value = true;
  try {
    const res = await getBrandKit();
    if (res.data) {
      Object.assign(form, res.data);
      try {
        const parsed = JSON.parse(res.data.colorsJson || '[]') as string[];
        if (Array.isArray(parsed) && parsed.length > 0) colorList.value = parsed;
      } catch {
        // ignore
      }
    }
  } finally {
    loading.value = false;
  }
});

const handleSave = async () => {
  saving.value = true;
  try {
    form.colorsJson = JSON.stringify(colorList.value.filter(Boolean));
    await saveBrandKit({ ...form });
    message.success('品牌套装已保存');
  } finally {
    saving.value = false;
  }
};
</script>
