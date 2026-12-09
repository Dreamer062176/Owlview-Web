<template>
  <div class="p-4">
    <a-card :bordered="false">
      <a-tabs v-model:active-key="activeTab">
        <a-tab-pane key="local" tab="本地商品">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <a-space wrap>
              <a-input-search
                v-model:value="query.keyword"
                placeholder="搜索商品标题"
                allow-clear
                class="w-60"
                @search="handleSearch"
              />
              <a-select
                v-model:value="query.productType"
                placeholder="全部类型"
                allow-clear
                class="w-36"
                @change="handleSearch"
              >
                <a-select-option value="goods">实物商品</a-select-option>
                <a-select-option value="group_deal">团购套餐</a-select-option>
              </a-select>
              <a-button :loading="loading" @click="handleSearch">查询</a-button>
            </a-space>
            <a-button type="primary" @click="openCreate">+ 新建商品</a-button>
          </div>

          <a-alert v-if="errorMessage" :message="errorMessage" type="error" show-icon class="mb-3">
            <template #action>
              <a-button size="small" type="link" @click="loadProducts">重试</a-button>
            </template>
          </a-alert>

          <a-table
            :columns="localColumns"
            :data-source="rows"
            :loading="loading"
            :pagination="paginationConfig"
            row-key="id"
            @change="handleTableChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'product'">
                <div class="flex items-center gap-3">
                  <a-image
                    v-if="record.coverUrl"
                    :src="record.coverUrl"
                    :width="46"
                    :height="46"
                    class="rounded object-cover"
                  />
                  <div class="min-w-0">
                    <div class="truncate font-medium">{{ record.title }}</div>
                    <div class="text-xs opacity-65">
                      {{ record.productType === 'group_deal' ? '团购套餐' : '实物商品' }}
                      <span v-if="record.price !== undefined" class="ml-2 font-medium text-orange-500">
                        ¥{{ (record.price / 100).toFixed(2) }}
                      </span>
                    </div>
                  </div>
                </div>
              </template>

              <template v-else-if="column.key === 'links'">
                <a-space v-if="record.links?.length > 0" wrap :size="4">
                  <a-tag
                    v-for="link in record.links"
                    :key="link.platform"
                    :color="link.itemId ? 'success' : 'warning'"
                  >
                    {{ platformNameMap[link.platform] ?? link.platform }}: {{ link.itemId || '未填 item_id' }}
                  </a-tag>
                </a-space>
                <span v-else class="text-xs opacity-45">未配置平台链接</span>
              </template>

              <template v-else-if="column.key === 'actions'">
                <a-space :size="4">
                  <a-button type="link" size="small" @click="goAiVideo(record)">去成片</a-button>
                  <a-button type="link" size="small" @click="openEffect(record)">看效果</a-button>
                  <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
                  <a-popconfirm :title="`将商品「${record.title}」移入回收站（可随时恢复）？`" @confirm="handleArchive(record)">
                    <a-button type="link" size="small" danger>归档</a-button>
                  </a-popconfirm>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="shop" tab="平台货盘">
          <div class="mb-3 flex items-center justify-between">
            <a-typography-text type="secondary" class="text-xs">
              官方账号同步后的小店/橱窗货盘，可一键配对到本地商品作为挂车主键
            </a-typography-text>
            <a-button size="small" @click="loadShopItems">刷新货盘</a-button>
          </div>
          <a-table :columns="shopColumns" :data-source="shopItems" row-key="id" size="small" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'pair'">
                <a-select
                  placeholder="选本地商品自动绑定"
                  size="small"
                  class="w-48"
                  @change="(val: unknown) => handlePairShopItem(record.id, Number(val))"
                >
                  <a-select-option v-for="p in rows" :key="p.id" :value="p.id">{{ p.title }}</a-select-option>
                </a-select>
              </template>
            </template>
          </a-table>
        </a-tab-pane>
        <a-tab-pane key="archived" :tab="`回收站 (${archivedRows.length})`">
          <div class="mb-3 flex items-center justify-between">
            <a-typography-text type="secondary" class="text-xs">
              已归档商品不会在新建成片与发布时出现，可随时一键恢复或彻底删除
            </a-typography-text>
            <a-button size="small" @click="loadArchived">刷新回收站</a-button>
          </div>
          <a-table :columns="localColumns" :data-source="archivedRows" row-key="id" size="small" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'product'">
                <div class="font-medium">{{ record.title }}</div>
              </template>
              <template v-else-if="column.key === 'links'">
                <span class="text-xs opacity-60">{{ record.links?.length || 0 }} 个平台链接</span>
              </template>
              <template v-else-if="column.key === 'actions'">
                <a-space>
                  <a-button type="link" size="small" @click="handleRestore(record)">恢复</a-button>
                  <a-popconfirm :title="`彻底删除「${record.title}」后不可恢复，确认吗？`" @confirm="handleDelete(record)">
                    <a-button type="link" size="small" danger>彻底删除</a-button>
                  </a-popconfirm>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <ProductDrawer
      v-model:visible="drawerVisible"
      :initial-data="editingRow"
      :enabled-platforms="enabledPlatforms"
      @saved="loadProducts"
    />

    <ProductEffectDrawer v-model:visible="effectVisible" :product="effectProduct" />
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import { archiveProduct, deleteProduct, listProducts, restoreProduct } from '@/api/mkt/product';
import { listSyncedShopItems, pairShopItemToProduct, type ShopItemVO } from '@/api/mkt/publish';
import type { PlatformTypeVO, ProductVO } from '@/api/mkt/types';
import ProductDrawer from './ProductDrawer.vue';
import ProductEffectDrawer from './ProductEffectDrawer.vue';

