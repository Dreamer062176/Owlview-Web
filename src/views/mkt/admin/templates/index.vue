<template>
  <div class="p-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">系统模板管理（平台级）</span>
          <el-button type="primary" size="small" @click="dialogVisible = true">新增模板</el-button>
        </div>
      </template>
      <el-table :data="rows" border>
        <el-table-column prop="name" label="模板名称" />
        <el-table-column prop="aspect" label="画幅" width="90" />
        <el-table-column prop="durationSec" label="时长(s)" width="90" />
        <el-table-column prop="categoryScope" label="类目范围" width="120" />
        <el-table-column prop="sort" label="排序" width="80" />
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="新增系统模板" width="440px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="画幅">
          <el-select v-model="form.aspect" class="w-full">
            <el-option label="9:16" value="9:16" />
            <el-option label="3:4" value="3:4" />
            <el-option label="16:9" value="16:9" />
          </el-select>
        </el-form-item>
        <el-form-item label="时长(s)"><el-input-number v-model="form.durationSec" :min="5" :max="120" /></el-form-item>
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
import { listAdminTemplates, saveAdminTemplate, type TemplateVO } from '@/api/mkt/m3';

const rows = ref<TemplateVO[]>([]);
const dialogVisible = ref(false);
const submitting = ref(false);
const form = reactive({ name: '', aspect: '9:16', durationSec: 15, categoryScope: 'all', enabled: true, sort: 50 });

const loadList = async () => {
  const res = await listAdminTemplates();
  rows.value = res.data ?? [];
};

const handleSave = async () => {
  submitting.value = true;
  try {
    await saveAdminTemplate({ ...form });
    ElMessage.success('模板已保存');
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
