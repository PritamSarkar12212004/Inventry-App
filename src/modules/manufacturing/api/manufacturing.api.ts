import { apiGet, apiPost } from '../../../core/api';
import type {
  CompleteProductionOrderPayload,
  CreateProductionOrderPayload,
  ProductionOrderItem,
  ProductionOrderListResponse,
} from '../types';

type SingleResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export const manufacturingApi = {
  listProductionOrders: (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }) =>
    apiGet<ProductionOrderListResponse>(
      '/manufacturing/production-orders',
      params,
    ),

  createProductionOrder: (payload: CreateProductionOrderPayload) =>
    apiPost<SingleResponse<ProductionOrderItem>, CreateProductionOrderPayload>(
      '/manufacturing/production-orders',
      payload,
    ),

  completeProductionOrder: (
    id: string,
    payload?: CompleteProductionOrderPayload,
  ) =>
    apiPost<
      SingleResponse<ProductionOrderItem>,
      CompleteProductionOrderPayload
    >(`/manufacturing/production-orders/${id}/complete`, payload ?? {}),
};
