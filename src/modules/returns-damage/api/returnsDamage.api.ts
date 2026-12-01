import { apiGet, apiPost } from '../../../core/api';
import type {
  CreateDamageReportPayload,
  DamageReportItem,
  SalesReturnItem,
} from '../types';

type ListResp<T> = {
  success: boolean;
  message?: string;
  data: {
    items: T[];
    pagination?: { page: number; limit: number; total: number; totalPages: number };
  };
};

type SingleResp<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export const returnsDamageApi = {
  listDamageReports: (params?: { page?: number; limit?: number; status?: string }) =>
    apiGet<ListResp<DamageReportItem>>('/damage-reports', params),

  createDamageReport: (payload: CreateDamageReportPayload) =>
    apiPost<SingleResp<DamageReportItem>, CreateDamageReportPayload>(
      '/damage-reports',
      payload,
    ),

  approveDamageReport: (id: string) =>
    apiPost<SingleResp<DamageReportItem>>(`/damage-reports/${id}/approve`, {}),

  listSalesReturns: (params?: { page?: number; limit?: number; status?: string }) =>
    apiGet<ListResp<SalesReturnItem>>('/sales-returns', params),
};
