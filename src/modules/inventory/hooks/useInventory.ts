import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { inventoryApi, type InventoryListParams } from '../api';
import { inventoryLogger } from '../logs';
import type {
  AnalyticsPeriod,
  CreateProductPayload,
  CreateStockEntryPayload,
  CreateSupplierPayload,
  PurchaseCategory,
  PurchaseSubEntryData,
  StockSourceType,
  SupplierSortBy,
} from '../types';

export const INVENTORY_QUERY_KEYS = {
  all: ['inventory'] as const,
  summary: ['inventory', 'summary'] as const,
  list: (params?: InventoryListParams) => ['inventory', 'list', params] as const,
  categories: (search?: string) => ['inventory', 'categories', search] as const,
  suppliers: (search?: string) => ['inventory', 'suppliers', search] as const,
  detail: (productId: string) => ['inventory', 'detail', productId] as const,
  movements: (productId: string) =>
    ['inventory', 'movements', productId] as const,
  stockEntries: (productId: string) =>
    ['inventory', 'stockEntries', productId] as const,
  damageReports: (productId: string) =>
    ['inventory', 'damageReports', productId] as const,
  analytics: (productId: string, period: AnalyticsPeriod, year?: number) =>
    ['inventory', 'analytics', productId, period, year] as const,
};

export function useInventorySummary() {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.summary,
    queryFn: async () => {
      const res = await inventoryApi.getSummary();
      return res.data;
    },
  });
}

export function useInventoryList(params?: InventoryListParams) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.list(params),
    queryFn: async () => {
      const res = await inventoryApi.getList(params);
      inventoryLogger.info('getList:success', res.data);
      return res.data?.items ?? res.data?.records ?? [];
    },
  });
}

export function useInfiniteInventoryList(
  params?: Omit<InventoryListParams, 'page'>,
) {
  const limit = params?.limit ?? 20;

  return useInfiniteQuery({
    queryKey: ['inventory', 'infiniteList', params] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await inventoryApi.getList({
        ...params,
        page: pageParam,
        limit,
      });
      inventoryLogger.info('getInfiniteList:success', {
        page: pageParam,
        count: res.data?.items?.length ?? 0,
      });
      return {
        items: res.data?.items ?? res.data?.records ?? [],
        pagination: res.data?.pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      const p = lastPage.pagination;
      if (!p || p.page >= p.totalPages) return undefined;
      return p.page + 1;
    },
  });
}

export function useCreateStockEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateStockEntryPayload) =>
      inventoryApi.createStockEntry(payload),
    onSuccess: (res) => {
      inventoryLogger.info('createStockEntry:success', res);
      queryClient.invalidateQueries({ queryKey: INVENTORY_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['inventory', 'suppliers'] });
    },
    onError: (err) => {
      inventoryLogger.error('createStockEntry:error', err);
    },
  });
}

export type CreateProductAndStockInput = {
  product: CreateProductPayload;
  quantity: number;
  sourceType: StockSourceType;
  supplierName?: string;
  supplierPhone?: string;
  supplierGstin?: string;
  unitPurchaseCost?: number;
  transportCost?: number;
  otherCost?: number;
  totalPurchaseCost?: number;
  remarks?: string;
};

export function useCreateProductAndStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      product,
      quantity,
      sourceType,
      supplierName,
      supplierPhone,
      supplierGstin,
      unitPurchaseCost,
      transportCost,
      otherCost,
      totalPurchaseCost,
      purchaseCategory,
      rawData,
      readymadeData,
      remarks,
    }: CreateProductAndStockInput & {
      purchaseCategory?: PurchaseCategory;
      rawData?: PurchaseSubEntryData;
      readymadeData?: PurchaseSubEntryData;
    }) => {
      const created = await inventoryApi.createProduct(product);
      const productId = created.data._id;

      await inventoryApi.createStockEntry({
        remarks: remarks || 'Opening stock',
        sourceType,
        supplierName,
        supplierPhone,
        supplierGstin,
        unitPurchaseCost,
        transportCost,
        otherCost,
        totalPurchaseCost,
        purchaseCategory,
        rawData,
        readymadeData,
        items: [{ productId, quantity }],
      });

      return created;
    },
    onSuccess: (res) => {
      inventoryLogger.info('createProductAndStock:success', res);
      queryClient.invalidateQueries({ queryKey: INVENTORY_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['inventory', 'suppliers'] });
    },
    onError: (err) => {
      inventoryLogger.error('createProductAndStock:error', err);
    },
  });
}

