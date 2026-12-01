import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  BarChart3,
  ClipboardCheck,
  Factory,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react-native';
import { IosLoader } from '../../../core/components/IosLoader';
import { popup } from '../../../core/store/popupStore';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../../../core/theme';
import {
  useBusinessSettings,
  useUpdateBusinessSettings,
} from '../hooks';
import type { EnabledModulesSettings } from '../types';

type ModuleKey = keyof EnabledModulesSettings;

const MODULE_ITEMS: Array<{
  key: ModuleKey;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
}> = [
  {
    key: 'manufacturing',
    title: 'Manufacturing & Production',
    subtitle: 'Production orders, raw material consumption & batch output',
    icon: Factory,
  },
  {
    key: 'manpowerExpenses',
    title: 'Manpower Expenses',
    subtitle: 'Contract, salary & daily wage factory labour tracking',
    icon: Users,
  },
  {
    key: 'suppliers',
    title: 'Suppliers & Purchases',
    subtitle: 'Suppliers tab, purchase receipts & supplier payables',
    icon: Truck,
  },
  {
    key: 'returnsDamage',
    title: 'Returns & Damage',
    subtitle: 'Production wastage, damaged stock & customer returns',
    icon: AlertTriangle,
  },
  {
    key: 'grnDispatch',
    title: 'Receive Maal (GRN)',
    subtitle: 'Receive supplier goods against PO or quick stock entry',
    icon: ClipboardCheck,
  },
  {
    key: 'analytics',
    title: 'Analytics & Excel Reports',
    subtitle: 'Business charts, profit insights & Excel exports',
    icon: BarChart3,
  },
];

export function ManageModulesScreen() {
  const { data: settings, isLoading } = useBusinessSettings();
  const { mutate: updateSettings, isPending } = useUpdateBusinessSettings();

  if (isLoading && !settings) {
    return (
      <View style={styles.loaderWrap}>
        <IosLoader size={28} color={colors.primary} />
      </View>
    );
  }

  const enabledModules: Required<EnabledModulesSettings> = {
    manufacturing: settings?.enabledModules?.manufacturing !== false,
    manpowerExpenses: settings?.enabledModules?.manpowerExpenses !== false,
    suppliers: settings?.enabledModules?.suppliers !== false,
    returnsDamage: settings?.enabledModules?.returnsDamage !== false,
    grnDispatch: settings?.enabledModules?.grnDispatch !== false,
    analytics: settings?.enabledModules?.analytics !== false,
  };

  const planLabel =
    settings?.subscriptionPlan?.plan === 'PRO'
      ? 'PRO PLAN'
      : settings?.subscriptionPlan?.plan === 'FREE'
      ? 'FREE PLAN'
      : 'FREE LAUNCH OFFER';

  const handleToggle = (key: ModuleKey, nextVal: boolean) => {
    updateSettings(
      {
        enabledModules: {
          ...enabledModules,
          [key]: nextVal,
        },
      },
      {
        onError: () => {
          popup.error('Update Failed', 'Could not update module setting.');
        },
      },
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.planBanner}>
          <View style={styles.planIconWrap}>
            <Sparkles size={18} color={colors.primary} />
          </View>
          <View style={styles.planInfo}>
            <Text style={styles.planBadge}>{planLabel}</Text>
            <Text style={styles.planSubtitle}>
              All manufacturing & inventory modules are unlocked. Turn off any
              module you don't need to keep your app clean.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>APP MODULES</Text>
        <View style={styles.cardGroup}>
          {MODULE_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isEnabled = enabledModules[item.key];
            return (
              <React.Fragment key={item.key}>
                {idx > 0 ? <View style={styles.divider} /> : null}
                <View style={styles.row}>
                  <View
                    style={[
                      styles.iconBox,
                      !isEnabled && styles.iconBoxDisabled,
                    ]}
                  >
                    <Icon
                      size={19}
                      color={isEnabled ? colors.primary : colors.textMuted}
                    />
                  </View>
                  <View style={styles.rowInfo}>
                    <Text style={styles.rowTitle}>{item.title}</Text>
                    <Text style={styles.rowSubtitle}>{item.subtitle}</Text>
                  </View>
                  <Switch
                    value={isEnabled}
                    disabled={isPending}
                    onValueChange={(val) => handleToggle(item.key, val)}
                    trackColor={{
                      false: colors.border,
                      true: colors.primarySoft,
                    }}
                    thumbColor={isEnabled ? colors.primary : colors.textMuted}
                  />
                </View>
              </React.Fragment>
            );
          })}
        </View>

        <Text style={styles.helperNote}>
          Core features (Dashboard, Stock, Sales, Customers & General Expenses)
          always stay enabled.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: 40,
  },
  planBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  planIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planInfo: {
    flex: 1,
    gap: 3,
  },
  planBadge: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  planSubtitle: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: spacing.xs + 2,
    marginLeft: 2,
  },
  cardGroup: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginLeft: spacing.md + 40 + spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDisabled: {
    backgroundColor: colors.background,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  rowSubtitle: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  helperNote: {
    marginTop: spacing.md,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
});
