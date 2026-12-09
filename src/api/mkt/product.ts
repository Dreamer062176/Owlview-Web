import type { PageQuery, PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ProductBO, ProductScrapeResultVO, ProductVO } from './types';

export interface ProductListQuery extends PageQuery {
  keyword?: string;
  productType?: string;
  category?: string;
  status?: string;
}

export const listProducts = (query: ProductListQuery): AxiosPromise<PageResult<ProductVO>> => {
  return request({
    url: '/mkt/product/list',
    method: 'get',
    params: query
  });
};

export const getProductDetail = (id: number | string): AxiosPromise<ProductVO> => {
  return request({
    url: `/mkt/product/${id}`,
    method: 'get'
  });
};

export const createProduct = (data: ProductBO): AxiosPromise<number> => {
  return request({
    url: '/mkt/product',
    method: 'post',
    data
  });
};

export const updateProduct = (id: number | string, data: ProductBO): AxiosPromise<void> => {
  return request({
    url: `/mkt/product/${id}`,
    method: 'put',
    data
  });
};

export const deleteProduct = (id: number | string): AxiosPromise<void> => {
  return request({
    url: `/mkt/product/${id}`,
    method: 'delete'
  });
};

export const archiveProduct = (id: number | string): AxiosPromise<void> => {
  return request({
    url: `/mkt/product/${id}/archive`,
    method: 'put'
  });
};

export const restoreProduct = (id: number | string): AxiosPromise<void> => {
  return request({
    url: `/mkt/product/${id}/restore`,
    method: 'put'
  });
};

export const scrapeProductUrl = (url: string): AxiosPromise<ProductScrapeResultVO> => {
  return request({
    url: '/mkt/product/scrape',
    method: 'post',
    data: { url }
  });
};
