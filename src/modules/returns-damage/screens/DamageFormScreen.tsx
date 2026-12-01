import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Package, Search, X } from 'lucide-react-native';
import { popup } from '../../../core/store/popupStore';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from '../../../core/theme';
import { useInventoryList } from '../../inventory';
import type { InventoryItem } from '../../inventory/types';
import { useCreateDamageReport } from '../hooks';
import type { DamageType } from '../types';

const DAMAGE_TYPES: Array<{ key: DamageType; label: string }> = [
  { key: 'MANUFACTURING_DAMAGE', label: 'Manufacturing Damage' },
  { key: 'RAW_MATERIAL_WASTAGE', label: 'Raw Material Wastage' },
  { key: 'FINISHED_PRODUCT_WASTAGE', label: 'Finished Wastage' },
  { key: 'PACKAGING_WASTAGE', label: 'Packaging Wastage' },
  { key: 'STORAGE_DAMAGE', label: 'Storage Damage' },
  { key: 'TRANSPORT_DAMAGE', label: 'Transport Damage' },
  { key: 'QUALITY_REJECTION', label: 'Quality Rejection' },
];

export function DamageFormScreen() {
  const navigation = useNavigation();
  const [selectedProduct, setSelectedProduct] = useState<InventoryItem | null>(
    null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [damageType, setDamageType] = useState<DamageType>(
    'MANUFACTURING_DAMAGE',
  );
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [deductStock, setDeductStock] = useState(true);
  const [approveImmediately, setApproveImmediately] = useState(true);

  const { data: inventoryItems = [] } = useInventoryList({ limit: 200 });
  const { mutate: createReport, isPending } = useCreateDamageReport();

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return inventoryItems;
    return inventoryItems.filter(
      (p) =>
        p.productName.toLowerCase().includes(q) ||
        p.productCode.toLowerCase().includes(q),
    );
  }, [inventoryItems, search]);

  const handleSubmit = () => {
    if (!selectedProduct) {
      popup.error('Select Product', 'Please select a product.');
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      popup.error('Invalid Quantity', 'Enter a valid damaged/wastage quantity.');
      return;
    }

    createReport(
      {
        damageType,
        deductFromSaleableStock: deductStock,
        approveImmediately,
        notes: notes.trim(),
        items: [
          {
            productId: selectedProduct.productId,
            quantity: qty,
            reason: reason.trim(),
          },
        ],
      },
      {
        onSuccess: () => {
          popup.success(
            'Report Saved',
            approveImmediately
              ? 'Damage report approved and stock updated.'
              : 'Damage report submitted for approval.',
          );
          navigation.goBack();
        },
        onError: (err: any) => {
          popup.error(
            'Failed',
            err?.response?.data?.message || 'Could not submit damage report.',
          );
        },
      },
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Product *</Text>
        <TouchableOpacity
          style={styles.selectorBtn}
          onPress={() => setPickerOpen(true)}
        >
          <Text
            style={[
              styles.selectorText,
              !selectedProduct && { color: colors.textMuted },
            ]}
          >
            {selectedProduct
              ? `${selectedProduct.productName} (Stock: ${selectedProduct.currentStock} ${selectedProduct.unit})`
              : 'Tap to select product'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Damage / Wastage Type *</Text>
        <View style={styles.chipGrid}>
          {DAMAGE_TYPES.map((t) => {
            const active = damageType === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setDamageType(t.key)}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Quantity *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 10"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
          value={quantity}
          onChangeText={setQuantity}
        />

        <Text style={styles.label}>Reason (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Machine defect, wet box, torn..."
          placeholderTextColor={colors.textMuted}
          value={reason}
          onChangeText={setReason}
        />

        <View style={styles.switchCard}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Deduct from Saleable Stock</Text>
              <Text style={styles.switchSub}>
                Reduce available stock count for this item
              </Text>
            </View>
            <Switch
              value={deductStock}
              onValueChange={setDeductStock}
              trackColor={{ false: colors.border, true: colors.primarySoft }}
              thumbColor={deductStock ? colors.primary : colors.textMuted}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Approve Immediately</Text>
              <Text style={styles.switchSub}>
                Process stock change right away without pending approval
              </Text>
            </View>
            <Switch
              value={approveImmediately}
              onValueChange={setApproveImmediately}
              trackColor={{ false: colors.border, true: colors.primarySoft }}
              thumbColor={
                approveImmediately ? colors.primary : colors.textMuted
              }
            />
          </View>
        </View>

        <Text style={styles.label}>Additional Notes</Text>
        <TextInput
          style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
          placeholder="Any remarks..."
          placeholderTextColor={colors.textMuted}
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity
          style={[styles.submitBtn, isPending && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={isPending}
        >
          <Text style={styles.submitText}>
            {isPending ? 'Saving...' : 'Submit Damage Report'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={pickerOpen}
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Product</Text>
            <TouchableOpacity onPress={() => setPickerOpen(false)}>
              <X size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={styles.searchBox}>
            <Search size={16} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or code..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              autoFocus
            />
          </View>
          <FlatList
            data={filteredProducts}
            keyExtractor={(item) => item.productId}
            contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.pickRow}
                onPress={() => {
                  setSelectedProduct(item);
                  setPickerOpen(false);
                  setSearch('');
                }}
              >
                <View style={styles.pickIcon}>
                  <Package size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickName}>{item.productName}</Text>
                  <Text style={styles.pickMeta}>
                    {item.productCode} • Available: {item.currentStock}{' '}
                    {item.unit}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  label: {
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
  selectorText: { fontSize: fontSize.md, color: colors.textPrimary },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  chipTextActive: { color: colors.surface },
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
  switchCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  divider: { height: 1, backgroundColor: colors.borderSubtle },
  switchTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  switchSub: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  submitBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.danger,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    color: colors.surface,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.borderSubtle,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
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
  pickMeta: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
});
