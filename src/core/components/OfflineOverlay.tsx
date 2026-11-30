import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw, Settings, WifiOff } from 'lucide-react-native';
import { networkStore, useNetworkStore } from '../store/networkStore';
import { colors, fontSize, fontWeight, radius, spacing } from '../theme';
import { IosLoader } from './IosLoader';

export function OfflineOverlay() {
  const { isOffline, isChecking } = useNetworkStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Initial silent check when app launches
  useEffect(() => {
    void networkStore.checkConnection(false);
  }, []);

  useEffect(() => {
    if (isOffline) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();

      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 1100,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1100,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
    fadeAnim.setValue(0);
    return undefined;
  }, [fadeAnim, isOffline, pulseAnim]);

  if (!isOffline) {
    return null;
  }

  const handleOpenSettings = async () => {
    try {
      if (Platform.OS === 'android') {
        await Linking.sendIntent('android.settings.WIRELESS_SETTINGS');
        return;
      }
      await Linking.openSettings();
    } catch {
      await Linking.openSettings().catch(() => {});
    }
  };

  return (
    <Animated.View
      style={[styles.overlay, { opacity: fadeAnim }]}
      pointerEvents="auto"
    >
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.centerContent}>
          {/* Animated Concentric Icon Badge */}
          <View style={styles.iconStage}>
            <Animated.View
              style={[
                styles.outerRing,
                { transform: [{ scale: pulseAnim }] },
              ]}
            />
            <View style={styles.innerCircle}>
              <WifiOff size={34} color={colors.danger} strokeWidth={2.1} />
            </View>
          </View>

          <View style={styles.statusChip}>
            <View style={styles.statusDot} />
            <Text style={styles.statusChipText}>You're Offline</Text>
          </View>

          <Text style={styles.title}>No Internet Connection</Text>
          <Text style={styles.subtitle}>
            Turn on Wi-Fi or mobile data to view live stock, invoices, and
            business reports.
          </Text>

          <View style={styles.actionsWrap}>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              disabled={isChecking}
              onPress={() => {
                void networkStore.checkConnection(true);
              }}
            >
              {isChecking ? (
                <IosLoader size={18} color="#FFFFFF" />
              ) : (
                <>
                  <RefreshCw size={17} color="#FFFFFF" strokeWidth={2.4} />
                  <Text style={styles.primaryBtnText}>Try Again</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              activeOpacity={0.8}
              onPress={handleOpenSettings}
            >
              <Settings size={17} color="#334155" strokeWidth={2.1} />
              <Text style={styles.secondaryBtnText}>Open Network Settings</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footerWrap}>
          <Text style={styles.footerText}>
            Waiting for internet… will reconnect automatically
          </Text>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
    zIndex: 9999,
    elevation: 99,
  },
  safe: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 26,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconStage: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  outerRing: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  innerCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 14,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.danger,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: fontWeight.bold,
    color: colors.danger,
  },
  title: {
    fontSize: 22,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 300,
  },
  actionsWrap: {
    width: '100%',
    gap: 12,
    marginTop: 28,
  },
  primaryBtn: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: '#334155',
  },
  footerWrap: {
    paddingBottom: spacing.md,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: fontWeight.medium,
  },
});
