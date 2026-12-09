<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="font-medium text-base">全站通用广告法极限词 / 功效词库</span>
            <div class="mt-1 text-xs text-gray-500">
              保存后将一键同步覆盖至所有国内平台（domestic = true）的禁词表，无需逐平台重复维护
            </div>
          </div>
          <div class="flex gap-2">
            <el-button :loading="loading" @click="loadWords">重新加载</el-button>
            <el-button type="primary" :loading="saving" @click="handleSync">保存并一键同步至国内平台</el-button>
          </div>
        </div>
      </template>

      <div class="mb-4 flex flex-wrap items-center gap-2">
        <span class="text-xs text-gray-500">受影响的国内平台：</span>
        <el-tag v-for="plt in domesticPlatforms" :key="plt.platformKey" size="small" type="info">
          {{ plt.name }}（当前 {{ plt.wordCount }} 词）
        </el-tag>
      </div>

      <div class="mb-3 flex gap-2">
        <el-input
          v-model="newWordInput"
          placeholder="输入新增禁词（支持逗号、空格或换行批量添加），如：第一,最强,根治,零风险"
          @keyup.enter="handleAddWords"
        />
        <el-button type="primary" plain @click="handleAddWords">添加词条</el-button>
      </div>

      <div class="rounded border p-3 min-h-[160px] flex flex-wrap gap-2 content-start">
        <el-tag
          v-for="word in words"
          :key="word"
          closable
          type="danger"
          effect="plain"
          @close="removeWord(word)"
        >
          {{ word }}
        </el-tag>
        <span v-if="words.length === 0" class="text-xs text-gray-400">暂无通用禁词，请在上方输入框添加</span>
      </div>
      <div class="mt-2 text-xs text-gray-500">共 {{ words.length }} 个通用禁词</div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import { getAdminGlobalBans, syncAdminGlobalBans } from '@/api/mkt/m2';

const loading = ref(false);
const saving = ref(false);
const newWordInput = ref('');
const words = ref<string[]>([]);
const domesticPlatforms = ref<Array<{ platformKey: string; name: string; wordCount: number }>>([]);

const loadWords = async () => {
  loading.value = true;
  try {
    const res = await getAdminGlobalBans();
    words.value = res.data?.words ?? [];
    domesticPlatforms.value = res.data?.domesticPlatforms ?? [];
  } finally {
    loading.value = false;
  }
};

const handleAddWords = () => {
  const incoming = newWordInput.value
    .split(/[,，\s\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (incoming.length === 0) return;
  const set = new Set(words.value);
  for (const w of incoming) set.add(w);
  words.value = Array.from(set);
  newWordInput.value = '';
};

const removeWord = (word: string) => {
  words.value = words.value.filter((w) => w !== word);
};

const handleSync = async () => {
  saving.value = true;
  try {
    const res = await syncAdminGlobalBans(words.value);
    ElMessage.success(`已同步 ${res.data?.wordCount ?? words.value.length} 个词条至 ${res.data?.syncedPlatformCount ?? 0} 个国内平台`);
    await loadWords();
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  void loadWords();
});
</script>
