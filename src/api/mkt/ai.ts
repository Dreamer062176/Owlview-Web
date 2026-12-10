import type { PageQuery, PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { PlatformTypeVO } from './types';

export interface AiPluginVO {
  id: number;
  pluginKey: string;
  name: string;
  activeVersion: string;
  enabled: boolean;
}

export interface AiChannelVO {
  id: number;
  channelKey: string;
  name: string;
  pluginKey: string;
  baseUrl: string;
  extraJson: string;
  enabled: boolean;
  sort: number;
}

export interface AiSecretVO {
  id: number;
  channelId: number;
  secretName: string;
  weight: number;
  enabled: boolean;
  createTime: string;
}

export interface AiModelVO {
  id: number;
  channelId: number;
  modelKey: string;
  upstreamModel: string;
  name: string;
  capability: string;
  quotaWeight: number;
  checkedOk: boolean;
  enabled: boolean;
  sort: number;
}

export interface PulledModelVO {
  id: string;
  capability: string;
  exists: boolean;
}

export interface ModelDiscoverVO {
  models: PulledModelVO[];
  total: number;
}

export interface ModelImportVO {
  created: number;
  skipped: number;
}

export interface AiChannelHealthVO {
  channelId: number;
  status: string;
  latencyMs: number;
  message: string;
  checkedAt: string;
}

export interface AiCallLogVO {
  id: number;
  tenantId: number;
  channelKey: string;
  secretName: string;
  modelKey: string;
  httpStatus: number;
  latencyMs: number;
  upstreamError: string;
  quotaPoints: number;
  createTime: string;
}

export interface AiAngleOption {
  key: string;
  name: string;
  desc: string;
}

export interface AiStudioOptionsVO {
  platforms: PlatformTypeVO[];
  angles: AiAngleOption[];
  textModels: AiModelVO[];
  imageModels?: AiModelVO[];
  videoModels: AiModelVO[];
}

export interface AiProjectVO {
  id: number;
  title: string;
  productId?: number;
  productAssetJson: string;
  modelAsset: string;
  coverUrl: string;
  factsJson?: string;
  createTime: string;
  updateTime: string;
}

export interface AiRoundVO {
  id: number;
  projectId: number;
  roundNo: number;
  status: string;
  settingsJson: string;
  refVideo?: string;
  error?: string;
}

export interface AiStepRunVO {
  id: number;
  roundId: number;
  stepKey: string;
  status: string;
  error?: string;
  attempts: number;
}

export interface AiScriptVO {
  id: number;
  roundId: number;
  kind: 'follow' | 'create';
  angle: string;
  title: string;
  hook: string;
  shotsJson?: string;
  voice: string;
  status: string;
  promptEdit?: string;
}

export interface AiGenTaskVO {
  id: number;
  bizType: string;
  bizId: string;
  modelKey: string;
  status: string;
  outputUrl?: string;
  error?: string;
  createTime: string;
}

export interface AiAssetRefVO {
  id: number;
  refId: number;
  url: string;
}

export interface AiStudioDetailVO {
  project: AiProjectVO;
  rounds: AiRoundVO[];
  stepRuns: AiStepRunVO[];
  scripts: AiScriptVO[];
  genTasks?: AiGenTaskVO[];
  assets?: AiAssetRefVO[];
}

export interface CreateAiProjectBO {
  productId?: number;
  title: string;
  productImages: string[];
  modelAsset?: string;
  refVideo?: string;
  refVideoDurationSec?: number;
  platform: string;
  language: string;
  angles: string[];
  textModel?: string;
  videoModel?: string;
  description: string;
  /** 出片分辨率（720p / 1080p） */
  resolution?: string;
  /** 出片时长（秒） */
  duration?: number;
}

// --- 系统后台 /mkt/admin/ai ---
export const listAiPlugins = (): AxiosPromise<AiPluginVO[]> => request({ url: '/mkt/admin/ai/plugins', method: 'get' });
export const uploadAiPlugin = (sourceCode: string): AxiosPromise<AiPluginVO> =>
  request({ url: '/mkt/admin/ai/plugins', method: 'post', data: { sourceCode } });
export const listAiChannels = (): AxiosPromise<AiChannelVO[]> => request({ url: '/mkt/admin/ai/channels', method: 'get' });
export const saveAiChannel = (data: Partial<AiChannelVO>): AxiosPromise<AiChannelVO> =>
  request({ url: '/mkt/admin/ai/channels', method: 'post', data });
export const deleteAiChannel = (id: number): AxiosPromise<void> =>
  request({ url: `/mkt/admin/ai/channels/${id}`, method: 'delete' });
export const listChannelSecrets = (channelId: number): AxiosPromise<AiSecretVO[]> =>
  request({ url: `/mkt/admin/ai/channels/${channelId}/secrets`, method: 'get' });
export const addChannelSecret = (data: { channelId: number; secretName: string; plainSecret: string; weight: number }): AxiosPromise<void> =>
  request({ url: '/mkt/admin/ai/secrets', method: 'post', data });
export const deleteChannelSecret = (id: number): AxiosPromise<void> =>
  request({ url: `/mkt/admin/ai/secrets/${id}`, method: 'delete' });
export const checkAiChannelHealth = (channelId: number): AxiosPromise<AiChannelHealthVO> =>
  request({ url: `/mkt/admin/ai/channels/${channelId}/health`, method: 'post' });
export const listAiModels = (channelId?: number): AxiosPromise<AiModelVO[]> =>
  request({ url: '/mkt/admin/ai/models', method: 'get', params: { channelId } });
export const discoverAiModels = (
  channelId: number,
  data: { plainSecret?: string; secretId?: number }
): AxiosPromise<ModelDiscoverVO> => request({ url: `/mkt/admin/ai/channels/${channelId}/models/discover`, method: 'post', data });
export const importAiModels = (
  channelId: number,
  items: Array<{ upstreamModel: string; name: string; capability: string }>
): AxiosPromise<ModelImportVO> => request({ url: `/mkt/admin/ai/channels/${channelId}/models/import`, method: 'post', data: { items } });
export const saveAiModel = (data: Partial<AiModelVO>): AxiosPromise<AiModelVO> =>
  request({ url: '/mkt/admin/ai/models', method: 'post', data });
export const deleteAiModel = (id: number): AxiosPromise<void> =>
  request({ url: `/mkt/admin/ai/models/${id}`, method: 'delete' });
export const toggleAiModel = (id: number, enabled: boolean): AxiosPromise<void> =>
  request({ url: `/mkt/admin/ai/models/${id}/enabled`, method: 'patch', params: { enabled } });
export const pageAiCallLogs = (query: PageQuery): AxiosPromise<PageResult<AiCallLogVO>> =>
  request({ url: '/mkt/admin/ai/logs', method: 'get', params: query });

// --- 商家端 /mkt/ai ---
export interface AiQuoteVO {
  scriptPoints: number;
  videoPointsPerScript: number;
  totalEstimatedPoints: number;
}
export const getAiStudioOptions = (): AxiosPromise<AiStudioOptionsVO> => request({ url: '/mkt/ai/options', method: 'get' });
export const quoteAiGeneration = (data: {
  textModel?: string;
  videoModel?: string;
  angleCount?: number;
  hasRefVideo?: boolean;
}): AxiosPromise<AiQuoteVO> => request({ url: '/mkt/ai/quote', method: 'post', data });
export const pageAiProjects = (query: PageQuery): AxiosPromise<PageResult<AiProjectVO>> =>
  request({ url: '/mkt/ai/projects', method: 'get', params: query });
export const createAiProject = (data: CreateAiProjectBO): AxiosPromise<number> =>
  request({ url: '/mkt/ai/projects', method: 'post', data });
export const getAiStudioDetail = (id: number | string): AxiosPromise<AiStudioDetailVO> =>
  request({ url: `/mkt/ai/projects/${id}`, method: 'get' });
export const updateAiProjectFacts = (id: number | string, facts: Record<string, unknown>): AxiosPromise<void> =>
  request({ url: `/mkt/ai/projects/${id}/facts`, method: 'put', data: { facts } });
export const retryAiStepRun = (stepRunId: number): AxiosPromise<void> =>
  request({ url: `/mkt/ai/step-runs/${stepRunId}/retry`, method: 'post' });
export const updateAiScript = (scriptId: number, data: Partial<AiScriptVO>): AxiosPromise<void> =>
  request({ url: `/mkt/ai/scripts/${scriptId}`, method: 'put', data });
export const renderAiScript = (scriptId: number, videoModel: string, promptOverride?: string): AxiosPromise<number> =>
  request({ url: `/mkt/ai/scripts/${scriptId}/render`, method: 'post', data: { videoModel, promptOverride } });
