import type { PageQuery, PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { QuotaAdminAdjustBO, QuotaLedgerVO, QuotaSummaryVO } from './types';

export interface QuotaPricingVO {
  copyGenerate: number;
  templateRender: number;
  toolGenerate: number;
  canvasNode: number;
  aiScriptDefault: number;
  aiVideoDefault: number;
}

/** 商家端查询全站统一耗点定价（由后台模型自主定价驱动） */
export const getQuotaPricing = (): AxiosPromise<QuotaPricingVO> => {
  return request({
    url: '/mkt/quota/pricing',
    method: 'get'
  });
};

/** 商家端查询当前租户额度概览 */
export const getQuotaSummary = (): AxiosPromise<QuotaSummaryVO> => {
  return request({
    url: '/mkt/quota/summary',
    method: 'get'
  });
};

/** 商家端分页查询额度流水 */
export const pageQuotaLedger = (query: PageQuery): AxiosPromise<PageResult<QuotaLedgerVO>> => {
  return request({
    url: '/mkt/quota/ledger',
    method: 'get',
    params: query
  });
};

/** 系统管理员分页查看租户额度账户 */
export const pageAdminQuotaAccounts = (
  query: PageQuery & { tenantId?: number }
): AxiosPromise<PageResult<QuotaSummaryVO>> => {
  return request({
    url: '/mkt/admin/quota/accounts',
    method: 'get',
    params: query
  });
};

export interface QuotaMemberUsageVO {
  id: number;
  tenantId: number;
  userId: number;
  monthlyLimit?: number;
  monthKey: string;
  usedPoints: number;
  updateTime?: string;
}

/** 商家端按月查询团队成员额度用量明细 */
export const listQuotaMemberUsage = (monthKey?: string): AxiosPromise<QuotaMemberUsageVO[]> => {
  return request({
    url: '/mkt/quota/member-usage',
    method: 'get',
    params: { monthKey }
  });
};

/** 系统管理员调增或调减租户额度 */
export const adjustAdminQuota = (data: QuotaAdminAdjustBO): AxiosPromise<QuotaSummaryVO> => {
  return request({
    url: '/mkt/admin/quota/adjust',
    method: 'post',
    data
  });
};
