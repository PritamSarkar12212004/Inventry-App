import React from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Mail, Phone, RefreshCw, Wrench } from 'lucide-react-native';
import { colors, fontSize, fontWeight, radius, spacing } from '../theme';
import { useRemoteAppConfig } from '../hooks/useRemoteAppConfig';
import { useBranding } from '../hooks/useBranding';

export function MaintenanceOverlay() {
  const { data: config, isFetching, refetch } = useRemoteAppConfig();
  const brand = useBranding();
  const visible = Boolean(config?.maintenanceMode);

  if (!visible) return null;

  const message =
    config?.maintenanceMessage?.trim() ||
    'BillKarta is undergoing scheduled maintenance. We will be back shortly.';
  const supportEmail = config?.branding?.supportEmail?.trim();
  const supportPhone = config?.branding?.supportPhone?.trim();

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        // Intentionally non-dismissible while Global Maintenance Mode is ON
      }}
    >
      <View style={styles.root}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Wrench size={34} color={colors.primary} />
          </View>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>SCHEDULED MAINTENANCE</Text>
          </View>

          <Text style={styles.title}>We&apos;ll Be Right Back</Text>
          <Text style={styles.message}>{message}</Text>

          <TouchableOpacity
            style={styles.retryBtn}
            activeOpacity={0.8}
            disabled={isFetching}
            onPress={() => {
              void refetch();
            }}
          >
            {isFetching ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <RefreshCw size={16} color="#FFFFFF" />
            )}
            <Text style={styles.retryBtnText}>
              {isFetching ? 'Checking Status...' : 'Check Status Again'}
            </Text>
          </TouchableOpacity>

          {(supportEmail || supportPhone) && (
            <View style={styles.supportRow}>
              {supportEmail ? (
                <TouchableOpacity
                  style={styles.supportChip}
                  onPress={() => {
                    void Linking.openURL(`mailto:${supportEmail}`);
                  }}
                >
                  <Mail size={14} color={colors.primary} />
                  <Text style={styles.supportChipText}>{supportEmail}</Text>
                </TouchableOpacity>
              ) : null}
              {supportPhone ? (
                <TouchableOpacity
                  style={styles.supportChip}
                  onPress={() => {
                    void Linking.openURL(`tel:${supportPhone}`);
                  }}
                >
                  <Phone size={14} color={colors.primary} />
                  <Text style={styles.supportChipText}>{supportPhone}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>

        <Text style={styles.footer}>{brand.signature}</Text>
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
    elevation: 4,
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
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    marginBottom: spacing.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: '#B45309',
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
  retryBtn: {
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
  retryBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  supportRow: {
    marginTop: spacing.md,
    width: '100%',
    gap: 8,
  },
  supportChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: '#F1F5F9',
  },
  supportChipText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  footer: {
    position: 'absolute',
    bottom: 28,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    fontWeight: fontWeight.semibold,
  },
});
