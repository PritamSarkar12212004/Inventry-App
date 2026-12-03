import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api';

export type AnnouncementType = 'INFO' | 'SUCCESS' | 'WARNING' | 'PROMO';

export interface Announcement {
  id: string;
  title: string;
  message: string;
  type: AnnouncementType;
  publishedAt?: string;
}

export const ANNOUNCEMENTS_KEY = ['announcements'] as const;

async function fetchAnnouncements(): Promise<Announcement[]> {
  const { data } = await apiClient.get<{ data: Announcement[] }>(
    '/announcements',
  );
  return data.data ?? [];
}

export function useAnnouncements(enabled = true) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && enabled) {
        queryClient.invalidateQueries({ queryKey: ANNOUNCEMENTS_KEY });
      }
    });
    return () => sub.remove();
  }, [queryClient, enabled]);

  return useQuery({
    queryKey: ANNOUNCEMENTS_KEY,
    queryFn: fetchAnnouncements,
    enabled,
    staleTime: 30_000,
    refetchInterval: enabled ? 60_000 : false,
    retry: 1,
  });
}
