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
  sessionId?: string;
  createTime: string;
}

export interface ToolGenerateResult {
  sessionId: string;
  mode: string;
  modelKey: string;
  aspectRatio: string;
  taskIds: number[];
  recordIds: number[];
  records: GenAssetVO[];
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
export const generateToolAsset = (data: {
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
}): AxiosPromise<ToolGenerateResult> => request({ url: '/mkt/tool/generate', method: 'post', data });

export interface MktUserProfileVO {
  userId?: number;
  persona: string;
  toolOrderJson?: string;
}

// 团队与个人业务身份
export const listTeamMembers = (): AxiosPromise<TeamMemberVO[]> => request({ url: '/mkt/team/members', method: 'get' });
export const createTeamInvite = (role: string, maxUses: number): AxiosPromise<InviteVO> =>
  request({ url: '/mkt/team/invite', method: 'post', data: { role, maxUses } });
export const updateTeamMemberLimit = (id: number, monthlyLimit: number | null): AxiosPromise<void> =>
  request({ url: `/mkt/team/members/${id}/limit`, method: 'put', data: { monthlyLimit } });
export const getMktUserProfile = (): AxiosPromise<MktUserProfileVO> =>
  request({ url: '/mkt/profile', method: 'get' });
export const saveMktUserProfile = (persona: string, toolOrderJson?: string): AxiosPromise<MktUserProfileVO> =>
  request({ url: '/mkt/profile', method: 'put', data: { persona, toolOrderJson } });

// 充值与支付
export const listPayProducts = (): AxiosPromise<PayProductVO[]> => request({ url: '/mkt/pay/products', method: 'get' });
export const pageMyPayOrders = (query: PageQuery): AxiosPromise<PageResult<PayOrderVO>> =>
  request({ url: '/mkt/pay/orders', method: 'get', params: query });
export const createPayOrder = (payProductId: number, provider: string): AxiosPromise<PayOrderVO> =>
  request({ url: '/mkt/pay/order', method: 'post', data: { payProductId, provider } });
export const listAdminPayProducts = (): AxiosPromise<PayProductVO[]> =>
  request({ url: '/mkt/admin/pay/products', method: 'get' });
export const saveAdminPayProduct = (data: Partial<PayProductVO>): AxiosPromise<PayProductVO> =>
  request({ url: '/mkt/admin/pay/products', method: 'post', data });
export const pageAdminPayOrders = (query: PageQuery): AxiosPromise<PageResult<PayOrderVO>> =>
  request({ url: '/mkt/admin/pay/orders', method: 'get', params: query });

// 平台运营总览 / 租户列表 / 通用词库（系统管理员）
export interface AdminOpsOverviewVO {
  totalTenants: number;
  activeTenants: number;
  totalAvailablePoints: number;
  totalRechargedPoints: number;
  totalConsumedPoints: number;
  recentCallTotal: number;
  recentCallFailed: number;
  recentFailRatePct: number;
  avgLatencyMs: number;
  modelStats: Array<{ modelKey: string; calls: number; failed: number; quotaPoints: number }>;
  channelHealth: Array<{ id: number; channelId: number; status: string; latencyMs: number; message: string; checkedAt: string }>;
}

export interface AdminTenantOpsVO {
  tenantId: number;
  availablePoints: number;
  frozenPoints: number;
  totalRecharged: number;
  totalConsumed: number;
  memberCount: number;
  aiProjectCount: number;
  publishCount: number;
  updateTime?: string;
}

export interface GlobalBansVO {
  words: string[];
  domesticPlatforms: Array<{ platformKey: string; name: string; wordCount: number }>;
}

export const getAdminOpsOverview = (): AxiosPromise<AdminOpsOverviewVO> =>
  request({ url: '/mkt/admin/ops/overview', method: 'get' });
export const pageAdminTenants = (query: PageQuery & { tenantId?: number }): AxiosPromise<PageResult<AdminTenantOpsVO>> =>
  request({ url: '/mkt/admin/ops/tenants', method: 'get', params: query });
export const getAdminGlobalBans = (): AxiosPromise<GlobalBansVO> =>
  request({ url: '/mkt/admin/ops/global-bans', method: 'get' });
export const syncAdminGlobalBans = (words: string[]): AxiosPromise<{ syncedPlatformCount: number; wordCount: number }> =>
  request({ url: '/mkt/admin/ops/global-bans', method: 'put', data: { words } });

// 免登录限时只读看稿分享
export interface ShareReviewResultVO {
  token: string;
  sharePath: string;
  expireAt: string;
}

export interface PublicShareReviewVO {
  title: string;
  kind: string;
  mediaUrl: string;
  scriptText: string;
  watermark: string;
  createdAt: string;
  expireAt: string;
}

export const createShareReviewLink = (data: {
  title: string;
  kind: string;
  mediaUrl?: string;
  scriptText?: string;
  watermark?: string;
  expireDays?: number;
}): AxiosPromise<ShareReviewResultVO> => request({ url: '/mkt/share/create', method: 'post', data });

export const getPublicShareReview = (token: string): AxiosPromise<PublicShareReviewVO> =>
  request({ url: `/mkt/share/public/${token}`, method: 'get', headers: { isToken: false } });