export function useCategories(search?: string) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.categories(search),
    queryFn: async () => {
      const res = await inventoryApi.getCategories(search);
      return res.data ?? [];
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => inventoryApi.createCategory(name),
    onSuccess: (res) => {
      inventoryLogger.info('createCategory:success', res);
      queryClient.invalidateQueries({ queryKey: ['inventory', 'categories'] });
    },
    onError: (err) => {
      inventoryLogger.error('createCategory:error', err);
    },
  });
}

export function useSuppliers(search?: string) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.suppliers(search),
    queryFn: async () => {
      const res = await inventoryApi.getSuppliers(search);
      inventoryLogger.info('getSuppliers:success', res.data);
      return res.data?.items ?? [];
    },
  });
}

export function useInfiniteSuppliers(search?: string, sortBy?: SupplierSortBy) {
  return useInfiniteQuery({
    queryKey: ['inventory', 'infiniteSuppliers', search, sortBy] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await inventoryApi.getSuppliers(search, pageParam, 20, sortBy);
      return {
        items: res.data?.items ?? [],
        pagination: res.data?.pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      const p = lastPage.pagination;
      if (!p || p.page >= p.totalPages) return undefined;
      return p.page + 1;
    },
  });
}

export function useInfiniteSupplierStockEntries(
  supplierName: string,
  search?: string,
) {
  return useInfiniteQuery({
    queryKey: ['inventory', 'supplierEntries', supplierName, search] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await inventoryApi.getSupplierStockEntries({
        supplierName,
        page: pageParam,
        limit: 20,
        search: search || undefined,
      });
      return {
        items: res.data?.items ?? [],
        pagination: res.data?.pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      const p = lastPage.pagination;
      if (!p || p.page >= p.totalPages) return undefined;
      return p.page + 1;
    },
    enabled: Boolean(supplierName),
  });
}

export function useCreateSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateSupplierPayload) =>
      inventoryApi.createSupplier(payload),
    onSuccess: (res) => {
      inventoryLogger.info('createSupplier:success', res);
      queryClient.invalidateQueries({ queryKey: ['inventory', 'suppliers'] });
    },
    onError: (err) => {
      inventoryLogger.error('createSupplier:error', err);
    },
  });
}

export function useProductDetail(productId: string) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.detail(productId),
    queryFn: async () => {
      const res = await inventoryApi.getProductById(productId);
      inventoryLogger.info('getProductById:success', res.data);
      return res.data;
    },
    enabled: Boolean(productId),
  });
}

export function useProductMovements(productId: string) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.movements(productId),
    queryFn: async () => {
      const res = await inventoryApi.getProductMovements(productId);
      return res.data?.items ?? res.data?.movements ?? [];
    },
    enabled: Boolean(productId),
  });
}

export function useStockEntryDetail(entryId: string) {
  return useQuery({
    queryKey: ['inventory', 'stock-entry-detail', entryId] as const,
    queryFn: async () => {
      const res = await inventoryApi.getStockEntryById(entryId);
      return res.data;
    },
    enabled: Boolean(entryId),
  });
}

export function useProductStockEntries(productId: string) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.stockEntries(productId),
    queryFn: async () => {
      const res = await inventoryApi.getProductStockEntries(productId, {
        limit: 50,
      });
      return res.data?.items ?? [];
    },
    enabled: Boolean(productId),
  });
}

