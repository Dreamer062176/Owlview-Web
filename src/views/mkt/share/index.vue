<template>
  <div class="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
    <div class="mx-auto max-w-4xl space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
        <div>
          <span class="rounded bg-blue-500/20 px-2 py-0.5 text-xs text-blue-300">只读审稿预览</span>
          <h1 class="mt-2 text-xl font-semibold">{{ data?.title || '营销成片审稿' }}</h1>
        </div>
        <div v-if="data" class="text-xs text-slate-400">
          链接有效期至：{{ data.expireAt?.slice(0, 16) }}
        </div>
      </div>

      <div v-if="loading" class="py-20 text-center text-slate-400">正在加载审稿内容...</div>

      <div v-else-if="errorMsg" class="rounded-xl border border-red-500/30 bg-red-500/10 p-8 text-center">
        <div class="text-base font-medium text-red-300">{{ errorMsg }}</div>
        <div class="mt-2 text-xs text-slate-400">请联系发稿方重新生成有效的只读审稿链接</div>
      </div>

      <template v-else-if="data">
        <!-- 媒体预览区（带只读防扩散水印层） -->
        <div v-if="data.mediaUrl" class="relative overflow-hidden rounded-xl border border-slate-800 bg-black">
          <video
            v-if="data.kind === 'video'"
            :src="data.mediaUrl"
            controls
            controlslist="nodownload"
            class="max-h-[540px] w-full"
          />
          <img v-else :src="data.mediaUrl" class="mx-auto max-h-[540px] object-contain" />
          <div
            v-if="data.watermark"
            class="pointer-events-none absolute right-4 top-4 select-none rounded bg-black/50 px-3 py-1 text-xs tracking-wider text-white/75"
          >
            {{ data.watermark }}
          </div>
        </div>

        <!-- 口播脚本 / 文案区 -->
        <div v-if="data.scriptText" class="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div class="mb-2 text-xs font-medium text-slate-400">口播脚本 / 配套文案</div>
          <div class="whitespace-pre-wrap text-sm leading-7 text-slate-200">{{ data.scriptText }}</div>
        </div>

        <div class="text-center text-xs text-slate-500">
          本页面为免登录只读审稿链接，不支持编辑与转发；如需修改请联系团队制作人员。
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { getPublicShareReview, type PublicShareReviewVO } from '@/api/mkt/m2';

const route = useRoute();
const loading = ref(true);
const errorMsg = ref('');
const data = ref<PublicShareReviewVO | null>(null);

onMounted(async () => {
  const token = String(route.params.token ?? '').trim();
  if (!token) {
    errorMsg.value = '无效的分享链接';
    loading.value = false;
    return;
  }
  try {
    const res = await getPublicShareReview(token);
    data.value = res.data ?? null;
    if (!data.value) {
      errorMsg.value = '该审稿链接不存在或已过期';
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '该审稿链接不存在或已过期';
  } finally {
    loading.value = false;
  }
});
</script>
