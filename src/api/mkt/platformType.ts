import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { PlatformTypeVO } from './types';

/** 商家端只读查询已启用平台类型（成片 / 文案 / 商品 / 发布共用） */
export const listEnabledPlatformTypes = (): AxiosPromise<PlatformTypeVO[]> => {
  return request({
    url: '/mkt/platform-types',
    method: 'get'
  });
};

/** 系统管理员查询全部平台类型 */
export const listAdminPlatformTypes = (): AxiosPromise<PlatformTypeVO[]> => {
  return request({
    url: '/mkt/admin/platform-types',
    method: 'get'
  });
};

/** 系统管理员新增平台类型 */
export const createAdminPlatformType = (data: PlatformTypeVO): AxiosPromise<void> => {
  return request({
    url: '/mkt/admin/platform-types',
    method: 'post',
    data
  });
};

/** 系统管理员更新平台类型 */
export const updateAdminPlatformType = (key: string, data: PlatformTypeVO): AxiosPromise<void> => {
  return request({
    url: `/mkt/admin/platform-types/${encodeURIComponent(key)}`,
    method: 'put',
    data
  });
};

/** 系统管理员切换启停 */
export const toggleAdminPlatformType = (key: string, enabled: boolean): AxiosPromise<void> => {
  return request({
    url: `/mkt/admin/platform-types/${encodeURIComponent(key)}/enabled`,
    method: 'patch',
    params: { enabled }
  });
};

/** 系统管理员调整排序 */
export const reorderAdminPlatformType = (key: string, sort: number): AxiosPromise<void> => {
  return request({
    url: `/mkt/admin/platform-types/${encodeURIComponent(key)}/sort`,
    method: 'patch',
    params: { sort }
  });
};

/** 系统管理员删除平台类型（删前后端会校验业务引用） */
export const deleteAdminPlatformType = (key: string): AxiosPromise<void> => {
  return request({
    url: `/mkt/admin/platform-types/${encodeURIComponent(key)}`,
    method: 'delete'
  });
};
