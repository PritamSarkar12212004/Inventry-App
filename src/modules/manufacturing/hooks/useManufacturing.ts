import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { manufacturingApi } from '../api';
import type {
  CompleteProductionOrderPayload,
  CreateProductionOrderPayload,
} from '../types';

export const MANUFACTURING_QUERY_KEYS = {
  all: ['manufacturing'] as const,
  orders: (status?: string) => ['manufacturing', 'orders', status ?? 'ALL'] as const,
};

export function useProductionOrders(status?: string) {
  return useQuery({
    queryKey: MANUFACTURING_QUERY_KEYS.orders(status),
    queryFn: async () => {
      const res = await manufacturingApi.listProductionOrders({
        limit: 50,
        status: status && status !== 'ALL' ? status : undefined,
      });
      return res.data?.items ?? [];
    },
  });
}

export function useCreateProductionOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProductionOrderPayload) =>
      manufacturingApi.createProductionOrder(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MANUFACTURING_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCompleteProductionOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: CompleteProductionOrderPayload;
    }) => manufacturingApi.completeProductionOrder(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MANUFACTURING_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
