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

export interface CanvasNode {
  id: string;
  type: CanvasNodeType;
  label: string;
  prompt?: string;
}

export interface CanvasGraph {
  nodes: CanvasNode[];
  edges: Array<{ source: string; target: string }>;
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

// 日历与数据看板
export const listCalendarPublishJobs = (): AxiosPromise<PublishJobVO[]> =>
  request({ url: '/mkt/publish/calendar', method: 'get' });
export const getDashboardOverview = (): AxiosPromise<DashboardOverviewVO> =>
  request({ url: '/mkt/dashboard', method: 'get' });
