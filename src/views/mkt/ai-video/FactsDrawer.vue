<template>
  <a-drawer :open="open" title="商品信息" width="480" :body-style="{ paddingBottom: '72px' }" @close="emit('update:open', false)">
    <div class="space-y-4">
      <div>
        <div class="mb-1.5 text-xs text-[var(--app-text-muted)]">商品图（项目级，只读）</div>
        <div class="flex flex-wrap gap-1.5">
          <span v-for="(url, index) in productImages" :key="`${url}-${index}`" class="relative block h-[64px] w-[52px] overflow-hidden rounded-xl">
            <img :src="url" alt="" class="size-full object-cover" />
            <span v-if="index === 0" class="absolute bottom-0.5 left-0.5 rounded-full bg-black/55 px-1 text-[9px] leading-3.5 text-white">商品</span>
          </span>
        </div>
      </div>

      <a-form layout="vertical" class="!mb-0">
        <a-form-item label="商品名">
          <a-input v-model:value="edit.name" />
        </a-form-item>
        <a-row :gutter="12">
          <a-col :span="12">
            <a-form-item label="类目">
              <a-input v-model:value="edit.category" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="适用人群 / 场景">
              <a-input v-model:value="edit.audience" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="外观锚点（每行一条）">
          <a-textarea v-model:value="edit.anchors" :auto-size="{ minRows: 3, maxRows: 6 }" />
        </a-form-item>
        <a-form-item label="卖点（每行一条）">
          <a-textarea v-model:value="edit.selling" :auto-size="{ minRows: 3, maxRows: 6 }" />
        </a-form-item>
        <a-form-item label="禁用说法（每行一条）">
          <a-textarea v-model:value="edit.prohibited" :auto-size="{ minRows: 2, maxRows: 5 }" />
        </a-form-item>
        <a-form-item label="引导下单（CTA）" class="!mb-0">
          <a-input v-model:value="edit.cta" placeholder="如：点击左下角小黄车立享优惠" />
        </a-form-item>
      </a-form>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <a-button :disabled="saving" @click="emit('update:open', false)">取消</a-button>
        <a-button type="primary" :loading="saving" :disabled="!edit.name.trim()" @click="handleSave">保存</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import type { AiProjectVO } from '@/api/mkt/ai';
import { parseFacts, parseProductImages } from './workbench';

const props = defineProps<{
  open: boolean;
  project: AiProjectVO | null;
  saving: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void;
  (e: 'save', facts: Record<string, unknown>): void;
}>();

const productImages = computed(() => parseProductImages(props.project?.productAssetJson));

const edit = reactive({
  name: '',
  category: '',
  audience: '',
  anchors: '',
  selling: '',
  prohibited: '',
  cta: ''
});

const factsOf = () => parseFacts(props.project?.factsJson);

const reset = () => {
  const facts = factsOf();
  edit.name = facts.name || props.project?.title || '';
  edit.category = facts.category;
  edit.audience = facts.audience;
  edit.anchors = facts.anchors.join('\n');
  edit.selling = facts.sellingPoints.join('\n');
  edit.prohibited = facts.prohibited.join('\n');
  edit.cta = facts.cta;
};

watch(
  () => [props.open, props.project?.factsJson],
  ([open]) => {
    if (open) reset();
  },
  { immediate: true }
);

const splitLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

const handleSave = () => {
  const facts = factsOf();
  const originalSelling = Array.isArray(facts.extra.selling_points) ? facts.extra.selling_points : [];
  const sellingPoints = splitLines(edit.selling).map((text) => {
    const matched = originalSelling.find((item) => String((item as Record<string, unknown>)?.text ?? '') === text);
    return matched ?? { text };
  });
  emit('save', {
    ...facts.extra,
    name: edit.name.trim(),
    category: edit.category.trim(),
    audience: edit.audience.trim(),
    cta: edit.cta.trim(),
    anchors: splitLines(edit.anchors),
    selling_points: sellingPoints,
    prohibited: splitLines(edit.prohibited)
  });
};
</script>
