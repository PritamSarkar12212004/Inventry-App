import React from 'react';
import { Linking, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowUpCircle, Download } from 'lucide-react-native';
import { useRemoteAppConfig } from '../hooks/useRemoteAppConfig';
import { APP_VERSION, isVersionLower } from '../constants/appVersion';
import { colors, fontSize, fontWeight, radius, spacing } from '../theme';

const DEFAULT_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.suyukt.billkarta';

/**
 * Force-update gate driven entirely by remote config:
 * minSupportedVersion > installed APP_VERSION locks the app until the user
 * installs the new build from the Play Store.
 */
export function ForceUpdateOverlay() {
  const { data: config } = useRemoteAppConfig();

  const minimum = String(config?.minSupportedVersion || '').trim();
  const required = Boolean(minimum) && isVersionLower(APP_VERSION, minimum);

  if (!required) return null;

  const storeUrl =
    config?.playStoreUrl?.trim() || DEFAULT_PLAY_STORE_URL;

  return (
    <Modal visible transparent={false} animationType="fade" statusBarTranslucent>
      <View style={styles.root}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <ArrowUpCircle size={34} color={colors.primary} />
          </View>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>UPDATE REQUIRED</Text>
          </View>

          <Text style={styles.title}>Please Update BillKarta</Text>
          <Text style={styles.message}>
            This version ({APP_VERSION}) is no longer supported. Install the
            latest version ({config?.latestVersion || minimum}) to keep using
            your business safely.
          </Text>

          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={() => {
              void Linking.openURL(storeUrl);
            }}
          >
            <Download size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Open Play Store</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            After installing, reopen the app to continue.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  badge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    marginBottom: spacing.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: '#1D4ED8',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  message: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.xs + 2,
  },
  primaryBtn: {
    marginTop: spacing.lg,
    width: '100%',
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  hint: {
    marginTop: spacing.md,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
