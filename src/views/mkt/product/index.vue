<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="本地商品" name="local">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <el-input
                v-model="query.keyword"
                placeholder="搜索商品标题"
                clearable
                class="w-56"
                @keyup.enter="handleSearch"
              />
              <el-select v-model="query.productType" placeholder="全部类型" clearable class="w-32" @change="handleSearch">
                <el-option label="实物商品" value="goods" />
                <el-option label="团购套餐" value="group_deal" />
              </el-select>
              <el-button :loading="loading" @click="handleSearch">查询</el-button>
            </div>
            <el-button type="primary" @click="openCreate">新建商品</el-button>
          </div>

          <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon class="mb-3">
            <template #default>
              <el-button link type="primary" @click="loadProducts">重试</el-button>
            </template>
          </el-alert>

          <el-table v-loading="loading" :data="rows" border>
            <el-table-column label="商品" min-width="260">
              <template #default="{ row }">
                <div class="flex items-center gap-3">
                  <el-image
                    v-if="row.coverUrl"
                    :src="row.coverUrl"
                    fit="cover"
                    class="h-12 w-12 shrink-0 rounded border"
                  />
                  <div class="min-w-0">
                    <div class="truncate font-medium">{{ row.title }}</div>
                    <div class="text-xs text-gray-500">
                      {{ row.productType === 'group_deal' ? '团购套餐' : '实物商品' }}
                      <span v-if="row.price !== undefined" class="ml-2 text-orange-600">
                        ¥{{ (row.price / 100).toFixed(2) }}
                      </span>
                    </div>
                  </div>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="平台挂车 ID" min-width="220">
              <template #default="{ row }">
                <div v-if="row.links.length > 0" class="flex flex-wrap gap-1">
                  <el-tag
                    v-for="link in row.links"
                    :key="link.platform"
                    :type="link.itemId ? 'success' : 'warning'"
                    size="small"
                  >
                    {{ platformNameMap[link.platform] ?? link.platform }}:
                    {{ link.itemId || '未填 item_id' }}
                  </el-tag>
                </div>
                <span v-else class="text-xs text-gray-400">未配置平台链接</span>
              </template>
            </el-table-column>

            <el-table-column prop="updateTime" label="更新时间" width="170" />

            <el-table-column label="操作" width="240" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="goAiVideo(row)">去生成 AI 成片</el-button>
                <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
                <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>

            <template #empty>
              <el-empty description="暂无商品，请先新建商品并填写平台 item_id（后续可同步小店货盘）" />
            </template>
          </el-table>

          <div class="mt-4 flex justify-end">
            <el-pagination
              v-model:current-page="query.pageNum"
              v-model:page-size="query.pageSize"
              :total="total"
              layout="total, prev, pager, next"
              @current-change="loadProducts"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane label="平台货盘" name="shop">
          <div class="mb-3 flex items-center justify-between">
            <span class="text-xs text-gray-500">官方账号同步后的小店/橱窗货盘，可一键配对到本地商品作为挂车主键</span>
            <el-button size="small" @click="loadShopItems">刷新货盘</el-button>
          </div>
          <el-table :data="shopItems" border size="small">
            <el-table-column prop="platform" label="平台" width="110" />
            <el-table-column prop="itemId" label="平台 item_id" width="170" />
            <el-table-column prop="title" label="货盘标题" min-width="200" />
            <el-table-column prop="syncedAt" label="同步时间" width="170" />
            <el-table-column label="配对本地商品" width="220">
              <template #default="{ row }">
                <el-select
                  placeholder="选本地商品自动绑定"
                  size="small"
                  class="w-44"
                  @change="handlePairShopItem(row.id, Number($event))"
                >
                  <el-option v-for="p in rows" :key="p.id" :label="p.title" :value="p.id" />
                </el-select>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无已同步货盘，请先在「平台绑定」授权官方账号并点击同步货盘" />
            </template>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <ProductDrawer
      v-model:visible="drawerVisible"
      :initial-data="editingRow"
      :enabled-platforms="enabledPlatforms"
      @saved="loadProducts"
    />
  </div>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { listEnabledPlatformTypes } from '@/api/mkt/platformType';
import { deleteProduct, listProducts } from '@/api/mkt/product';
import { listSyncedShopItems, pairShopItemToProduct, type ShopItemVO } from '@/api/mkt/publish';
import type { PlatformTypeVO, ProductVO } from '@/api/mkt/types';
import ProductDrawer from './ProductDrawer.vue';

const router = useRouter();
const activeTab = ref<'local' | 'shop'>('local');
const loading = ref(false);
const errorMessage = ref('');
const rows = ref<ProductVO[]>([]);
const shopItems = ref<ShopItemVO[]>([]);
const total = ref(0);
const enabledPlatforms = ref<PlatformTypeVO[]>([]);
const drawerVisible = ref(false);
const editingRow = ref<ProductVO | null>(null);

const query = reactive({
  pageNum: 1,
  pageSize: 20,
  keyword: '',
  productType: ''
});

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
      productType: query.productType || undefined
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

const openCreate = () => {
  editingRow.value = null;
  drawerVisible.value = true;
};

const openEdit = (row: ProductVO) => {
  editingRow.value = row;
  drawerVisible.value = true;
};

const handleDelete = async (row: ProductVO) => {
  await ElMessageBox.confirm(`确认删除商品「${row.title}」吗？`, '删除确认', { type: 'warning' });
  await deleteProduct(row.id);
  ElMessage.success('删除成功');
  await loadProducts();
};

const goAiVideo = (row: ProductVO) => {
  void router.push({
    path: '/mkt/ai-video',
    query: { productId: String(row.id) }
  });
};

const loadShopItems = async () => {
  const res = await listSyncedShopItems();
  shopItems.value = res.data ?? [];
};

const handlePairShopItem = async (shopItemId: number, productId: number) => {
  if (!productId) return;
  await pairShopItemToProduct(shopItemId, productId);
  ElMessage.success('货盘 item_id 已配对到本地商品');
  await loadProducts();
};

onMounted(() => {
  void Promise.all([loadPlatforms(), loadProducts(), loadShopItems()]);
});
</script>
