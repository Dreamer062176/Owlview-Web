import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { AssetVO, ComplianceHit, ToolGenerateResult } from './m2';

/** 文案优化动作 */
export type CopyAction = 'polish' | 'rewrite' | 'expand' | 'shorten' | 'multi_platform';
/** 文案长度 */
export type CopyLength = 'short' | 'medium' | 'long';

export interface CopyOptimizeBO {
  sourceText: string;
  productId?: number;
  platform: string;
  action: CopyAction;
  tone: string;
  length: CopyLength;
  versions?: number;
  modelKey?: string;
  sessionId?: string;
}

export interface CopyVersionVO {
  copyId: number;
  title: string;
  body: string;
  hashtags: string;
  voiceover: string;
  flags: ComplianceHit[];
  score: number;
}

export interface CopyOptimizeResult {
  sessionId: string;
  platform: string;
  modelKey: string;
  versions: CopyVersionVO[];
}

export interface CreationGenerateBO {
  toolKey: string;
  modelKey?: string;
  prompt: string;
  refImageUrl?: string;
  refImageUrls?: string[];
  sessionId?: string;
  mode?: string;
  aspectRatio?: string;
  duration?: number;
  count?: number;
  negativePrompt?: string;
  parentAssetId?: number;
}

export interface CreationGenerateResult extends ToolGenerateResult {}

export interface CreationTaskItem {
  genTaskId: number;
  recordId?: number;
  toolKey: string;
  mode?: string;
  prompt: string;
  status: string;
  resultUrl: string;
  error?: string;
  createTime: string;
}

export interface CreationTasksResult {
  sessionId: string;
  tasks: CreationTaskItem[];
  assets: AssetVO[];
}

/** 文案优化：基于用户原文案产出多版本（文生文） */
export const optimizeCopyByAi = (data: CopyOptimizeBO): AxiosPromise<CopyOptimizeResult> =>
  request({ url: '/mkt/copy/optimize', method: 'post', data });

/** 图片 / 视频生成：复用工具箱任务，额外携带会话与画幅、时长、条数 */
export const generateCreationAsset = (data: CreationGenerateBO): AxiosPromise<CreationGenerateResult> =>
  request({ url: '/mkt/tool/generate', method: 'post', data });

/** 按创作会话聚合查询任务与产物，供自由创作页轮询 */
export const getCreationTasks = (sessionId: string): AxiosPromise<CreationTasksResult> =>
  request({ url: '/mkt/tool/tasks', method: 'get', params: { sessionId } });

/** 按创作会话查询统一资产（作品库同一口径） */
export const pageCreationAssets = (query: { sessionId: string; pageNum?: number; pageSize?: number }): AxiosPromise<{
  rows: AssetVO[];
  total: number;
}> => request({ url: '/mkt/asset/list', method: 'get', params: { pageNum: 1, pageSize: 60, ...query } });
