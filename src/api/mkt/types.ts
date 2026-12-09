export type PlatformKind = 'short_video' | 'content' | 'group_deal' | 'overseas';

export type ProductScope = 'goods' | 'group_deal' | 'both';

export type PublishStatus =
  | 'draft'
  | 'ready'
  | 'scheduled'
  | 'submitting'
  | 'pending_review'
  | 'pending_api'
  | 'exported'
  | 'published'
  | 'failed';

export type CartStatus = 'none' | 'pending' | 'attached' | 'failed';

export interface PlatformExtraField {
  key: string;
  label: string;
  required: boolean;
}

export interface PlatformTypeVO {
  platformKey: string;
  name: string;
  kind: PlatformKind;
  aspectRatio: string;
  language: string;
  style: string;
  domestic: boolean;
  attachCart: boolean;
  cartLabel: string;
  officialPublish: boolean;
  shareSdk: boolean;
  exportOnly: boolean;
  adapterKey: string;
  insights: boolean;
  qrRisk: boolean;
  productTypes: ProductScope;
  extraFields: PlatformExtraField[];
  bans: string[];
  enabled: boolean;
  sort: number;
}

export interface PublishAdapterCapabilityVO {
  platformKey: string;
  adapterKey: string;
  export: boolean;
  shareSdk: boolean;
  officialPublish: boolean;
  attachCart: boolean;
  insights: boolean;
  reason?: string;
}

export interface PublishSubmitResultVO {
  accepted: boolean;
  fallback?: 'export' | 'share';
  reason?: string;
  status: PublishStatus;
  cartStatus: CartStatus;
}

export interface QuotaSummaryVO {
  tenantId: number;
  availablePoints: number;
  frozenPoints: number;
  totalRecharged: number;
  totalConsumed: number;
}

export type QuotaLedgerType = 'hold' | 'settle' | 'release' | 'recharge' | 'admin_adjust';

export interface QuotaLedgerVO {
  id: number;
  tenantId: number;
  userId: number;
  ledgerType: QuotaLedgerType;
  holdId?: number;
  points: number;
  balanceAfter: number;
  bizType: string;
  bizId: string;
  remark: string;
  createTime: string;
}

export interface QuotaAdminAdjustBO {
  tenantId: number;
  deltaPoints: number;
  remark: string;
}

export type ProductTypeCode = 'goods' | 'group_deal';

export type VisibilityCode = 'self' | 'team';

export interface ProductDealInfo {
  storeName: string;
  storeAddress: string;
  packageItems: string;
  validPeriod: string;
}

export interface ProductLinkItem {
  id?: number;
  platform: string;
  url: string;
  shopId: string;
  itemId: string;
  titleOnPlatform: string;
  extra: Record<string, string>;
}

export interface ProductBO {
  productType: ProductTypeCode;
  category: string;
  title: string;
  sellingPoints: string;
  price?: number;
  coverUrl: string;
  images: string[];
  description: string;
  status: 'active' | 'archived';
  visibility: VisibilityCode;
  dealInfo?: ProductDealInfo;
  sourceUrl: string;
  links: ProductLinkItem[];
}

export interface ProductVO extends ProductBO {
  id: number;
  tenantId: number;
  userId: number;
  createTime: string;
  updateTime: string;
}

export interface ProductScrapeResultVO {
  jobId: number;
  success: boolean;
  title: string;
  coverUrl: string;
  images: string[];
  price?: number;
  description: string;
  message: string;
}
