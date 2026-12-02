import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { FallbackProps } from 'react-error-boundary';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react-native';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../theme';

const ErrorFallback = ({ error, resetErrorBoundary }: FallbackProps) => {
  const [showDetails, setShowDetails] = useState(false);

  const errorMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : 'An unknown rendering error occurred.';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Layered Icon Badge */}
          <View style={styles.iconOuterRing}>
            <View style={styles.iconInnerRing}>
              <AlertTriangle size={28} color={colors.danger} strokeWidth={2.2} />
            </View>
          </View>

          <Text style={styles.title}>We Hit an Unexpected Snag</Text>
          <Text style={styles.subtitle}>
            An unexpected interruption occurred while loading this screen. Your
            business records remain completely safe and synced.
          </Text>

          {/* Data Safety Reassurance Pill */}
          <View style={styles.safePill}>
            <ShieldCheck size={15} color={colors.success} />
            <Text style={styles.safePillText}>
              All saved data is protected
            </Text>
          </View>

          {/* Primary Action */}
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={resetErrorBoundary}
          >
            <RotateCcw size={17} color={colors.textInverse} strokeWidth={2.2} />
            <Text style={styles.primaryBtnText}>Restore Workspace</Text>
          </TouchableOpacity>

          {/* Collapsible Technical Details */}
          <TouchableOpacity
            style={styles.detailsToggle}
            activeOpacity={0.7}
            onPress={() => setShowDetails((prev) => !prev)}
          >
            <Text style={styles.detailsToggleText}>
              {showDetails ? 'Hide technical details' : 'View technical details'}
            </Text>
            {showDetails ? (
              <ChevronUp size={15} color={colors.textMuted} />
            ) : (
              <ChevronDown size={15} color={colors.textMuted} />
            )}
          </TouchableOpacity>

          {showDetails ? (
            <View style={styles.detailsBox}>
              <Text style={styles.detailsCode} selectable>
                {errorMessage}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.footerNote}>
          If this issue persists, please restart the application or contact
          support.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ErrorFallback;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  iconOuterRing: {
    width: 78,
    height: 78,
    borderRadius: radius.full,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconInnerRing: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  safePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: colors.successBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    marginBottom: spacing.lg,
  },
  safePillText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.success,
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  primaryBtnText: {
    color: colors.textInverse,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.md,
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.md,
    paddingVertical: 6,
  },
  detailsToggleText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.textMuted,
  },
  detailsBox: {
    width: '100%',
    marginTop: spacing.xs,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  detailsCode: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  footerNote: {
    marginTop: spacing.lg,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
