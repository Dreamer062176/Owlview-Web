<template>
  <div class="p-4">
    <el-row :gutter="16">
      <el-col :xs="24" :md="6">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">精简画布列表</span>
              <el-button type="primary" size="small" @click="handleCreate">新建</el-button>
            </div>
          </template>
          <div class="space-y-2">
            <div
              v-for="item in canvases"
              :key="item.id"
              class="cursor-pointer rounded border p-2 text-sm"
              :class="current?.id === item.id ? 'border-blue-500 bg-blue-50' : ''"
              @click="selectCanvas(item)"
            >
              <div class="font-medium">{{ item.title }}</div>
              <div class="text-xs text-gray-400">v{{ item.revision }} · {{ item.updateTime }}</div>
            </div>
            <el-empty v-if="canvases.length === 0" description="暂无画布" :image-size="60" />
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="18">
        <el-card shadow="never">
          <template #header>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="font-medium">桌面端精简画布（仅 4 类节点）</span>
                <el-tag size="small" type="info">商品 / 生图 / 生视频 / 素材</el-tag>
              </div>
              <div class="flex gap-2">
                <el-button size="small" @click="addNode('product', '商品节点')">+ 商品</el-button>
                <el-button size="small" @click="addNode('image_gen', '生图节点')">+ 生图</el-button>
                <el-button size="small" @click="addNode('video_gen', '生视频节点')">+ 生视频</el-button>
                <el-button size="small" @click="addNode('asset', '素材节点')">+ 素材</el-button>
                <el-button type="primary" size="small" :loading="saving" @click="handleSave">保存版本</el-button>
                <el-button type="success" size="small" @click="publishVisible = true">直发并挂小黄车</el-button>
              </div>
            </div>
          </template>

          <div v-if="graph.nodes.length > 0" class="grid grid-cols-1 gap-3 md:grid-cols-2">
            <el-card v-for="(node, idx) in graph.nodes" :key="node.id" shadow="never" class="border">
              <div class="mb-2 flex items-center justify-between">
                <el-tag size="small">{{ node.type }}</el-tag>
                <el-button link type="danger" size="small" @click="graph.nodes.splice(idx, 1)">移除</el-button>
              </div>
              <el-input v-model="node.label" size="small" class="mb-2" placeholder="节点名称" />
              <el-input v-model="node.prompt" type="textarea" :rows="2" size="small" placeholder="节点参数/提示词" />
            </el-card>
          </div>
          <el-empty v-else description="点击上方按钮添加「商品 / 生图 / 生视频 / 素材」节点，产出物自动沉淀至作品库" />
        </el-card>
      </el-col>
    </el-row>

    <QuickPublishDrawer v-model:visible="publishVisible" :default-title="current?.title" />
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import {
  createCanvas,
  listCanvases,
  saveCanvasGraph,
  type CanvasGraph,
  type CanvasNodeType,
  type CanvasVO
} from '@/api/mkt/m3';
import QuickPublishDrawer from '../publish/QuickPublishDrawer.vue';

const canvases = ref<CanvasVO[]>([]);
const current = ref<CanvasVO | null>(null);
const saving = ref(false);
const publishVisible = ref(false);
const graph = reactive<CanvasGraph>({ nodes: [], edges: [] });

const loadList = async () => {
  const res = await listCanvases();
  canvases.value = res.data ?? [];
  if (!current.value && canvases.value.length > 0) {
    selectCanvas(canvases.value[0]);
  }
};

const selectCanvas = (item: CanvasVO) => {
  current.value = item;
  try {
    const parsed = JSON.parse(item.graphJson || '{"nodes":[],"edges":[]}') as CanvasGraph;
    graph.nodes = parsed.nodes ?? [];
    graph.edges = parsed.edges ?? [];
  } catch {
    graph.nodes = [];
    graph.edges = [];
  }
};

const addNode = (type: CanvasNodeType, label: string) => {
  graph.nodes.push({ id: `${type}-${Date.now()}`, type, label, prompt: '' });
};

const handleCreate = async () => {
  const res = await createCanvas(`营销画布 ${canvases.value.length + 1}`, JSON.stringify({ nodes: [], edges: [] }));
  ElMessage.success('已新建画布');
  await loadList();
  if (res.data) selectCanvas(res.data);
};

const handleSave = async () => {
  if (!current.value) {
    await handleCreate();
    return;
  }
  saving.value = true;
  try {
    const res = await saveCanvasGraph(current.value.id, current.value.title, JSON.stringify(graph));
    if (res.data) current.value = res.data;
    ElMessage.success('画布版本已保存');
    await loadList();
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  void loadList();
});
</script>
