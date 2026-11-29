import type { BusinessSettingData } from '../types';

export type SetupStepId =
  | 'companyIdentity'
  | 'contactAddress'
  | 'taxInfo'
  | 'bankAndQr'
  | 'stamp';

export type SetupTargetScreen =
  | 'EditProfile'
  | 'BusinessSettings'
  | 'PaymentQr';

export type SetupStepItem = {
  id: SetupStepId;
  title: string;
  subtitle: string;
  done: boolean;
  requiredForInvoice: boolean;
  targetScreen: SetupTargetScreen;
};

export type BillingReadinessResult = {
  steps: SetupStepItem[];
  completedCount: number;
  totalCount: number;
  percent: number;
  isComplete: boolean;
  missingMandatory: Array<{
    key: string;
    label: string;
    targetScreen: SetupTargetScreen;
  }>;
  missingRecommended: Array<{
    key: string;
    label: string;
    targetScreen: SetupTargetScreen;
  }>;
  canCreateInvoice: boolean;
};

export function evaluateBillingReadiness(
  settings?: BusinessSettingData | null,
  options?: { requireGst?: boolean },
): BillingReadinessResult {
  const requireGst = Boolean(options?.requireGst);
  const bank = settings?.bankDetails || {};

  const hasName = Boolean(settings?.businessName?.trim());
  const hasLogo = Boolean(settings?.logoUrl?.trim());
  const hasAddress = Boolean(settings?.address?.trim());
  const hasPhone = Boolean(settings?.phone?.trim());
  const hasState = Boolean(settings?.state?.trim());
  const hasGstin = Boolean(settings?.gstin?.trim());
  const hasBank = Boolean(
    bank.bankName?.trim() &&
      bank.accountNumber?.trim() &&
      bank.ifscCode?.trim(),
  );
  const hasQr = Boolean(
    settings?.upiId?.trim() ||
      settings?.paymentQrUrl?.trim() ||
      settings?.nonGstUpiId?.trim() ||
      settings?.nonGstPaymentQrUrl?.trim(),
  );
  const hasStamp = Boolean(settings?.stampUrl?.trim());

  const steps: SetupStepItem[] = [
    {
      id: 'companyIdentity',
      title: 'Company Name & Logo',
      subtitle: 'Displayed on invoice headers & WhatsApp',
      done: hasName && hasLogo,
      requiredForInvoice: true,
      targetScreen: 'EditProfile',
    },
    {
      id: 'contactAddress',
      title: 'Address, Phone & State',
      subtitle: 'Mandatory business details for billing',
      done: hasAddress && hasPhone && hasState,
      requiredForInvoice: true,
      targetScreen: 'BusinessSettings',
    },
    {
      id: 'taxInfo',
      title: 'GSTIN & Tax Details',
      subtitle: 'Required for generating GST tax invoices',
      done: hasGstin,
      requiredForInvoice: requireGst,
      targetScreen: 'BusinessSettings',
    },
    {
      id: 'bankAndQr',
      title: 'Bank Details & Payment QR',
      subtitle: 'Helps customers pay faster via UPI / Bank',
      done: hasBank || hasQr,
      requiredForInvoice: false,
      targetScreen: hasQr ? 'BusinessSettings' : 'PaymentQr',
    },
    {
      id: 'stamp',
      title: 'Company Stamp / Signature',
      subtitle: 'Adds official authorization on PDF invoices',
      done: hasStamp,
      requiredForInvoice: false,
      targetScreen: 'BusinessSettings',
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const totalCount = steps.length;
  const percent = Math.round((completedCount / totalCount) * 100);

  const missingMandatory: BillingReadinessResult['missingMandatory'] = [];
  if (!hasName) {
    missingMandatory.push({
      key: 'businessName',
      label: 'Business Name',
      targetScreen: 'EditProfile',
    });
  }
  if (!hasAddress) {
    missingMandatory.push({
      key: 'address',
      label: 'Business Address',
      targetScreen: 'BusinessSettings',
    });
  }
  if (!hasPhone) {
    missingMandatory.push({
      key: 'phone',
      label: 'Business Phone Number',
      targetScreen: 'BusinessSettings',
    });
  }
  if (!hasState) {
    missingMandatory.push({
      key: 'state',
      label: 'Business State',
      targetScreen: 'BusinessSettings',
    });
  }
  if (requireGst && !hasGstin) {
    missingMandatory.push({
      key: 'gstin',
      label: 'Business GSTIN (required for GST invoice)',
      targetScreen: 'BusinessSettings',
    });
  }

  const missingRecommended: BillingReadinessResult['missingRecommended'] = [];
  if (!hasLogo) {
    missingRecommended.push({
      key: 'logo',
      label: 'Company Logo',
      targetScreen: 'EditProfile',
    });
  }
  if (!hasStamp) {
    missingRecommended.push({
      key: 'stamp',
      label: 'Company Stamp / Signature',
      targetScreen: 'BusinessSettings',
    });
  }
  if (!hasBank && !hasQr) {
    missingRecommended.push({
      key: 'bankQr',
      label: 'Bank Details or UPI Payment QR',
      targetScreen: 'PaymentQr',
    });
  }

  return {
    steps,
    completedCount,
    totalCount,
    percent,
    isComplete: completedCount === totalCount,
    missingMandatory,
    missingRecommended,
    canCreateInvoice: missingMandatory.length === 0,
  };
}