const localColumns = [
  { title: '商品', key: 'product', width: 280 },
  { title: '平台挂车 ID', key: 'links' },
  { title: '更新时间', dataIndex: 'updateTime', width: 170 },
  { title: '操作', key: 'actions', width: 230, fixed: 'right' as const }
];

const shopColumns = [
  { title: '平台', dataIndex: 'platform', width: 110 },
  { title: '平台 item_id', dataIndex: 'itemId', width: 170 },
  { title: '货盘标题', dataIndex: 'title' },
  { title: '同步时间', dataIndex: 'syncedAt', width: 170 },
  { title: '配对本地商品', key: 'pair', width: 220 }
];

const router = useRouter();
const activeTab = ref<'local' | 'shop' | 'archived'>('local');
const loading = ref(false);
const errorMessage = ref('');
const rows = ref<ProductVO[]>([]);
const archivedRows = ref<ProductVO[]>([]);
const shopItems = ref<ShopItemVO[]>([]);
const total = ref(0);
const enabledPlatforms = ref<PlatformTypeVO[]>([]);
const drawerVisible = ref(false);
const editingRow = ref<ProductVO | null>(null);
const effectVisible = ref(false);
const effectProduct = ref<ProductVO | null>(null);

const query = reactive({
  pageNum: 1,
  pageSize: 20,
  keyword: '',
  productType: undefined as string | undefined
});

const paginationConfig = computed(() => ({
  current: query.pageNum,
  pageSize: query.pageSize,
  total: total.value,
  showTotal: (t: number) => `共 ${t} 条`
}));

const platformNameMap = computed<Record<string, string>>(() => {
  const map: Record<string, string> = {};
  for (const plt of enabledPlatforms.value) {
    map[plt.platformKey] = plt.name;
  }
  return map;
});

const loadPlatforms = async () => {
  const res = await listEnabledPlatformTypes();
  enabledPlatforms.value = res.data ?? [];
};

const loadProducts = async () => {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await listProducts({
      pageNum: query.pageNum,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      productType: query.productType || undefined,
      status: 'active'
    });
    rows.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '加载商品列表失败';
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  query.pageNum = 1;
  void loadProducts();
};

const handleTableChange = (pag: { current?: number; pageSize?: number }) => {
  query.pageNum = pag.current ?? 1;
  query.pageSize = pag.pageSize ?? 20;
  void loadProducts();
};

const openCreate = () => {
  editingRow.value = null;
  drawerVisible.value = true;
};

const openEdit = (row: ProductVO) => {
  editingRow.value = row;
  drawerVisible.value = true;
};

const openEffect = (row: ProductVO) => {
  effectProduct.value = row;
  effectVisible.value = true;
};

const loadArchived = async () => {
  const res = await listProducts({ pageNum: 1, pageSize: 50, status: 'archived' });
  archivedRows.value = res.data?.rows ?? [];
};

const handleArchive = async (row: ProductVO) => {
  await archiveProduct(row.id);
  message.success('已移入回收站，可随时恢复');
  await Promise.all([loadProducts(), loadArchived()]);
};

const handleRestore = async (row: ProductVO) => {
  await restoreProduct(row.id);
  message.success('商品已恢复');
  await Promise.all([loadProducts(), loadArchived()]);
};

const handleDelete = async (row: ProductVO) => {
  await deleteProduct(row.id);
  message.success('已彻底删除');
  await Promise.all([loadProducts(), loadArchived()]);
};

const goAiVideo = (row: ProductVO) => {
  void router.push({ path: '/mkt/ai-video', query: { productId: String(row.id) } });
};

const loadShopItems = async () => {
  const res = await listSyncedShopItems();
  shopItems.value = res.data ?? [];
};

const handlePairShopItem = async (shopItemId: number, productId: number) => {
  if (!productId) return;
  await pairShopItemToProduct(shopItemId, productId);
  message.success('货盘 item_id 已配对到本地商品');
  await loadProducts();
};

onMounted(() => {
  void Promise.all([loadPlatforms(), loadProducts(), loadArchived(), loadShopItems()]);
});
</script>
