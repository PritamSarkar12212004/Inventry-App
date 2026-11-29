import React, { useCallback, useLayoutEffect, useState } from 'react';
import {
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Building2,
  Calendar,
  FileText,
  Package,
  Phone,
  Share2,
  Truck,
} from 'lucide-react-native';
import { IosLoader } from '../../../core/components/IosLoader';
import { SkeletonBox } from '../../../core/components/SkeletonBox';
import type { RootStackParamList } from '../../../core/navigation/types';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../../../core/theme';
import { openPurchaseReceiptPdf } from '../../../core/util/openPurchaseReceiptPdf';
import { useBusinessSettings } from '../../settings/hooks';
import { useStockEntryDetail } from '../hooks';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'PurchaseReceiptDetail'
>;

function fmtMoney(val?: number): string {
  return `₹${Math.round(Number(val || 0)).toLocaleString('en-IN')}`;
}

function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtPurchaseType(category?: string | null): string {
  switch (category) {
    case 'RAW':
      return 'Raw Material';
    case 'READYMADE':
      return 'Readymade';
    case 'BOTH':
      return 'Raw & Readymade';
    default:
      return 'External Purchase';
  }
}

export function PurchaseReceiptDetailScreen({ route, navigation }: Props) {
  const { entryId, entryNumber } = route.params;
  const {
    data: entry,
    isLoading,
    isRefetching,
    refetch,
  } = useStockEntryDetail(entryId);
  const { data: business } = useBusinessSettings();
  const [isSharing, setIsSharing] = useState(false);

  const handleSharePdf = useCallback(async () => {
    if (isSharing) return;
    setIsSharing(true);
    try {
      await openPurchaseReceiptPdf({
        entryId,
        entryNumber: entry?.entryNumber || entryNumber,
        shareOnly: true,
      });
    } finally {
      setIsSharing(false);
    }
  }, [entry?.entryNumber, entryId, entryNumber, isSharing]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: entry?.entryNumber || entryNumber || 'Purchase Receipt',
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerShareBtn}
          onPress={handleSharePdf}
          disabled={isSharing}
          activeOpacity={0.75}
        >
          {isSharing ? (
            <IosLoader size={16} color={colors.primary} />
          ) : (
            <Share2 size={18} color={colors.primary} />
          )}
        </TouchableOpacity>
      ),
    });
  }, [entry?.entryNumber, entryNumber, handleSharePdf, isSharing, navigation]);

  if (isLoading && !entry) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.card}>
          <SkeletonBox width={120} height={12} />
          <SkeletonBox width={160} height={26} style={styles.mt8} />
          <SkeletonBox width="70%" height={12} style={styles.mt8} />
        </View>
        <View style={styles.card}>
          <SkeletonBox width={110} height={12} />
          <SkeletonBox width="60%" height={16} style={styles.mt8} />
          <SkeletonBox width="45%" height={12} style={styles.mt6} />
        </View>
        <View style={styles.card}>
          <SkeletonBox width={130} height={12} />
          <SkeletonBox width="100%" height={40} style={styles.mt8} />
          <SkeletonBox width="100%" height={40} style={styles.mt8} />
        </View>
      </ScrollView>
    );
  }

  if (!entry) {
    return (
      <View style={styles.emptyWrap}>
        <FileText size={32} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>Receipt not found</Text>
      </View>
    );
  }

  const totalAmount = Number(entry.totalPurchaseCost ?? entry.totalAmount ?? 0);
  const transportCost = Number(entry.transportCost || 0);
  const otherCost = Number(entry.otherCost || 0);
  const materialCost = Math.max(0, totalAmount - transportCost - otherCost);
  const items = Array.isArray(entry.items) ? entry.items : [];
  const totalQty = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {/* 1. Receipt Hero Header Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.receiptBadge}>
              <FileText size={13} color={colors.primary} />
              <Text style={styles.receiptBadgeText}>PURCHASE RECEIPT</Text>
            </View>
            <View style={styles.typePill}>
              <Text style={styles.typePillText}>
                {fmtPurchaseType(entry.purchaseCategory)}
              </Text>
            </View>
          </View>

          <Text style={styles.heroAmount}>{fmtMoney(totalAmount)}</Text>

          <View style={styles.heroMetaRow}>
            <Text style={styles.heroEntryNo}>{entry.entryNumber}</Text>
            <View style={styles.dateRow}>
              <Calendar size={12} color={colors.textSecondary} />
              <Text style={styles.heroDate}>
                {formatDateTime(entry.entryDate)}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Supplier Details Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Truck size={15} color={colors.primary} />
            <Text style={styles.cardHeading}>SUPPLIER DETAILS</Text>
          </View>

          <Text style={styles.supplierName}>
            {entry.supplierName || 'External Supplier'}
          </Text>

          {entry.supplierPhone ? (
            <TouchableOpacity
              style={styles.phoneChip}
              onPress={() => Linking.openURL(`tel:${entry.supplierPhone}`)}
              activeOpacity={0.75}
            >
              <Phone size={13} color={colors.primary} />
              <Text style={styles.phoneChipText}>+91 {entry.supplierPhone}</Text>
            </TouchableOpacity>
          ) : null}

          {entry.supplierGstin ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>GSTIN</Text>
              <Text style={styles.infoValue}>{entry.supplierGstin}</Text>
            </View>
          ) : null}

          {business?.businessName ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Received By</Text>
              <View style={styles.businessInline}>
                <Building2 size={12} color={colors.textSecondary} />
                <Text style={styles.infoValue}>{business.businessName}</Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* 3. Items Received Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderBetween}>
            <View style={styles.cardHeaderRow}>
              <Package size={15} color={colors.primary} />
              <Text style={styles.cardHeading}>ITEMS RECEIVED</Text>
            </View>
            <Text style={styles.itemCountPill}>
              {items.length} {items.length === 1 ? 'item' : 'items'} • {totalQty} pcs
            </Text>
          </View>

          <View style={styles.itemsList}>
            {items.map((it, idx) => (
              <View
                key={`${it.product}-${idx}`}
                style={[styles.itemRow, idx > 0 && styles.itemRowBorder]}
              >
                <View style={styles.itemIndexBox}>
                  <Text style={styles.itemIndexText}>{idx + 1}</Text>
                </View>
                <View style={styles.itemMeta}>
                  <Text style={styles.itemName}>{it.productName}</Text>
                  <Text style={styles.itemCode}>{it.productCode}</Text>
                </View>
                <View style={styles.qtyBadge}>
                  <Text style={styles.qtyBadgeText}>+{it.quantity} pcs</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* 4. Cost Summary Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>COST SUMMARY</Text>

          <View style={styles.summaryRows}>
            {entry.rawData ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  Raw Material ({entry.rawData.totalUnits} ×{' '}
                  {fmtMoney(entry.rawData.unitCost)})
                </Text>
                <Text style={styles.summaryVal}>
                  {fmtMoney(entry.rawData.productCost)}
                </Text>
              </View>
            ) : null}
            {entry.readymadeData ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  Readymade ({entry.readymadeData.totalUnits} ×{' '}
                  {fmtMoney(entry.readymadeData.unitCost)})
                </Text>
                <Text style={styles.summaryVal}>
                  {fmtMoney(entry.readymadeData.productCost)}
                </Text>
              </View>
            ) : null}

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Material Cost</Text>
              <Text style={styles.summaryVal}>{fmtMoney(materialCost)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Transport Cost</Text>
              <Text style={styles.summaryVal}>{fmtMoney(transportCost)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Other Charges</Text>
              <Text style={styles.summaryVal}>{fmtMoney(otherCost)}</Text>
            </View>

            <View style={styles.totalDivider} />

            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total Bill Amount</Text>
              <Text style={styles.totalVal}>{fmtMoney(totalAmount)}</Text>
            </View>
          </View>
        </View>

        {/* 5. Remarks & Metadata */}
        {entry.remarks || entry.createdBy?.name ? (
          <View style={styles.card}>
            <Text style={styles.cardHeading}>NOTES & DETAILS</Text>
            {entry.remarks ? (
              <Text style={styles.remarksText}>{entry.remarks}</Text>
            ) : null}
            {entry.createdBy?.name ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Recorded By</Text>
                <Text style={styles.infoValue}>{entry.createdBy.name}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
    gap: 12,
  },
  headerShareBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  receiptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  receiptBadgeText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  typePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    color: '#334155',
  },
  heroAmount: {
    fontSize: 28,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
    marginTop: 12,
    fontVariant: ['tabular-nums'],
  },
  heroMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  heroEntryNo: {
    fontSize: 13,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeading: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.6,
    color: '#64748B',
  },
  supplierName: {
    fontSize: 16,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
    marginTop: 8,
  },
  phoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  phoneChipText: {
    fontSize: 12,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  infoValue: {
    fontSize: 12,
    fontWeight: fontWeight.semibold,
    color: '#0F172A',
  },
  businessInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  itemCountPill: {
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    color: '#475569',
  },
  itemsList: {
    marginTop: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  itemRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  itemIndexBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIndexText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: '#475569',
  },
  itemMeta: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: fontWeight.semibold,
    color: '#0F172A',
  },
  itemCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  qtyBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  qtyBadgeText: {
    fontSize: 12,
    fontWeight: fontWeight.bold,
    color: '#059669',
  },
  summaryRows: {
    marginTop: 10,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    color: '#475569',
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: fontWeight.semibold,
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },
  totalDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
  totalVal: {
    fontSize: 16,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  remarksText: {
    fontSize: 13,
    color: '#334155',
    marginTop: 8,
    lineHeight: 19,
  },
});
