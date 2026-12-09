<template>
  <div class="p-4">
    <el-card shadow="never">
      <template #header><span class="font-medium">工具箱模型绑定（系统后台）</span></template>
      <el-table :data="tools" border>
        <el-table-column prop="toolKey" label="Tool Key" width="140" />
        <el-table-column prop="name" label="工具名称" width="150" />
        <el-table-column prop="capability" label="能力类型" width="120" />
        <el-table-column prop="description" label="说明" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { listTools, type ToolVO } from '@/api/mkt/m2';

const tools = ref<ToolVO[]>([]);

onMounted(async () => {
  const res = await listTools();
  tools.value = res.data ?? [];
});
</script>
