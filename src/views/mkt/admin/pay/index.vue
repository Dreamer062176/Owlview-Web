<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">充值套餐管理</span>
          <el-button type="primary" size="small" @click="dialogVisible = true">新增套餐</el-button>
        </div>
      </template>
      <el-table :data="products" border size="small">
        <el-table-column prop="name" label="套餐名称" />
        <el-table-column prop="points" label="基础点数" align="right" />
        <el-table-column prop="bonusPoints" label="赠送点数" align="right" />
        <el-table-column label="价格(元)" align="right">
          <template #default="{ row }">¥{{ (row.priceFen / 100).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.enabled ? 'success' : 'info'" size="small">{{ row.enabled ? '上架' : '下架' }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never">
      <template #header><span class="font-medium">充值订单审计</span></template>
      <el-table :data="orders" border size="small">
        <el-table-column prop="orderNo" label="订单号" width="210" />
        <el-table-column prop="tenantId" label="租户 ID" width="120" />
        <el-table-column prop="points" label="到账点数" align="right" />
        <el-table-column label="金额(元)" align="right">
          <template #default="{ row }">¥{{ (row.amountFen / 100).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" />
        <el-table-column prop="createTime" label="下单时间" width="170" />
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="新增充值套餐" width="440px">
      <el-form :model="form" label-width="95px">
        <el-form-item label="套餐名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="基础点数"><el-input-number v-model="form.points" :min="1" /></el-form-item>
        <el-form-item label="赠送点数"><el-input-number v-model="form.bonusPoints" :min="0" /></el-form-item>
        <el-form-item label="价格(分)"><el-input-number v-model="form.priceFen" :min="1" /></el-form-item>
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
import {
  listAdminPayProducts,
  pageAdminPayOrders,
  saveAdminPayProduct,
  type PayOrderVO,
  type PayProductVO
} from '@/api/mkt/m2';

const products = ref<PayProductVO[]>([]);
const orders = ref<PayOrderVO[]>([]);
const dialogVisible = ref(false);
const submitting = ref(false);
const form = reactive({ name: '', points: 1000, bonusPoints: 100, priceFen: 9900, enabled: true, sort: 50 });

const loadAll = async () => {
  const [pRes, oRes] = await Promise.all([listAdminPayProducts(), pageAdminPayOrders({ pageNum: 1, pageSize: 20 })]);
  products.value = pRes.data ?? [];
  orders.value = oRes.data?.rows ?? [];
};

const handleSave = async () => {
  submitting.value = true;
  try {
    await saveAdminPayProduct({ ...form });
    ElMessage.success('套餐已保存');
    dialogVisible.value = false;
    await loadAll();
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  void loadAll();
});
</script>
