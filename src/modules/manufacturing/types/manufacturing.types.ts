export type ProductionOrderStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type RawMaterialItem = {
  _id?: string;
  product: string;
  productCode: string;
  productName: string;
  unit: string;
  plannedQuantity: number;
  consumedQuantity: number;
  wastageQuantity: number;
  unitCost: number;
  totalMaterialCost: number;
};

export type ProductionOrderItem = {
  _id: string;
  productionNumber: string;
  finishedProduct: string;
  finishedProductCode: string;
  finishedProductName: string;
  unit: string;
  plannedOutputQuantity: number;
  producedQuantity: number;
  rejectedQuantity: number;
  rawMaterials: RawMaterialItem[];
  rawMaterialCost: number;
  labourCost: number;
  packagingCost: number;
  overheadCost: number;
  wastageCost: number;
  totalProductionCost: number;
  costPerUnit: number;
  status: ProductionOrderStatus;
  stockProcessed: boolean;
  batchNumber?: string | null;
  startDate?: string;
  completedAt?: string | null;
  notes?: string;
  createdAt: string;
};

export type ProductionOrderListResponse = {
  success: boolean;
  message?: string;
  data: {
    items: ProductionOrderItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
};

export type CreateProductionOrderPayload = {
  finishedProductId: string;
  plannedOutputQuantity: number;
  producedQuantity?: number;
  rejectedQuantity?: number;
  labourCost?: number;
  packagingCost?: number;
  overheadCost?: number;
  notes?: string;
  completeImmediately?: boolean;
  rawMaterials?: Array<{
    productId: string;
    plannedQuantity: number;
    wastageQuantity?: number;
  }>;
};

export type CompleteProductionOrderPayload = {
  producedQuantity?: number;
  rejectedQuantity?: number;
};
