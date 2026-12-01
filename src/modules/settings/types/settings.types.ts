export type BankDetails = {
  bankName?: string;
  accountType?: string;
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
};

export type PaymentReminderSettings = {
  enabled?: boolean;
  firstReminderDays?: number;
  repeatEveryDays?: number;
};

export type StockReminderSettings = {
  enabled?: boolean;
  lowStockThreshold?: number;
  repeatEveryDays?: number;
};

export type EnabledModulesSettings = {
  manufacturing?: boolean;
  manpowerExpenses?: boolean;
  suppliers?: boolean;
  returnsDamage?: boolean;
  grnDispatch?: boolean;
  analytics?: boolean;
};

export type SubscriptionPlanInfo = {
  plan?: 'FREE_LAUNCH' | 'FREE' | 'PRO';
  showWatermark?: boolean;
  whatsappMonthlyQuota?: number;
  whatsappUsedThisMonth?: number;
  expiresAt?: string | null;
};

export type BusinessSettingData = {
  _id?: string;
  businessName: string;
  proprietorName?: string;
  logoUrl?: string | null;
  stampUrl?: string | null;
  paymentQrUrl?: string | null;
  upiId?: string | null;
  nonGstPaymentQrUrl?: string | null;
  nonGstUpiId?: string | null;
  address?: string;
  phone?: string;
  email?: string | null;
  gstin?: string | null;
  pan?: string | null;
  state?: string;
  stateCode?: string;
  invoiceFooter?: string;
  termsAndConditions?: string;
  bankDetails?: BankDetails;
  paymentReminderSettings?: PaymentReminderSettings;
  stockReminderSettings?: StockReminderSettings;
  enabledModules?: EnabledModulesSettings;
  subscriptionPlan?: SubscriptionPlanInfo;
};

export type UpdateBusinessSettingPayload = Partial<
  Omit<BusinessSettingData, '_id'>
>;
