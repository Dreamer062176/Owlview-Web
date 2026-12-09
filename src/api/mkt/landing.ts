import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';

export type LandingMediaType = 'image' | 'video';
export type LandingLayoutMode = 'fullscreen' | 'split';

export interface LandingSettings {
  enabled: boolean;
  layoutMode: LandingLayoutMode;
  defaultDurationSec: number;
  posterOnlyOnSaveData: boolean;
  brandTitle: string;
  brandSubtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  /** 主标题前缀（轮换模式；留空用前端默认） */
  heroPrefix: string;
  /** 主标题轮换词，英文逗号分隔（留空用前端默认） */
  heroSwapWords: string;
  /** 顶部胶囊文案（留空用前端默认） */
  heroPill: string;
  showBrand: boolean;
  showPill: boolean;
  showHeroTitle: boolean;
  showHeroSubtitle: boolean;
  showIdeaDock: boolean;
}

export interface LandingShowcaseItem {
  id: number | string;
  mediaType: LandingMediaType;
  mediaUrl: string;
  posterUrl: string;
  title: string;
  subtitle: string;
  tag: string;
  startSec: number;
  durationSec: number;
  sort: number;
  enabled: boolean;
  createTime?: string;
  updateTime?: string;
}

export interface LandingShowcaseView {
  settings: LandingSettings;
  items: LandingShowcaseItem[];
}

export const DEFAULT_LANDING_SETTINGS: LandingSettings = {
  enabled: true,
  layoutMode: 'fullscreen',
  defaultDurationSec: 7,
  posterOnlyOnSaveData: true,
  brandTitle: '',
  brandSubtitle: '',
  heroTitle: '',
  heroSubtitle: '',
  heroPrefix: '',
  heroSwapWords: '',
  heroPill: '',
  showBrand: true,
  showPill: true,
  showHeroTitle: true,
  showHeroSubtitle: true,
  showIdeaDock: true
};

/** 公开读取首页/登录页展示配置（免登录） */
export const getPublicLandingShowcase = (): AxiosPromise<LandingShowcaseView> =>
  request({
    url: '/mkt/public/landing/showcase',
    method: 'get',
    headers: {
      isToken: false
    },
    timeout: 8000
  });

/** 后台读取展示配置 */
export const getAdminLandingShowcase = (): AxiosPromise<LandingShowcaseView> =>
  request({
    url: '/mkt/admin/landing/showcase',
    method: 'get'
  });

/** 后台更新全局展示设置 */
export const updateAdminLandingSettings = (data: Partial<LandingSettings>): AxiosPromise<LandingSettings> =>
  request({
    url: '/mkt/admin/landing/settings',
    method: 'put',
    data
  });

/** 后台新增展示条目 */
export const createAdminLandingItem = (data: Partial<LandingShowcaseItem>): AxiosPromise<LandingShowcaseItem> =>
  request({
    url: '/mkt/admin/landing/items',
    method: 'post',
    data
  });

/** 后台更新展示条目 */
export const updateAdminLandingItem = (
  id: number | string,
  data: Partial<LandingShowcaseItem>
): AxiosPromise<LandingShowcaseItem> =>
  request({
    url: `/mkt/admin/landing/items/${id}`,
    method: 'put',
    data
  });

/** 后台删除展示条目 */
export const deleteAdminLandingItem = (id: number | string): AxiosPromise<void> =>
  request({
    url: `/mkt/admin/landing/items/${id}`,
    method: 'delete'
  });

/** 后台更新展示顺序 */
export const reorderAdminLandingItems = (ids: Array<number | string>): AxiosPromise<void> =>
  request({
    url: '/mkt/admin/landing/items/order',
    method: 'put',
    data: { ids }
  });
