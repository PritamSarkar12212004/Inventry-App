export type DamageType =
  | 'MANUFACTURING_DAMAGE'
  | 'RAW_MATERIAL_WASTAGE'
  | 'FINISHED_PRODUCT_WASTAGE'
  | 'PACKAGING_WASTAGE'
  | 'STORAGE_DAMAGE'
  | 'TRANSPORT_DAMAGE'
  | 'CUSTOMER_RETURN_DAMAGE'
  | 'QUALITY_REJECTION'
  | 'WASTAGE';

export type DamageReportItem = {
  _id: string;
  reportNumber: string;
  damageType: DamageType;
  reportDate: string;
  status: 'REPORTED' | 'APPROVED' | 'REJECTED';
  totalQuantity: number;
  totalLossValue: number;
  deductFromSaleableStock: boolean;
  stockProcessed: boolean;
  notes?: string;
  items: Array<{
    product: string;
    productCode: string;
    productName: string;
    unit?: string;
    quantity: number;
    unitCost: number;
    totalLossValue: number;
    reason?: string;
  }>;
  createdAt: string;
};

export type SalesReturnItem = {
  _id: string;
  returnNumber: string;
  customerName?: string;
  customerPhone?: string;
  returnDate: string;
  status: 'PENDING_INSPECTION' | 'INSPECTED' | 'COMPLETED' | 'CANCELLED';
  refundType?: string;
  totalReturnValue?: number;
  notes?: string;
  items: Array<{
    productName?: string;
    returnQuantity: number;
    reason?: string;
  }>;
  createdAt: string;
};

export type CreateDamageReportPayload = {
  damageType: DamageType;
  deductFromSaleableStock?: boolean;
  approveImmediately?: boolean;
  notes?: string;
  items: Array<{
    productId: string;
    quantity: number;
    reason?: string;
  }>;
};
