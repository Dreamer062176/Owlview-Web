<template>
  <div class="p-4">
    <a-card :bordered="false">
      <template #title>
        <a-space>
          <span>作品库</span>
          <a-tag>共 {{ total }} 项</a-tag>
        </a-space>
      </template>
      <template #extra>
        <a-space>
          <a-segmented v-model:value="viewMode" :options="viewOptions" />
          <a-select
            v-model:value="kindFilter"
            placeholder="全部类型"
            allow-clear
            class="w-28"
            @change="loadList"
          >
            <a-select-option value="video">视频</a-select-option>
            <a-select-option value="image">图片</a-select-option>
            <a-select-option value="copy">文案</a-select-option>
          </a-select>
          <a-button :loading="loading" @click="loadList">刷新</a-button>
        </a-space>
      </template>

      <a-spin :spinning="loading">
        <div v-if="viewMode === 'gallery'">
          <a-row v-if="rows.length > 0" :gutter="[16, 16]">
            <a-col v-for="row in rows" :key="row.id" :xs="24" :sm="12" :lg="8" :xl="6">
              <a-card hoverable :body-style="{ padding: '12px' }">
                <template #cover>
                  <div class="relative flex h-44 items-center justify-center overflow-hidden bg-slate-900">
                    <template v-if="row.kind === 'video' && row.url">
                      <video :src="resolveUrl(row.url)" class="h-full w-full object-cover" muted preload="metadata" />
                      <div
                        class="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/30"
                        @click="previewVideo(row)"
                      >
                        <div class="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow">
                          ▶
                        </div>
                      </div>
                    </template>
                    <template v-else-if="row.kind === 'image' && row.url">
                      <a-image :src="resolveUrl(row.url)" class="h-44 w-full object-cover" />
                    </template>
                    <template v-else>
                      <div class="flex h-full w-full flex-col justify-between bg-blue-50/70 p-4 text-slate-700">
                        <a-tag color="green" class="w-fit">平台文案</a-tag>
                        <div class="line-clamp-3 text-sm font-medium">{{ parseExtraTitle(row) }}</div>
                        <div class="text-xs opacity-60">来源：{{ row.source }}</div>
                      </div>
                    </template>
                    <a-tag :color="kindColor[row.kind] ?? 'default'" class="!absolute left-2 top-2">
                      {{ kindLabel[row.kind] ?? row.kind }}
                    </a-tag>
                  </div>
                </template>

                <a-card-meta :title="parseExtraTitle(row)">
                  <template #description>
                    <div class="flex items-center justify-between text-xs">
                      <span>{{ row.source }}</span>
                      <span>{{ row.createTime?.slice(0, 16) }}</span>
                    </div>
                  </template>
                </a-card-meta>

                <template #actions>
                  <a-button v-if="publishEnabled && row.kind !== 'copy'" type="link" size="small" @click="openPublish(row)">直发</a-button>
                  <a-button v-if="row.kind === 'copy'" type="link" size="small" @click="handleCopyTextAsset(row)">复制文案</a-button>
                  <a-button type="link" size="small" @click="handleShareAsset(row)">分享看稿</a-button>
                  <a-button v-if="row.url" type="link" size="small" @click="openUrl(resolveUrl(row.url))">下载</a-button>
                  <a-popconfirm title="确认删除该作品吗？" @confirm="handleDelete(row.id)">
                    <a-button type="link" size="small" danger>删除</a-button>
                  </a-popconfirm>
                </template>
              </a-card>
            </a-col>
          </a-row>
          <a-empty v-else description="暂无作品，AI 成片 / 模板成片 / 文案 / 工具箱产出将自动沉淀在此" />
        </div>

        <a-table v-else :columns="tableColumns" :data-source="rows" row-key="id" :pagination="false">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'kind'">
              <a-tag :color="kindColor[record.kind] ?? 'default'">{{ kindLabel[record.kind] ?? record.kind }}</a-tag>
            </template>
            <template v-else-if="column.key === 'title'">
              {{ record.url || parseExtraTitle(record) }}
            </template>
            <template v-else-if="column.key === 'actions'">
              <a-space>
                <a-button v-if="record.kind === 'video' && record.url" type="link" size="small" @click="previewVideo(record)">
                  播放
                </a-button>
                <a-button v-if="publishEnabled" type="link" size="small" @click="openPublish(record)">直发挂车</a-button>
                <a-popconfirm title="确认删除该作品吗？" @confirm="handleDelete(record.id)">
                  <a-button type="link" size="small" danger>删除</a-button>
                </a-popconfirm>
              </a-space>
            </template>
          </template>
        </a-table>
      </a-spin>
      <div v-if="total > pageSize" class="mt-4 flex justify-end">
        <a-pagination
          v-model:current="pageNum"
          :page-size="pageSize"
          :total="total"
          show-less-items
          @change="loadList"
        />
      </div>
    </a-card>

    <a-modal
      v-model:open="videoDialogVisible"
      :title="previewAsset ? parseExtraTitle(previewAsset) : '视频预览'"
      :width="680"
      destroy-on-close
    >
      <video
        v-if="previewAsset?.url"
        :src="resolveUrl(previewAsset.url)"
        controls
        autoplay
        class="max-h-[460px] w-full rounded bg-black"
      />
      <template #footer>
        <a-button @click="videoDialogVisible = false">关闭</a-button>
        <a-button v-if="previewAsset && publishEnabled" type="primary" @click="openPublish(previewAsset)">直发并挂小黄车</a-button>
      </template>
    </a-modal>

    <QuickPublishDrawer
      v-model:visible="publishVisible"
      :default-asset-id="selectedAsset?.id"
      :default-title="selectedAsset ? parseExtraTitle(selectedAsset) : ''"
      :default-video-url="selectedAsset?.url"
    />
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { onMounted, ref } from 'vue';
import { createShareReviewLink, deleteAssetItem, pageAssets, type AssetVO } from '@/api/mkt/m2';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const viewOptions = [
  { label: '画廊视图', value: 'gallery' },
  { label: '列表视图', value: 'table' }
];

