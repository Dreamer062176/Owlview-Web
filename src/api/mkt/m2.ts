import type { PageQuery, PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';

export interface ComplianceHit {
  type: string;
  word: string;
  reason: string;
}

export interface CopyVO {
  id: number;
  productId?: number;
  platform: string;
  title: string;
  body: string;
  hashtags: string;
  voiceover: string;
  flagsJson?: string;
  createTime: string;
}

export interface AssetVO {
  id: number;
  kind: string;
  source: string;
  refId?: number;
  url: string;
  extraJson?: string;
  createTime: string;
}

export interface BrandKitVO {
  tenantId?: number;
  logoUrl: string;
  colorsJson: string;
  defaultEndText: string;
  disclaimer: string;
}

export interface ToolVO {
  id: number;
  toolKey: string;
  name: string;
  capability: string;
  description: string;
  enabled?: boolean;
  sort?: number;
}

export interface GenAssetVO {
  id: number;
  toolKey: string;
  modelKey: string;
  prompt: string;
  resultUrl: string;
  status: string;
  createTime: string;
}

export interface TeamMemberVO {
  id: number;
  tenantId: number;
  userId: number;
  role: string;
  monthlyLimit?: number;
  createTime: string;
}

export interface InviteVO {
  id: number;
  code: string;
  role: string;
  maxUses: number;
  usedCount: number;
  expireTime: string;
}

export interface PayProductVO {
  id: number;
  name: string;
  points: number;
  bonusPoints: number;
  priceFen: number;
  enabled: boolean;
  sort: number;
}

export interface PayOrderVO {
  id: number;
  orderNo: string;
  tenantId: number;
  points: number;
  amountFen: number;
  provider: string;
  status: string;
  createTime: string;
}

export interface GenerateCopyResult {
  platform: string;
  modelKey: string;
  title: string;
  body: string;
  hashtags: string;
  voiceover: string;
  flags: ComplianceHit[];
}

// 文案与合规扫描
export const pageCopies = (query: PageQuery): AxiosPromise<PageResult<CopyVO>> =>
  request({ url: '/mkt/copy/list', method: 'get', params: query });
export const scanCopyText = (platform: string, content: string): AxiosPromise<ComplianceHit[]> =>
  request({ url: '/mkt/copy/scan', method: 'post', data: { platform, content } });
export const generateCopyByAi = (data: {
  productId?: number;
  platform: string;
  modelKey?: string;
  hint?: string;
}): AxiosPromise<GenerateCopyResult> => request({ url: '/mkt/copy/generate', method: 'post', data });
export const saveCopyRecord = (data: Partial<CopyVO>): AxiosPromise<CopyVO> =>
  request({ url: '/mkt/copy', method: 'post', data });

// 作品库 & 品牌套装
export const pageAssets = (query: PageQuery & { kind?: string }): AxiosPromise<PageResult<AssetVO>> =>
  request({ url: '/mkt/asset/list', method: 'get', params: query });
export const deleteAssetItem = (id: number): AxiosPromise<void> =>
  request({ url: `/mkt/asset/${id}`, method: 'delete' });
export const getBrandKit = (): AxiosPromise<BrandKitVO> => request({ url: '/mkt/brand', method: 'get' });
export const saveBrandKit = (data: BrandKitVO): AxiosPromise<BrandKitVO> =>
  request({ url: '/mkt/brand', method: 'put', data });

// 工具箱
export const listTools = (): AxiosPromise<ToolVO[]> => request({ url: '/mkt/tool/list', method: 'get' });
export const listAdminTools = (): AxiosPromise<ToolVO[]> => request({ url: '/mkt/admin/tools', method: 'get' });
export const saveAdminTool = (data: Partial<ToolVO>): AxiosPromise<ToolVO> =>
  request({ url: '/mkt/admin/tools', method: 'post', data });
export const pageToolRecords = (query: PageQuery): AxiosPromise<PageResult<GenAssetVO>> =>
  request({ url: '/mkt/tool/records', method: 'get', params: query });
export const generateToolAsset = (data: { toolKey: string; modelKey?: string; prompt: string }): AxiosPromise<GenAssetVO> =>
  request({ url: '/mkt/tool/generate', method: 'post', data });

// 团队
export const listTeamMembers = (): AxiosPromise<TeamMemberVO[]> => request({ url: '/mkt/team/members', method: 'get' });
export const createTeamInvite = (role: string, maxUses: number): AxiosPromise<InviteVO> =>
  request({ url: '/mkt/team/invite', method: 'post', data: { role, maxUses } });
export const updateTeamMemberLimit = (id: number, monthlyLimit: number | null): AxiosPromise<void> =>
  request({ url: `/mkt/team/members/${id}/limit`, method: 'put', data: { monthlyLimit } });

// 充值与支付
export const listPayProducts = (): AxiosPromise<PayProductVO[]> => request({ url: '/mkt/pay/products', method: 'get' });
export const createPayOrder = (payProductId: number, provider: string): AxiosPromise<PayOrderVO> =>
  request({ url: '/mkt/pay/order', method: 'post', data: { payProductId, provider } });
export const listAdminPayProducts = (): AxiosPromise<PayProductVO[]> =>
  request({ url: '/mkt/admin/pay/products', method: 'get' });
export const saveAdminPayProduct = (data: Partial<PayProductVO>): AxiosPromise<PayProductVO> =>
  request({ url: '/mkt/admin/pay/products', method: 'post', data });
export const pageAdminPayOrders = (query: PageQuery): AxiosPromise<PageResult<PayOrderVO>> =>
  request({ url: '/mkt/admin/pay/orders', method: 'get', params: query });
