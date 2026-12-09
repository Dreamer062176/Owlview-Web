import type { PageQuery, PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { CartStatus, PublishAdapterCapabilityVO, PublishStatus, PublishSubmitResultVO } from './types';

export interface PublishJobVO {
  id: number;
  platform: string;
  assetId: number;
  copyId?: number;
  productId?: number;
  status: PublishStatus;
  adapterKey: string;
  scheduledAt?: string;
  cartStatus: CartStatus;
  cartJson?: string;
  payloadJson?: string;
  resultJson?: string;
  cartError?: string;
  error?: string;
  createTime: string;
  updateTime: string;
}

export interface CreatePublishJobBO {
  platform: string;
  assetId: number;
  copyId?: number;
  productId?: number;
  cartItemIds: string[];
  title: string;
  body?: string;
  hashtags?: string[];
  coverUrl?: string;
  videoUrl: string;
  accountIds?: number[];
  scheduledAt?: string;
}

export interface ManualPublishMetricBO {
  impressions?: number;
  clicks?: number;
  plays: number;
  completeRate?: number;
  cartClicks: number;
  gmvFen: number;
  remark?: string;
}

export interface PlatformAccountVO {
  id: number;
  platform: string;
  accountName: string;
  status: string;
  expireTime?: string;
}

export const listPublishAdapters = (): AxiosPromise<PublishAdapterCapabilityVO[]> =>
  request({ url: '/mkt/publish/adapters', method: 'get' });

export const pagePublishJobs = (query: PageQuery): AxiosPromise<PageResult<PublishJobVO>> =>
  request({ url: '/mkt/publish/list', method: 'get', params: query });

export const getPublishJobDetail = (id: string | number): AxiosPromise<PublishJobVO> =>
  request({ url: `/mkt/publish/${id}`, method: 'get' });

export const createPublishJob = (data: CreatePublishJobBO): AxiosPromise<number> =>
  request({ url: '/mkt/publish', method: 'post', data });

export const createBatchPublishJobs = (data: CreatePublishJobBO): AxiosPromise<number[]> =>
  request({ url: '/mkt/publish/batch', method: 'post', data });

export const submitPublishJob = (id: string | number): AxiosPromise<PublishSubmitResultVO> =>
  request({ url: `/mkt/publish/${id}/submit`, method: 'post' });

export const exportPublishJob = (id: string | number): AxiosPromise<Record<string, unknown>> =>
  request({ url: `/mkt/publish/${id}/export`, method: 'post' });

export const markPublishJobDone = (id: string | number, remark?: string): AxiosPromise<void> =>
  request({ url: `/mkt/publish/${id}/mark-published`, method: 'post', data: { remark: remark ?? '' } });

export const markPublishCartAttached = (id: string | number, remark?: string): AxiosPromise<void> =>
  request({ url: `/mkt/publish/${id}/mark-cart-attached`, method: 'post', data: { remark: remark ?? '' } });

export const retryPublishCart = (id: string | number): AxiosPromise<{ attached: boolean; reason?: string }> =>
  request({ url: `/mkt/publish/${id}/attach-cart`, method: 'post' });

export const listPlatformAccounts = (): AxiosPromise<PlatformAccountVO[]> =>
  request({ url: '/mkt/platform-accounts', method: 'get' });

export const getPlatformOAuthUrl = (platform: string): AxiosPromise<{ available: boolean; reason?: string; url?: string }> =>
  request({ url: '/mkt/platform-accounts/auth-url', method: 'get', params: { platform } });

export interface ShopItemVO {
  id: number;
  platform: string;
  accountId: number;
  shopId: string;
  itemId: string;
  title: string;
  coverUrl: string;
  price?: number;
  syncedAt: string;
}

export interface PublishMetricVO {
  id: number;
  publishJobId: number;
  capturedAt: string;
  impressions: number;
  clicks: number;
  plays: number;
  completeRate: number;
  cartClicks: number;
  gmvFen: number;
  extraJson?: string;
}

export const syncPlatformShop = (accountId: number): AxiosPromise<{ syncedCount: number }> =>
  request({ url: `/mkt/platform-accounts/${accountId}/sync-shop`, method: 'post' });

export const listSyncedShopItems = (platform?: string): AxiosPromise<ShopItemVO[]> =>
  request({ url: '/mkt/platform-accounts/shop-items', method: 'get', params: { platform } });

export const pairShopItemToProduct = (shopItemId: number, productId: number): AxiosPromise<void> =>
  request({ url: '/mkt/platform-accounts/pair-shop-item', method: 'post', data: { shopItemId, productId } });

export const listPublishJobMetrics = (id: string | number): AxiosPromise<PublishMetricVO[]> =>
  request({ url: `/mkt/publish/${id}/metrics`, method: 'get' });

export const syncPublishJobMetrics = (id: string | number): AxiosPromise<PublishMetricVO> =>
  request({ url: `/mkt/publish/${id}/sync-metrics`, method: 'post' });

export const recordManualPublishMetric = (
  id: string | number,
  data: ManualPublishMetricBO
): AxiosPromise<PublishMetricVO> =>
  request({ url: `/mkt/publish/${id}/metrics/manual`, method: 'post', data });
