import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react-native';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../../../core/theme';
import type {
  BillingReadinessResult,
  SetupTargetScreen,
} from '../utils/billingReadiness';

type BillingReadinessModalProps = {
  visible: boolean;
  readiness: BillingReadinessResult;
  onClose: () => void;
  onSetupNow: (screen: SetupTargetScreen) => void;
  onContinueAnyway?: () => void;
};

export function BillingReadinessModal({
  visible,
  readiness,
  onClose,
  onSetupNow,
  onContinueAnyway,
}: BillingReadinessModalProps) {
  const isBlocking = !readiness.canCreateInvoice;
  const primaryTarget: SetupTargetScreen =
    readiness.missingMandatory[0]?.targetScreen ||
    readiness.missingRecommended[0]?.targetScreen ||
    'BusinessSettings';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          {/* Top Header */}
          <View style={styles.headerRow}>
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: isBlocking ? '#FEF2F2' : '#FFFBEB',
                  borderColor: isBlocking ? '#FECACA' : '#FDE68A',
                },
              ]}
            >
              {isBlocking ? (
                <ShieldAlert size={22} color="#DC2626" strokeWidth={2.2} />
              ) : (
                <Sparkles size={22} color="#D97706" strokeWidth={2.2} />
              )}
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              hitSlop={8}
            >
              <X size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            {isBlocking
              ? 'Complete Billing Details First'
              : 'Make Your Invoice Look Complete'}
          </Text>
          <Text style={styles.subtitle}>
            {isBlocking
              ? 'Some mandatory business details are missing. Add them once so every invoice goes out with complete professional info.'
              : 'Your mandatory details are ready, but adding these optional items makes your PDF invoice look more professional.'}
          </Text>

          {/* Mandatory Missing List */}
          {readiness.missingMandatory.length > 0 ? (
            <View style={styles.sectionBoxRed}>
              <Text style={styles.sectionLabelRed}>REQUIRED FOR INVOICE</Text>
              {readiness.missingMandatory.map((item) => (
                <View key={item.key} style={styles.bulletRow}>
                  <AlertTriangle size={14} color="#DC2626" />
                  <Text style={styles.bulletTextRed}>{item.label}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Recommended Missing List */}
          {readiness.missingRecommended.length > 0 ? (
            <View style={styles.sectionBoxAmber}>
              <Text style={styles.sectionLabelAmber}>RECOMMENDED</Text>
              {readiness.missingRecommended.map((item) => (
                <View key={item.key} style={styles.bulletRow}>
                  <Sparkles size={13} color="#D97706" />
                  <Text style={styles.bulletTextAmber}>{item.label}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Actions */}
          <View style={styles.actionsCol}>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              onPress={() => onSetupNow(primaryTarget)}
            >
              <Text style={styles.primaryBtnText}>Complete Setup Now</Text>
              <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>

            {!isBlocking && onContinueAnyway ? (
              <TouchableOpacity
                style={styles.secondaryBtn}
                activeOpacity={0.8}
                onPress={onContinueAnyway}
              >
                <Text style={styles.secondaryBtnText}>
                  Create Invoice Anyway
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.75}
                onPress={onClose}
              >
                <Text style={styles.cancelBtnText}>Not Now</Text>
              </TouchableOpacity>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
    marginTop: 14,
  },
  subtitle: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    marginTop: 6,
  },
  sectionBoxRed: {
    marginTop: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radius.md,
    padding: 12,
    gap: 7,
  },
  sectionLabelRed: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.6,
    color: '#B91C1C',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bulletTextRed: {
    fontSize: 13,
    fontWeight: fontWeight.semibold,
    color: '#991B1B',
    flex: 1,
  },
  sectionBoxAmber: {
    marginTop: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.md,
    padding: 12,
    gap: 7,
  },
  sectionLabelAmber: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.6,
    color: '#B45309',
  },
  bulletTextAmber: {
    fontSize: 13,
    fontWeight: fontWeight.medium,
    color: '#92400E',
    flex: 1,
  },
  actionsCol: {
    marginTop: 18,
    gap: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  primaryBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: '#F1F5F9',
  },
  secondaryBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: '#334155',
  },
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  cancelBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: '#64748B',
  },
});
