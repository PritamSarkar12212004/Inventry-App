import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import { API_ORIGIN, getApiOrigin, registerNetworkHooks } from '../api/client';
import { queryClient } from '../util/queryClient';

type NetworkState = {
  isOffline: boolean;
  isChecking: boolean;
};

let state: NetworkState = {
  isOffline: false,
  isChecking: false,
};

const listeners = new Set<() => void>();
let pollTimer: ReturnType<typeof setInterval> | null = null;
let inFlightCheck: Promise<boolean> | null = null;

function emit() {
  listeners.forEach((l) => l());
}

function setState(patch: Partial<NetworkState>) {
  const next = { ...state, ...patch };
  if (
    next.isOffline === state.isOffline &&
    next.isChecking === state.isChecking
  ) {
    return;
  }
  const wasOffline = state.isOffline;
  state = next;
  emit();

  if (wasOffline !== next.isOffline) {
    onlineManager.setOnline(!next.isOffline);
    if (!next.isOffline) {
      stopPolling();
      void queryClient.refetchQueries({ type: 'active' });
    } else {
      startPolling();
    }
  }
}

async function pingUrl(url: string, timeoutMs = 4000): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    });
    return res.status > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function checkReachability(): Promise<boolean> {
  const origin = getApiOrigin().replace(/\/+$/, '');
  const ok = await pingUrl(`${origin}/health`, 4000);
  if (ok) return true;

  if (Platform.OS === 'android' && API_ORIGIN.includes('localhost')) {
    const fallback = origin.includes('10.0.2.2')
      ? 'http://localhost:3000'
      : 'http://10.0.2.2:3000';
    return pingUrl(`${fallback}/health`, 3000);
  }
  return false;
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(() => {
    void networkStore.checkConnection(false);
  }, 3500);
}

function stopPolling() {
  if (!pollTimer) return;
  clearInterval(pollTimer);
  pollTimer = null;
}

export const networkStore = {
  getState: () => state,

  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  markOnline: () => {
    if (state.isOffline) {
      setState({ isOffline: false, isChecking: false });
    }
  },

  verifyAfterNetworkError: () => {
    if (state.isOffline || inFlightCheck) return;
    void networkStore.checkConnection(false);
  },

  checkConnection: async (showSpinner = true): Promise<boolean> => {
    if (inFlightCheck) return inFlightCheck;
    if (showSpinner) {
      setState({ isChecking: true });
    }

    inFlightCheck = checkReachability()
      .then((online) => {
        setState({ isOffline: !online, isChecking: false });
        return online;
      })
      .finally(() => {
        inFlightCheck = null;
      });

    return inFlightCheck;
  },
};

// Wire Axios response/network-error hooks without circular imports
registerNetworkHooks({
  onOnline: () => networkStore.markOnline(),
  onNetworkError: () => networkStore.verifyAfterNetworkError(),
});

// Re-check immediately when returning from Wi-Fi / Mobile Data Settings
AppState.addEventListener('change', (nextAppState) => {
  if (nextAppState === 'active') {
    void networkStore.checkConnection(false);
  }
});

export function useNetworkStore() {
  return useSyncExternalStore(networkStore.subscribe, networkStore.getState);
}
