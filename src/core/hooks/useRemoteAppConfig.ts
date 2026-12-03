import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api';

export interface RemoteAppConfig {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  minSupportedVersion: string;
  latestVersion: string;
  playStoreUrl?: string;
  demoReviewerEnabled?: boolean;
  demoReviewerPhone?: string;
  demoReviewerOtp?: string;
  branding?: {
    appName?: string;
    parentCompany?: string;
    splashLogoUrl?: string;
    headerLogoUrl?: string;
    watermarkLogoUrl?: string;
    watermarkText?: string;
    invoiceFooterText?: string;
    supportEmail?: string;
    supportPhone?: string;
    supportWhatsApp?: string;
    websiteUrl?: string;
  };
  featureFlags?: {
    enableWhatsAppReminders?: boolean;
    enableStaffAccess?: boolean;
    enableManufacturing?: boolean;
    enableNonGstBilling?: boolean;
    enableExcelExport?: boolean;
    enableSupportTickets?: boolean;
  };
  updatedAt?: string;
}

export const REMOTE_APP_CONFIG_KEY = ['remote', 'app-config'] as const;

async function fetchRemoteAppConfig(): Promise<RemoteAppConfig> {
  const { data } = await apiClient.get<{ data: RemoteAppConfig }>('/app-config');
  return data.data;
}

export function useRemoteAppConfig() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        queryClient.invalidateQueries({ queryKey: REMOTE_APP_CONFIG_KEY });
      }
    });
    return () => sub.remove();
  }, [queryClient]);

  return useQuery({
    queryKey: REMOTE_APP_CONFIG_KEY,
    queryFn: fetchRemoteAppConfig,
    staleTime: 30_000,
    refetchInterval: 45_000,
    retry: 1,
  });
}
