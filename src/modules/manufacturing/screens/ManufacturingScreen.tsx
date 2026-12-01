import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckCircle2,
  Clock,
  Factory,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { IosConfirmModal } from '../../../core/components/IosConfirmModal';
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
import { useInventoryList } from '../../inventory';
import type { InventoryItem } from '../../inventory/types';
import {
  useCompleteProductionOrder,
  useCreateProductionOrder,
  useProductionOrders,
} from '../hooks';
import type { ProductionOrderItem } from '../types';

type FilterStatus = 'ALL' | 'IN_PROGRESS' | 'COMPLETED';

type RawMaterialDraft = {
  productId: string;
  productName: string;
  unit: string;
  available: number;
  plannedQuantity: string;
  wastageQuantity: string;
};

const formatCurrency = (val?: number) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export function ManufacturingScreen() {
  const [filter, setFilter] = useState<FilterStatus>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [completeTarget, setCompleteTarget] =
    useState<ProductionOrderItem | null>(null);

  // Form state
  const [pickerMode, setPickerMode] = useState<'FINISHED' | 'RAW' | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [finishedProduct, setFinishedProduct] = useState<InventoryItem | null>(
    null,
  );
  const [plannedQty, setPlannedQty] = useState('');
  const [rawMaterials, setRawMaterials] = useState<RawMaterialDraft[]>([]);
  const [labourCost, setLabourCost] = useState('');
  const [packagingCost, setPackagingCost] = useState('');
  const [overheadCost, setOverheadCost] = useState('');
  const [notes, setNotes] = useState('');
  const [completeImmediately, setCompleteImmediately] = useState(true);

  const {
    data: orders = [],
    isLoading,
    isRefetching,
    refetch,
  } = useProductionOrders(filter);
  const { data: inventoryItems = [] } = useInventoryList({ limit: 200 });
  const { mutate: createOrder, isPending: isCreating } =
    useCreateProductionOrder();
  const { mutate: completeOrder, isPending: isCompleting } =
    useCompleteProductionOrder();

  const stats = useMemo(() => {
    let inProgress = 0;
    let completed = 0;
    for (const o of orders) {
      if (o.status === 'COMPLETED') completed += 1;
      else if (o.status === 'IN_PROGRESS' || o.status === 'PLANNED')
        inProgress += 1;
    }
    return { total: orders.length, inProgress, completed };
  }, [orders]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return inventoryItems;
    return inventoryItems.filter(
      (p) =>
        p.productName.toLowerCase().includes(q) ||
        p.productCode.toLowerCase().includes(q),
    );
  }, [inventoryItems, productSearch]);

  const resetForm = () => {
    setFinishedProduct(null);
    setPlannedQty('');
    setRawMaterials([]);
    setLabourCost('');
    setPackagingCost('');
    setOverheadCost('');
    setNotes('');
    setCompleteImmediately(true);
    setProductSearch('');
    setPickerMode(null);
  };

  const handleSelectProduct = (item: InventoryItem) => {
    if (pickerMode === 'FINISHED') {
      setFinishedProduct(item);
    } else if (pickerMode === 'RAW') {
      if (rawMaterials.some((r) => r.productId === item.productId)) {
        popup.info('Already Added', `${item.productName} is already in the list.`);
      } else {
        setRawMaterials((prev) => [
          ...prev,
          {
            productId: item.productId,
            productName: item.productName,
            unit: item.unit || 'PCS',
            available: item.availableQuantity ?? item.currentStock ?? 0,
            plannedQuantity: '',
            wastageQuantity: '0',
          },
        ]);
      }
    }
    setPickerMode(null);
    setProductSearch('');
  };

  const handleSubmit = () => {
    if (!finishedProduct) {
      popup.error('Select Product', 'Please choose a finished product.');
      return;
    }
    const qtyNum = Number(plannedQty);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      popup.error('Invalid Quantity', 'Enter a valid planned output quantity.');
      return;
    }

    const parsedRaw = [];
    for (const rm of rawMaterials) {
      const rmQty = Number(rm.plannedQuantity);
      if (!Number.isFinite(rmQty) || rmQty <= 0) {
        popup.error(
          'Raw Material Quantity',
          `Enter valid quantity for ${rm.productName}.`,
        );
        return;
      }
      parsedRaw.push({
        productId: rm.productId,
        plannedQuantity: rmQty,
        wastageQuantity: Math.max(0, Number(rm.wastageQuantity) || 0),
      });
    }

    createOrder(
      {
        finishedProductId: finishedProduct.productId,
        plannedOutputQuantity: qtyNum,
        labourCost: Math.max(0, Number(labourCost) || 0),
        packagingCost: Math.max(0, Number(packagingCost) || 0),
        overheadCost: Math.max(0, Number(overheadCost) || 0),
        notes: notes.trim(),
        completeImmediately,
        rawMaterials: parsedRaw,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          resetForm();
          popup.success(
            'Production Saved',
            completeImmediately
              ? 'Batch completed and inventory stock updated.'
              : 'Production order created in progress.',
          );
        },
        onError: (err: any) => {
          const msg =
            err?.response?.data?.message ||
            err?.message ||
            'Could not create production order.';
          popup.error('Error', msg);
        },
      },
    );
  };

  const handleConfirmComplete = () => {
    if (!completeTarget) return;
    completeOrder(
      { id: completeTarget._id },
      {
        onSuccess: () => {
          setCompleteTarget(null);
          popup.success(
            'Batch Completed',
            'Raw materials deducted and finished stock added.',
          );
        },
        onError: (err: any) => {
          setCompleteTarget(null);
          const msg =
            err?.response?.data?.message ||
            err?.message ||
            'Could not complete production order.';
          popup.error('Completion Failed', msg);
        },
      },
    );
  };

  const renderOrderCard = ({ item }: { item: ProductionOrderItem }) => {
    const isCompleted = item.status === 'COMPLETED';
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.cardTitleWrap}>
            <Text style={styles.prodNumber}>{item.productionNumber}</Text>
            <Text style={styles.productName} numberOfLines={1}>
              {item.finishedProductName}
            </Text>
          </View>
          <View
            style={[
              styles.statusPill,
              isCompleted ? styles.statusCompleted : styles.statusInProgress,
            ]}
          >
            {isCompleted ? (
              <CheckCircle2 size={13} color={colors.success} />
            ) : (
              <Clock size={13} color={colors.warning} />
            )}
            <Text
              style={[
                styles.statusText,
                { color: isCompleted ? colors.success : colors.warning },
              ]}
            >
              {isCompleted ? 'Completed' : 'In Progress'}
            </Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Output Qty</Text>
            <Text style={styles.metricValue}>
              {isCompleted ? item.producedQuantity : item.plannedOutputQuantity}{' '}
              {item.unit}
            </Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Raw Items</Text>
            <Text style={styles.metricValue}>
              {item.rawMaterials?.length ?? 0}
            </Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Total Cost</Text>
            <Text style={styles.metricValue}>
              {formatCurrency(item.totalProductionCost)}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.metaText}>
            {item.batchNumber ? `Batch: ${item.batchNumber} • ` : ''}
            {formatDate(item.completedAt || item.createdAt)}
            {item.costPerUnit > 0
              ? ` • ${formatCurrency(item.costPerUnit)}/${item.unit}`
              : ''}
          </Text>
        </View>

        {!isCompleted ? (
          <TouchableOpacity
            style={styles.completeBtn}
            activeOpacity={0.8}
            onPress={() => setCompleteTarget(item)}
            disabled={isCompleting}
          >
            <CheckCircle2 size={16} color={colors.surface} />
            <Text style={styles.completeBtnText}>Complete & Update Stock</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      {/* Summary Strip */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNum}>{stats.total}</Text>
          <Text style={styles.summaryLabel}>Total Batches</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNum, { color: colors.warning }]}>
            {stats.inProgress}
          </Text>
          <Text style={styles.summaryLabel}>In Progress</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNum, { color: colors.success }]}>
            {stats.completed}
          </Text>
          <Text style={styles.summaryLabel}>Completed</Text>
        </View>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {(
          [
            { key: 'ALL', label: 'All' },
            { key: 'IN_PROGRESS', label: 'In Progress' },
            { key: 'COMPLETED', label: 'Completed' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFilter(tab.key)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  active && styles.filterPillTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <IosLoader size={28} color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          renderItem={renderOrderCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <Factory size={30} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Production Orders Yet</Text>
              <Text style={styles.emptySub}>
                Convert raw materials into finished goods and track batch cost
                automatically.
              </Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => setCreateOpen(true)}
      >
        <Plus size={20} color={colors.surface} />
        <Text style={styles.fabText}>New Production</Text>
      </TouchableOpacity>

      {/* Create Production Order Modal */}
      <Modal
        visible={createOpen}
        animationType="slide"
        onRequestClose={() => setCreateOpen(false)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Production Batch</Text>
            <TouchableOpacity
              onPress={() => {
                setCreateOpen(false);
                setPickerMode(null);
              }}
              style={styles.closeBtn}
            >
              <X size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {pickerMode ? (
            <View style={styles.pickerWrap}>
              <View style={styles.searchBox}>
                <Search size={16} color={colors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={
                    pickerMode === 'FINISHED'
                      ? 'Search finished product...'
                      : 'Search raw material...'
                  }
                  placeholderTextColor={colors.textMuted}
                  value={productSearch}
                  onChangeText={setProductSearch}
                  autoFocus
                />
                <TouchableOpacity onPress={() => setPickerMode(null)}>
                  <Text style={styles.cancelPickText}>Back</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={filteredProducts}
                keyExtractor={(item) => item.productId}
                contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.pickRow}
                    onPress={() => handleSelectProduct(item)}
                  >
                    <View style={styles.pickIcon}>
                      <Package size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pickName}>{item.productName}</Text>
                      <Text style={styles.pickMeta}>
                        {item.productCode} • Stock: {item.currentStock}{' '}
                        {item.unit}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.formScroll}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Finished Product *</Text>
              <TouchableOpacity
                style={styles.selectorBtn}
                onPress={() => setPickerMode('FINISHED')}
              >
                <Text
                  style={[
                    styles.selectorText,
                    !finishedProduct && { color: colors.textMuted },
                  ]}
                >
                  {finishedProduct
                    ? `${finishedProduct.productName} (${finishedProduct.unit})`
                    : 'Tap to select finished product'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.fieldLabel}>Planned Output Quantity *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 100"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={plannedQty}
                onChangeText={setPlannedQty}
              />

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.fieldLabel}>Raw Materials (Optional)</Text>
                <TouchableOpacity
                  style={styles.addChip}
                  onPress={() => setPickerMode('RAW')}
                >
                  <Plus size={14} color={colors.primary} />
                  <Text style={styles.addChipText}>Add Material</Text>
                </TouchableOpacity>
              </View>

              {rawMaterials.map((rm, idx) => (
                <View key={rm.productId} style={styles.rawCard}>
                  <View style={styles.rawHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rawTitle}>{rm.productName}</Text>
                      <Text style={styles.rawMeta}>
                        Available: {rm.available} {rm.unit}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() =>
                        setRawMaterials((prev) =>
                          prev.filter((r) => r.productId !== rm.productId),
                        )
                      }
                    >
                      <Trash2 size={16} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.rawInputsRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Qty ({rm.unit})</Text>
                      <TextInput
                        style={styles.miniInput}
                        placeholder="0"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="numeric"
                        value={rm.plannedQuantity}
                        onChangeText={(val) =>
                          setRawMaterials((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, plannedQuantity: val }
                                : item,
                            ),
                          )
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Wastage</Text>
                      <TextInput
                        style={styles.miniInput}
                        placeholder="0"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="numeric"
                        value={rm.wastageQuantity}
                        onChangeText={(val) =>
                          setRawMaterials((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, wastageQuantity: val }
                                : item,
                            ),
                          )
                        }
                      />
                    </View>
                  </View>
                </View>
              ))}

              <Text style={styles.fieldLabel}>Additional Costs (₹)</Text>
              <View style={styles.costRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.miniLabel}>Labour</Text>
                  <TextInput
                    style={styles.miniInput}
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={labourCost}
                    onChangeText={setLabourCost}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.miniLabel}>Packaging</Text>
                  <TextInput
                    style={styles.miniInput}
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={packagingCost}
                    onChangeText={setPackagingCost}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.miniLabel}>Overhead</Text>
                  <TextInput
                    style={styles.miniInput}
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={overheadCost}
                    onChangeText={setOverheadCost}
                  />
                </View>
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>
                    Complete Immediately & Update Stock
                  </Text>
                  <Text style={styles.switchSub}>
                    Deduct raw materials and add finished output right now
                  </Text>
                </View>
                <Switch
                  value={completeImmediately}
                  onValueChange={setCompleteImmediately}
                  trackColor={{
                    false: colors.border,
                    true: colors.primarySoft,
                  }}
                  thumbColor={
                    completeImmediately ? colors.primary : colors.textMuted
                  }
                />
              </View>

              <Text style={styles.fieldLabel}>Notes</Text>
              <TextInput
                style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
                placeholder="Shift, operator or batch notes..."
                placeholderTextColor={colors.textMuted}
                multiline
                value={notes}
                onChangeText={setNotes}
              />

              <TouchableOpacity
                style={[styles.submitBtn, isCreating && { opacity: 0.7 }]}
                onPress={handleSubmit}
                disabled={isCreating}
              >
                <Text style={styles.submitBtnText}>
                  {isCreating ? 'Saving...' : 'Save Production Order'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      <IosConfirmModal
        visible={Boolean(completeTarget)}
        title="Complete Production Batch?"
        message={`This will deduct raw materials and add ${completeTarget?.plannedOutputQuantity ?? 0} ${completeTarget?.unit ?? ''} of ${completeTarget?.finishedProductName ?? ''} to stock.`}
        confirmText="Complete & Update"
        onCancel={() => setCompleteTarget(null)}
        onConfirm={handleConfirmComplete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    ...shadows.card,
  },
  summaryNum: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  summaryLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.surface,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 96,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitleWrap: {
    flex: 1,
  },
  prodNumber: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  productName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  statusCompleted: {
    backgroundColor: colors.successBg,
  },
  statusInProgress: {
    backgroundColor: colors.warningBg,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  metricValue: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  completeBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 10,
  },
  completeBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.surface,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 56,
    paddingHorizontal: spacing.xl,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  emptySub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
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
  modalScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.borderSubtle,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  formScroll: {
    padding: spacing.lg,
    gap: spacing.sm,
    paddingBottom: 48,
  },
  fieldLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  selectorBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  selectorText: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  addChipText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  rawCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  rawHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rawTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  rawMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  rawInputsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  costRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  miniLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 4,
  },
  miniInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xs,
  },
  switchTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  switchSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  submitBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnText: {
    color: colors.surface,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  pickerWrap: {
    flex: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    margin: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  cancelPickText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  pickMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
