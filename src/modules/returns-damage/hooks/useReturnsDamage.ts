import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { returnsDamageApi } from '../api';
import type { CreateDamageReportPayload } from '../types';

export const RETURNS_DAMAGE_QUERY_KEYS = {
  all: ['returnsDamage'] as const,
  damageReports: ['returnsDamage', 'damageReports'] as const,
  salesReturns: ['returnsDamage', 'salesReturns'] as const,
};

export function useDamageReports() {
  return useQuery({
    queryKey: RETURNS_DAMAGE_QUERY_KEYS.damageReports,
    queryFn: async () => {
      const res = await returnsDamageApi.listDamageReports({ limit: 50 });
      return res.data?.items ?? [];
    },
  });
}

export function useCreateDamageReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateDamageReportPayload) =>
      returnsDamageApi.createDamageReport(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RETURNS_DAMAGE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useApproveDamageReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => returnsDamageApi.approveDamageReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RETURNS_DAMAGE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useSalesReturns() {
  return useQuery({
    queryKey: RETURNS_DAMAGE_QUERY_KEYS.salesReturns,
    queryFn: async () => {
      const res = await returnsDamageApi.listSalesReturns({ limit: 50 });
      return res.data?.items ?? [];
    },
  });
}
