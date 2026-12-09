<template>
  <div class="p-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-base">{{ title }}</span>
          <el-tag type="info" size="small">{{ milestone }}</el-tag>
        </div>
      </template>
      <el-empty :description="description" />
    </el-card>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  milestone: string;
  description: string;
}>();
</script>
