import type { PageQuery, PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { PublishJobVO } from './publish';

export interface TemplateVO {
  id: number;
  tenantId?: number;
  name: string;
  aspect: string;
  durationSec: number;
  categoryScope: string;
  enabled: boolean;
  sort: number;
}

export interface VoiceVO {
  id: number;
  modelKey: string;
  voiceId: string;
  name: string;
  tags: string;
  sampleUrl: string;
  enabled: boolean;
}

export interface RenderJobVO {
  id: number;
  templateId: number;
  voiceMode: string;
  voiceKey: string;
  status: string;
  resultUrl: string;
  error?: string;
  createTime: string;
}

export type CanvasNodeType = 'product' | 'image_gen' | 'video_gen' | 'asset';

export interface CanvasNodeData {
  label: string;
  prompt?: string;
  imageUrl?: string;
  productId?: number;
}

export interface CanvasNode {
  id: string;
  type: CanvasNodeType;
  position?: { x: number; y: number };
  data?: CanvasNodeData;
  label?: string;
  prompt?: string;
  imageUrl?: string;
}

export interface CanvasEdge {
  id?: string;
  source: string;
  target: string;
  animated?: boolean;
}

export interface CanvasTaskVO {
  id: number;
  bizId: string;
  modelKey: string;
  status: string;
  outputUrl?: string;
  error?: string;
  createTime: string;
}

export interface CanvasGraph {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

export interface CanvasVO {
  id: number;
  title: string;
  graphJson: string;
  revision: number;
  updateTime: string;
}

export interface DashboardOverviewVO {
  aiProjectCount: number;
  renderJobCount: number;
  totalPublishCount: number;
  publishedCount: number;
  cartAttachedCount: number;
  availablePoints: number;
  totalConsumedPoints: number;
  totalPlays: number;
  totalCartClicks: number;
  totalGmvFen: number;
  insightsAvailable: boolean;
  insightsReason: string;
}

export interface DashboardTrendVO {
  dates: string[];
  aiProjects: number[];
  publishJobs: number[];
  published: number[];
}

// 模板与音色
export const listTemplates = (): AxiosPromise<TemplateVO[]> => request({ url: '/mkt/template/list', method: 'get' });
export const listVoices = (): AxiosPromise<VoiceVO[]> => request({ url: '/mkt/template/voices', method: 'get' });
export const submitTemplateRender = (data: Record<string, unknown>): AxiosPromise<{ jobId: number; status: string; qrRiskWarning: string }> =>
  request({ url: '/mkt/template/render', method: 'post', data });
export const pageRenderJobs = (query: PageQuery): AxiosPromise<PageResult<RenderJobVO>> =>
  request({ url: '/mkt/template/jobs', method: 'get', params: query });

export const listAdminTemplates = (): AxiosPromise<TemplateVO[]> => request({ url: '/mkt/admin/templates', method: 'get' });
export const saveAdminTemplate = (data: Partial<TemplateVO>): AxiosPromise<TemplateVO> =>
  request({ url: '/mkt/admin/templates', method: 'post', data });
export const listAdminVoices = (): AxiosPromise<VoiceVO[]> => request({ url: '/mkt/admin/voices', method: 'get' });
export const saveAdminVoice = (data: Partial<VoiceVO>): AxiosPromise<VoiceVO> =>
  request({ url: '/mkt/admin/voices', method: 'post', data });

// 精简画布（仅桌面端）
export const listCanvases = (): AxiosPromise<CanvasVO[]> => request({ url: '/mkt/canvas/list', method: 'get' });
export const createCanvas = (title: string, graphJson: string): AxiosPromise<CanvasVO> =>
  request({ url: '/mkt/canvas', method: 'post', data: { title, graphJson } });
export const saveCanvasGraph = (id: number, title: string, graphJson: string): AxiosPromise<CanvasVO> =>
  request({ url: `/mkt/canvas/${id}`, method: 'put', data: { title, graphJson } });
export const listCanvasTasks = (id: number): AxiosPromise<CanvasTaskVO[]> =>
  request({ url: `/mkt/canvas/${id}/tasks`, method: 'get' });
export const runCanvasNode = (
  id: number,
  nodeId: string,
  data: { nodeType: CanvasNodeType; modelKey?: string; prompt: string; imageUrl?: string }
): AxiosPromise<CanvasTaskVO> =>
  request({ url: `/mkt/canvas/${id}/nodes/${nodeId}/run`, method: 'post', data });

export interface ProductEffectVO {
  productId: number;
  aiProjectCount: number;
  publishCount: number;
  publishedCount: number;
  cartAttachedCount: number;
  totalPlays: number;
  totalCartClicks: number;
  totalGmvFen: number;
  projects: Array<{ id: number; title: string; coverUrl?: string; createTime: string }>;
  publishJobs: PublishJobVO[];
  metrics: Array<{
    id: number;
    publishJobId: number;
    capturedAt: string;
    plays: number;
    cartClicks: number;
    gmvFen: number;
    extraJson?: string;
  }>;
}

// 日历与数据看板
export const listCalendarPublishJobs = (): AxiosPromise<PublishJobVO[]> =>
  request({ url: '/mkt/publish/calendar', method: 'get' });
export const getDashboardOverview = (): AxiosPromise<DashboardOverviewVO> =>
  request({ url: '/mkt/dashboard', method: 'get' });
export const getDashboardTrend = (days = 7): AxiosPromise<DashboardTrendVO> =>
  request({ url: '/mkt/dashboard/trend', method: 'get', params: { days } });
export const getProductEffectOverview = (productId: number | string): AxiosPromise<ProductEffectVO> =>
  request({ url: `/mkt/dashboard/product/${productId}`, method: 'get' });
