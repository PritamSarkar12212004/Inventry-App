import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { getApiOrigin } from '../api';
import { secureStorage } from '../storage/secureStorage';
import { authStore } from '../store/authStore';
import { popup } from '../store/popupStore';

export function useRealtimeSync(isAuthenticated: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) return;

    let socket: Socket | null = null;
    let cancelled = false;

    const connect = async () => {
      const tokens = await secureStorage.getTokens();
      if (cancelled || !tokens?.accessToken) return;

      socket = io(getApiOrigin(), {
        transports: ['websocket', 'polling'],
        auth: { token: tokens.accessToken },
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 2000,
      });

      const invalidateBusinessData = () => {
        queryClient.invalidateQueries({ queryKey: ['inventory'] });
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        queryClient.invalidateQueries({ queryKey: ['financial'] });
      };

      socket.on('inventory:updated', invalidateBusinessData);
      socket.on('orders:updated', invalidateBusinessData);
      socket.on('sales:updated', invalidateBusinessData);
      socket.on('financial:updated', invalidateBusinessData);
      socket.on('invoice:created', invalidateBusinessData);
      socket.on('invoice:confirmed', invalidateBusinessData);
      socket.on('invoice:cancelled', invalidateBusinessData);
      socket.on('payment:recorded', invalidateBusinessData);
      socket.on('auth:role_updated', () => {
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
        invalidateBusinessData();
      });

      socket.on('staff:updated', () => {
        queryClient.invalidateQueries({ queryKey: ['auth', 'staff'] });
      });

      socket.on(
        'auth:force_logout',
        async (payload?: { reason?: string }) => {
          await Promise.all([
            secureStorage.clearTokens(),
            secureStorage.setProfileCompleted(false),
          ]);
          queryClient.clear();
          authStore.logout();
          popup.error(
            'Access Revoked',
            payload?.reason ||
              'Your access has been paused or removed by the business owner.',
          );
        },
      );
    };

    connect();

    return () => {
      cancelled = true;
      if (socket) {
        socket.disconnect();
        socket = null;
      }
    };
  }, [isAuthenticated, queryClient]);
}
