import { useRemoteAppConfig } from './useRemoteAppConfig';

/**
 * Single source of truth for customer-facing brand strings.
 * Everything comes from SuperAdmin remote config; fallbacks only cover the
 * first launch before config arrives.
 */
export function useBranding() {
  const { data } = useRemoteAppConfig();
  const b = data?.branding;

  const appName = b?.appName?.trim() || 'BillKarta';
  const parentCompany = b?.parentCompany?.trim() || 'Suyukt Technologies';

  return {
    appName,
    parentCompany,
    headerLogoUrl: b?.headerLogoUrl?.trim() || '',
    splashLogoUrl: b?.splashLogoUrl?.trim() || '',
    watermarkText: b?.watermarkText?.trim() || appName.toUpperCase(),
    footerText:
      b?.invoiceFooterText?.trim() || `Powered by ${appName} • by ${parentCompany}`,
    signature: `${appName} • by ${parentCompany}`,
    supportEmail: b?.supportEmail?.trim() || '',
    supportPhone: b?.supportPhone?.trim() || '',
    supportWhatsApp: b?.supportWhatsApp?.trim() || '',
    websiteUrl: b?.websiteUrl?.trim() || '',
  };
}
