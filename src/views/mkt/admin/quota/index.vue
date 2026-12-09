<template>
  <div class="p-4 space-y-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-base">租户额度调账（系统后台）</span>
          <div class="flex items-center gap-2">
            <el-input-number
              v-model="tenantIdFilter"
              :controls="false"
              placeholder="按租户 ID 筛选"
              class="w-44"
            />
            <el-button :loading="loading" @click="loadAccounts">查询</el-button>
            <el-button type="primary" @click="openAdjust(null)">手工调额</el-button>
          </div>
        </div>
      </template>

      <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon class="mb-3" />

      <el-table v-loading="loading" :data="rows" border>
        <el-table-column prop="tenantId" label="租户 ID" width="160" />
        <el-table-column prop="availablePoints" label="可用额度点" align="right" />
        <el-table-column prop="frozenPoints" label="冻结中点数" align="right" />
        <el-table-column prop="totalRecharged" label="累计充值/调增" align="right" />
        <el-table-column prop="totalConsumed" label="累计实扣" align="right" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openAdjust(row.tenantId)">调额</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无租户额度账户，可点击右上角手工调额初始化" />
        </template>
      </el-table>

      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="query.pageNum"
          v-model:page-size="query.pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadAccounts"
        />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" title="租户额度调账" width="460px" destroy-on-close>
      <el-form ref="formRef" :model="adjustForm" :rules="rules" label-width="95px">
        <el-form-item label="租户 ID" prop="tenantId">
          <el-input-number v-model="adjustForm.tenantId" :min="1" class="w-full" />
        </el-form-item>
        <el-form-item label="调账点数" prop="deltaPoints">
          <el-input-number v-model="adjustForm.deltaPoints" class="w-full" />
          <div class="text-xs text-gray-500">正数为增加额度，负数为扣减额度（不可为 0）</div>
        </el-form-item>
        <el-form-item label="调账原因" prop="remark">
          <el-input v-model="adjustForm.remark" type="textarea" :rows="3" placeholder="请输入审计备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitAdjust">确认调账</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import { adjustAdminQuota, pageAdminQuotaAccounts } from '@/api/mkt/quota';
import type { QuotaAdminAdjustBO, QuotaSummaryVO } from '@/api/mkt/types';

const loading = ref(false);
const submitting = ref(false);
const errorMessage = ref('');
const tenantIdFilter = ref<number | undefined>(undefined);
const rows = ref<QuotaSummaryVO[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 20 });

const dialogVisible = ref(false);
const formRef = ref<FormInstance>();
const adjustForm = reactive<QuotaAdminAdjustBO>({
  tenantId: 1,
  deltaPoints: 1000,
  remark: ''
});

const rules: FormRules<QuotaAdminAdjustBO> = {
  tenantId: [{ required: true, message: '请输入租户 ID', trigger: 'blur' }],
  deltaPoints: [
    { required: true, message: '请输入调账点数', trigger: 'blur' },
    {
      validator: (_rule, value: number, callback) => {
        if (!value || value === 0) {
          callback(new Error('调账点数不能为 0'));
          return;
        }
        callback();
      },
      trigger: 'blur'
    }
  ],
  remark: [{ required: true, message: '请输入调账原因', trigger: 'blur' }]
};

const loadAccounts = async () => {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await pageAdminQuotaAccounts({
      pageNum: query.pageNum,
      pageSize: query.pageSize,
      tenantId: tenantIdFilter.value
    });
    rows.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '加载租户额度列表失败';
  } finally {
    loading.value = false;
  }
};

const openAdjust = (tenantId: number | null) => {
  adjustForm.tenantId = tenantId ?? 1;
  adjustForm.deltaPoints = 1000;
  adjustForm.remark = '';
  dialogVisible.value = true;
};

const submitAdjust = async () => {
  if (!formRef.value) {
    return;
  }
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }
  submitting.value = true;
  try {
    await adjustAdminQuota({ ...adjustForm });
    ElMessage.success('调账成功');
    dialogVisible.value = false;
    await loadAccounts();
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  void loadAccounts();
});
</script>