const tableColumns = [
  { title: 'ID', dataIndex: 'id', width: 110 },
  { title: '类型', key: 'kind', width: 90 },
  { title: '来源', dataIndex: 'source', width: 100 },
  { title: '标题 / 资源', key: 'title', ellipsis: true },
  { title: '创建时间', dataIndex: 'createTime', width: 170 },
  { title: '操作', key: 'actions', width: 210, fixed: 'right' as const }
];

const kindLabel: Record<string, string> = { video: '视频', image: '图片', copy: '文案' };
const kindColor: Record<string, string> = { video: 'blue', image: 'green', copy: 'orange' };

const loading = ref(false);
const viewMode = ref<'gallery' | 'table'>('gallery');
const kindFilter = ref<string | undefined>(undefined);
const rows = ref<AssetVO[]>([]);
const total = ref(0);
const pageNum = ref(1);
const pageSize = 24;
const publishVisible = ref(false);
// P0 只做 AI 生成与下载，发布入口统一隐藏（接口与组件保留）
const publishEnabled = false;
const selectedAsset = ref<AssetVO | null>(null);
const videoDialogVisible = ref(false);
const previewAsset = ref<AssetVO | null>(null);

const resolveUrl = (url: string) => {
  if (url.startsWith('/mkt/')) {
    return `${import.meta.env.VITE_APP_BASE_API || ''}${url}`;
  }
  return url;
};

const parseExtraTitle = (row: AssetVO): string => {
  try {
    const extra = JSON.parse(row.extraJson || '{}') as { title?: string };
    if (extra.title) return extra.title;
  } catch {
    // ignore
  }
  return `${kindLabel[row.kind] ?? row.kind}作品 #${row.id}`;
};

const loadList = async () => {
  loading.value = true;
  try {
    const res = await pageAssets({ pageNum: pageNum.value, pageSize, kind: kindFilter.value || undefined });
    rows.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? rows.value.length;
  } finally {
    loading.value = false;
  }
};

const previewVideo = (row: AssetVO) => {
  previewAsset.value = row;
  videoDialogVisible.value = true;
};

const openPublish = (row: AssetVO) => {
  videoDialogVisible.value = false;
  selectedAsset.value = row;
  publishVisible.value = true;
};

const openUrl = (url: string) => {
  window.open(url, '_blank');
};

const handleDelete = async (id: number) => {
  await deleteAssetItem(id);
  message.success('已删除');
  await loadList();
};

const handleShareAsset = async (row: AssetVO) => {
  const res = await createShareReviewLink({
    title: parseExtraTitle(row),
    kind: row.kind || 'video',
    mediaUrl: row.url ? resolveUrl(row.url) : '',
    expireDays: 7
  });
  const fullUrl = `${window.location.origin}${res.data?.sharePath ?? ''}`;
  try {
    await navigator.clipboard.writeText(fullUrl);
    message.success('已生成 7 天有效免登录看稿链接并复制到剪贴板');
  } catch {
    message.success(`看稿链接：${fullUrl}`);
  }
};

const handleCopyTextAsset = async (row: AssetVO) => {
  const title = parseExtraTitle(row);
  try {
    await navigator.clipboard.writeText(title);
    message.success('已复制文案内容');
  } catch {
    message.info(title);
  }
};

onMounted(() => {
  void loadList();
});
</script>
