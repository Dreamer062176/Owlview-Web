<template>
  <div class="p-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">预置音色管理（平台级）</span>
          <el-button type="primary" size="small" @click="dialogVisible = true">新增音色</el-button>
        </div>
      </template>
      <el-table :data="rows" border>
        <el-table-column prop="voiceId" label="Voice ID" width="200" />
        <el-table-column prop="name" label="展示名称" />
        <el-table-column prop="modelKey" label="音频模型" width="140" />
        <el-table-column prop="tags" label="风格标签" />
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="新增预置音色" width="440px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="Voice ID"><el-input v-model="form.voiceId" /></el-form-item>
        <el-form-item label="展示名"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="音频模型"><el-input v-model="form.modelKey" /></el-form-item>
        <el-form-item label="标签"><el-input v-model="form.tags" placeholder="热情,带货" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import { listAdminVoices, saveAdminVoice, type VoiceVO } from '@/api/mkt/m3';

const rows = ref<VoiceVO[]>([]);
const dialogVisible = ref(false);
const submitting = ref(false);
const form = reactive({ voiceId: '', name: '', modelKey: 'doubao-audio', tags: '', sampleUrl: '', enabled: true, sort: 50 });

const loadList = async () => {
  const res = await listAdminVoices();
  rows.value = res.data ?? [];
};

const handleSave = async () => {
  submitting.value = true;
  try {
    await saveAdminVoice({ ...form });
    ElMessage.success('音色已保存');
    dialogVisible.value = false;
    await loadList();
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  void loadList();
});
</script>
