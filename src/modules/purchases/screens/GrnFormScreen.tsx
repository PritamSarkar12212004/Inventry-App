import React from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  ClipboardCheck,
  PackagePlus,
} from 'lucide-react-native';
import { apiGet, apiPost } from '../../../core/api';
import { IosLoader } from '../../../core/components/IosLoader';
import type { RootStackParamList } from '../../../core/navigation/types';
import { popup } from '../../../core/store/popupStore';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../../../core/theme';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type GrnListItem = {
  _id: string;
  grnNumber: string;
  supplierName?: string;
  receivedDate?: string;
  status: string;
  items?: Array<{ productName?: string; receivedQuantity?: number }>;
  createdAt: string;
};

export function GrnFormScreen() {
  const navigation = useNavigation<NavProp>();

  const {
    data: grnList = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['purchases', 'grn'],
    queryFn: async () => {
      const res = await apiGet<{
        success: boolean;
        data: { items?: GrnListItem[] };
      }>('/grn', { limit: 50 });
      return res.data?.items ?? [];
    },
  });

  const handleConfirmGrn = async (id: string) => {
    try {
      await apiPost(`/grn/${id}/confirm`, {});
      popup.success('GRN Confirmed', 'Stock updated from received goods.');
      refetch();
    } catch (err: any) {
      popup.error(
        'Confirm Failed',
        err?.response?.data?.message || 'Could not confirm GRN.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      {/* Quick Direct Stock Entry Card */}
      <View style={styles.topCardWrap}>
        <TouchableOpacity
          style={styles.quickCard}
          activeOpacity={0.82}
          onPress={() => navigation.navigate('StockEntryForm')}
        >
          <View style={styles.quickIcon}>
            <PackagePlus size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.quickTitle}>Receive Stock Directly</Text>
            <Text style={styles.quickSub}>
              Record incoming raw material or readymade purchase stock right now
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionLabel}>GOODS RECEIVED NOTES (GRN)</Text>

      {isLoading ? (
        <View style={styles.center}>
          <IosLoader size={28} color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={grnList}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
            />
          }
          renderItem={({ item }) => {
            const isConfirmed = item.status === 'CONFIRMED';
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.docNum}>{item.grnNumber}</Text>
                    <Text style={styles.supplierName}>
                      {item.supplierName || 'Supplier Delivery'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.pill,
                      isConfirmed ? styles.pillSuccess : styles.pillWarn,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        { color: isConfirmed ? colors.success : colors.warning },
                      ]}
                    >
                      {item.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.metaText}>
                  {item.items?.length ?? 0} items •{' '}
                  {new Date(item.receivedDate || item.createdAt).toLocaleDateString(
                    'en-IN',
                  )}
                </Text>

                {!isConfirmed ? (
                  <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={() => handleConfirmGrn(item._id)}
                  >
                    <CheckCircle2 size={15} color={colors.surface} />
                    <Text style={styles.confirmBtnText}>
                      Confirm GRN & Add to Stock
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <ClipboardCheck size={30} color={colors.primary} />
              <Text style={styles.emptyTitle}>No GRN Records Yet</Text>
              <Text style={styles.emptySub}>
                Use "Receive Stock Directly" above to add incoming supplier maal
                instantly.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topCardWrap: { padding: spacing.lg, paddingBottom: spacing.sm },
  quickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
    ...shadows.card,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  quickSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textMuted,
    letterSpacing: 0.6,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 40,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
    ...shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  docNum: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  supplierName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  pillSuccess: { backgroundColor: colors.successBg },
  pillWarn: { backgroundColor: colors.warningBg },
  pillText: { fontSize: 11, fontWeight: fontWeight.bold },
  metaText: { fontSize: fontSize.xs, color: colors.textSecondary },
  confirmBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 9,
  },
  confirmBtnText: {
    color: colors.surface,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: spacing.xl,
    gap: spacing.xs,
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  emptySub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
});
