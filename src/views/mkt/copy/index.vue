<template>
  <div class="p-4">
    <el-row :gutter="16">
      <el-col :xs="24" :lg="10">
        <el-card shadow="never">
          <template #header><span class="font-medium">平台四段文案与广告法合规扫描</span></template>
          <el-form :model="form" label-width="85px">
            <el-form-item label="投放平台">
              <el-select v-model="form.platform" class="w-full">
                <el-option v-for="p in platforms" :key="p.platformKey" :label="p.name" :value="p.platformKey" />
              </el-select>
            </el-form-item>
            <el-form-item label="标题"><el-input v-model="form.title" placeholder="前3秒抓眼标题" /></el-form-item>
            <el-form-item label="正文"><el-input v-model="form.body" type="textarea" :rows="4" /></el-form-item>
            <el-form-item label="话题标签"><el-input v-model="form.hashtags" placeholder="#好物推荐 #夏季防晒" /></el-form-item>
            <el-form-item label="口播稿"><el-input v-model="form.voiceover" type="textarea" :rows="3" /></el-form-item>
            <el-form-item>
              <el-button :loading="scanning" @click="handleScan">合规扫描</el-button>
              <el-button type="primary" :loading="saving" @click="handleSave">保存到作品库</el-button>
            </el-form-item>
          </el-form>

          <el-alert v-if="hits.length > 0" type="error" show-icon :closable="false" title="命中合规风险词">
            <template #default>
              <div class="mt-1 flex flex-wrap gap-1">
                <el-tag v-for="(h, i) in hits" :key="i" type="danger" size="small">
                  {{ h.word }}（{{ h.reason }}）
                </el-tag>
              </div>
            </template>
          </el-alert>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="14">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">已保存文案</span>
              <el-button size="small" @click="loadCopies">刷新</el-button>
            </div>
          </template>
          <el-table :data="rows" border>
            <el-table-column prop="platform" label="平台" width="100" />
            <el-table-column prop="title" label="标题" min-width="180" />
            <el-table-column prop="hashtags" label="标签" width="150" show-overflow-tooltip />
            <el-table-column prop="createTime" label="创建时间" width="165" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import {
  pageCopies,
  saveCopyRecord,
  scanCopyText,
  type ComplianceHit,
  type CopyVO
} from '@/api/mkt/m2';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import type { PlatformTypeVO } from '@/api/mkt/types';

const platforms = ref<PlatformTypeVO[]>([]);
const rows = ref<CopyVO[]>([]);
const hits = ref<ComplianceHit[]>([]);
const scanning = ref(false);
const saving = ref(false);

const form = reactive({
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

const handleScan = async () => {
  scanning.value = true;
  try {
    const content = `${form.title}\n${form.body}\n${form.voiceover}`;
    const res = await scanCopyText(form.platform, content);
    hits.value = res.data ?? [];
    if (hits.value.length === 0) {
      ElMessage.success('未命中广告法极限词与功效禁词');
    }
  } finally {
    scanning.value = false;
  }
};

const handleSave = async () => {
  saving.value = true;
  try {
    await saveCopyRecord({ ...form });
    ElMessage.success('文案已保存至作品库');
    await loadCopies();
  } finally {
    saving.value = false;
  }
};

onMounted(async () => {
  const [pltRes] = await Promise.all([listEnabledPlatformTypes(), loadCopies()]);
  platforms.value = pltRes.data ?? [];
  if (platforms.value.length > 0) {
    form.platform = platforms.value[0].platformKey;
  }
});
</script>