export function useInfiniteProductStockEntries(
  productId: string,
  startDate?: string,
  endDate?: string,
  limit = 15,
) {
  return useInfiniteQuery({
    queryKey: [
      'inventory',
      'stock-entries-infinite',
      productId,
      startDate,
      endDate,
      limit,
    ] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await inventoryApi.getProductStockEntries(productId, {
        page: pageParam,
        limit,
        startDate,
        endDate,
      });
      return {
        items: res.data?.items ?? [],
        pagination: res.data?.pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      const p = lastPage.pagination;
      if (!p) return undefined;
      return p.page < p.totalPages ? p.page + 1 : undefined;
    },
    enabled: Boolean(productId),
  });
}

export function useProductDamageReports(productId: string) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.damageReports(productId),
    queryFn: async () => {
      const res = await inventoryApi.getProductDamageReports(productId, {
        limit: 50,
      });
      return res.data?.items ?? [];
    },
    enabled: Boolean(productId),
  });
}

export function useInfiniteProductDamageReports(
  productId: string,
  startDate?: string,
  endDate?: string,
  limit = 15,
) {
  return useInfiniteQuery({
    queryKey: [
      'inventory',
      'damage-reports-infinite',
      productId,
      startDate,
      endDate,
      limit,
    ] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await inventoryApi.getProductDamageReports(productId, {
        page: pageParam,
        limit,
        startDate,
        endDate,
      });
      return {
        items: res.data?.items ?? [],
        pagination: res.data?.pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      const p = lastPage.pagination;
      if (!p) return undefined;
      return p.page < p.totalPages ? p.page + 1 : undefined;
    },
    enabled: Boolean(productId),
  });
}

export function useProductAnalytics(
  productId: string,
  period: AnalyticsPeriod,
  year?: number,
) {
  return useQuery({
    queryKey: INVENTORY_QUERY_KEYS.analytics(productId, period, year),
    queryFn: async () => {
      const res = await inventoryApi.getProductAnalytics(
        productId,
        period,
        year,
      );
      return res.data;
    },
    enabled: Boolean(productId),
  });
}

export type UpdateProductBasicInput = {
  productId: string;
  name?: string;
  category?: string;
  removedImageIds: string[];
  newImageUris: string[];
};

export function useUpdateProductBasicDetails() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      productId,
      name,
      category,
      removedImageIds,
      newImageUris,
    }: UpdateProductBasicInput) => {
      if (name !== undefined || category !== undefined) {
        await inventoryApi.updateProduct(productId, {
          ...(name !== undefined ? { name } : {}),
          ...(category !== undefined ? { category } : {}),
        });
      }

      for (const imageId of removedImageIds) {
        await inventoryApi.deleteProductImage(productId, imageId);
      }

      if (newImageUris.length > 0) {
        await inventoryApi.addProductImages(productId, newImageUris);
      }
    },
    onSuccess: (_data, variables) => {
      inventoryLogger.info('updateProductBasic:success', variables.productId);
      queryClient.invalidateQueries({ queryKey: INVENTORY_QUERY_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: INVENTORY_QUERY_KEYS.detail(variables.productId),
      });
    },
    onError: (err) => {
      inventoryLogger.error('updateProductBasic:error', err);
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => inventoryApi.deleteProduct(productId),
    onSuccess: (_data, productId) => {
      inventoryLogger.info('deleteProduct:success', productId);
      queryClient.invalidateQueries({ queryKey: INVENTORY_QUERY_KEYS.all });
    },
    onError: (err) => {
      inventoryLogger.error('deleteProduct:error', err);
    },
  });
}

export function useReportDamage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      productId: string;
      quantity: number;
      reason?: string;
    }) => inventoryApi.reportDamage(payload),
    onSuccess: (_data, variables) => {
      inventoryLogger.info('reportDamage:success', variables.productId);
      queryClient.invalidateQueries({ queryKey: INVENTORY_QUERY_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: INVENTORY_QUERY_KEYS.detail(variables.productId),
      });
      queryClient.invalidateQueries({
        queryKey: INVENTORY_QUERY_KEYS.damageReports(variables.productId),
      });
      queryClient.invalidateQueries({ queryKey: ['financial'] });
    },
    onError: (err) => {
      inventoryLogger.error('reportDamage:error', err);
    },
  });
}
