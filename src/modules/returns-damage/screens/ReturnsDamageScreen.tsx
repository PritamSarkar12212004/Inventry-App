import React, { useState } from 'react';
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
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  RotateCcw,
} from 'lucide-react-native';
import { IosConfirmModal } from '../../../core/components/IosConfirmModal';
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
import {
  useApproveDamageReport,
  useDamageReports,
  useSalesReturns,
} from '../hooks';
import type { DamageReportItem, SalesReturnItem } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const formatCurrency = (val?: number) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (iso?: string) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const humanize = (val?: string) =>
  (val || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function ReturnsDamageScreen() {
  const navigation = useNavigation<NavProp>();
  const [activeTab, setActiveTab] = useState<'DAMAGE' | 'RETURNS'>('DAMAGE');
  const [approveTarget, setApproveTarget] = useState<DamageReportItem | null>(
    null,
  );

  const {
    data: damageReports = [],
    isLoading: loadingDamage,
    isRefetching: refetchingDamage,
    refetch: refetchDamage,
  } = useDamageReports();

  const {
    data: salesReturns = [],
    isLoading: loadingReturns,
    isRefetching: refetchingReturns,
    refetch: refetchReturns,
  } = useSalesReturns();

  const { mutate: approveDamage, isPending: isApproving } =
    useApproveDamageReport();

  const handleConfirmApprove = () => {
    if (!approveTarget) return;
    approveDamage(approveTarget._id, {
      onSuccess: () => {
        setApproveTarget(null);
        popup.success('Approved', 'Damage report approved and stock updated.');
      },
      onError: (err: any) => {
        setApproveTarget(null);
        popup.error(
          'Approval Failed',
          err?.response?.data?.message || 'Could not approve damage report.',
        );
      },
    });
  };

  const renderDamageCard = ({ item }: { item: DamageReportItem }) => {
    const isApproved = item.status === 'APPROVED';
    const firstItem = item.items?.[0];
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.docNum}>{item.reportNumber}</Text>
            <Text style={styles.cardTitle}>
              {humanize(item.damageType)}
            </Text>
          </View>
          <View
            style={[
              styles.pill,
              isApproved ? styles.pillSuccess : styles.pillWarning,
            ]}
          >
            {isApproved ? (
              <CheckCircle2 size={12} color={colors.success} />
            ) : (
              <Clock size={12} color={colors.warning} />
            )}
            <Text
              style={[
                styles.pillText,
                { color: isApproved ? colors.success : colors.warning },
              ]}
            >
              {isApproved ? 'Approved' : 'Reported'}
            </Text>
          </View>
        </View>

        <Text style={styles.itemLine} numberOfLines={2}>
          {firstItem
            ? `${firstItem.productName} (${firstItem.quantity} ${firstItem.unit || 'PCS'})${item.items.length > 1 ? ` +${item.items.length - 1} more` : ''}`
            : `${item.totalQuantity} units`}
        </Text>

        <View style={styles.footerRow}>
          <Text style={styles.metaText}>{formatDate(item.reportDate || item.createdAt)}</Text>
          <Text style={styles.lossText}>
            Loss: {formatCurrency(item.totalLossValue)}
          </Text>
        </View>

        {!isApproved ? (
          <TouchableOpacity
            style={styles.approveBtn}
            onPress={() => setApproveTarget(item)}
            disabled={isApproving}
          >
            <CheckCircle2 size={15} color={colors.surface} />
            <Text style={styles.approveBtnText}>Approve & Update Stock</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const renderReturnCard = ({ item }: { item: SalesReturnItem }) => (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.docNum}>{item.returnNumber}</Text>
          <Text style={styles.cardTitle}>
            {item.customerName || 'Customer Return'}
          </Text>
        </View>
        <View style={[styles.pill, styles.pillInfo]}>
          <Text style={[styles.pillText, { color: colors.primary }]}>
            {humanize(item.status)}
          </Text>
        </View>
      </View>
      <View style={styles.footerRow}>
        <Text style={styles.metaText}>
          {formatDate(item.returnDate || item.createdAt)} • {item.items?.length ?? 0} items
        </Text>
        <Text style={styles.lossText}>
          {formatCurrency(item.totalReturnValue)}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'DAMAGE' && styles.tabBtnActive]}
          onPress={() => setActiveTab('DAMAGE')}
        >
          <AlertTriangle
            size={15}
            color={activeTab === 'DAMAGE' ? colors.surface : colors.textSecondary}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'DAMAGE' && styles.tabTextActive,
            ]}
          >
            Damage & Wastage ({damageReports.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabBtn,
            activeTab === 'RETURNS' && styles.tabBtnActive,
          ]}
          onPress={() => setActiveTab('RETURNS')}
        >
          <RotateCcw
            size={15}
            color={
              activeTab === 'RETURNS' ? colors.surface : colors.textSecondary
            }
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'RETURNS' && styles.tabTextActive,
            ]}
          >
            Sales Returns ({salesReturns.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'DAMAGE' ? (
        loadingDamage ? (
          <View style={styles.center}>
            <IosLoader size={28} color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={damageReports}
            keyExtractor={(item) => item._id}
            renderItem={renderDamageCard}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refetchingDamage}
                onRefresh={() => {
                  refetchDamage();
                }}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <AlertTriangle size={30} color={colors.warning} />
                <Text style={styles.emptyTitle}>No Damage or Wastage Reports</Text>
                <Text style={styles.emptySub}>
                  Track raw material wastage, production rejection, or transport
                  damage accurately.
                </Text>
              </View>
            }
          />
        )
      ) : loadingReturns ? (
        <View style={styles.center}>
          <IosLoader size={28} color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={salesReturns}
          keyExtractor={(item) => item._id}
          renderItem={renderReturnCard}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refetchingReturns}
              onRefresh={() => {
                refetchReturns();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <RotateCcw size={30} color={colors.primary} />
              <Text style={styles.emptyTitle}>No Sales Returns Yet</Text>
              <Text style={styles.emptySub}>
                Customer returned goods and credit notes will appear here.
              </Text>
            </View>
          }
        />
      )}

      {activeTab === 'DAMAGE' ? (
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('DamageForm')}
        >
          <Plus size={18} color={colors.surface} />
          <Text style={styles.fabText}>Report Damage</Text>
        </TouchableOpacity>
      ) : null}

      <IosConfirmModal
        visible={Boolean(approveTarget)}
        title="Approve Damage Report?"
        message={`Approving ${approveTarget?.reportNumber ?? ''} will update inventory stock immediately.`}
        confirmText="Approve"
        onCancel={() => setApproveTarget(null)}
        onConfirm={handleConfirmApprove}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
  },
  tabTextActive: { color: colors.surface },
  list: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 96,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs + 2,
    ...shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  docNum: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  cardTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  pillSuccess: { backgroundColor: colors.successBg },
  pillWarning: { backgroundColor: colors.warningBg },
  pillInfo: { backgroundColor: colors.primarySoft },
  pillText: { fontSize: 11, fontWeight: fontWeight.bold },
  itemLine: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  metaText: { fontSize: fontSize.xs, color: colors.textMuted },
  lossText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.danger,
  },
  approveBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 9,
  },
  approveBtnText: {
    color: colors.surface,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 64,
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
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    borderRadius: radius.full,
    ...shadows.card,
  },
  fabText: {
    color: colors.surface,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
});
