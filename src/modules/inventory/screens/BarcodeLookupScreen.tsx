import React, { useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Share from 'react-native-share';
import {
  Barcode,
  Eye,
  Package,
  PackagePlus,
  QrCode,
  Search,
  Share2,
  ShoppingCart,
  X,
} from 'lucide-react-native';
import { apiGet, apiPatch } from '../../../core/api';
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
import { useInventoryList } from '../hooks';
import type { InventoryItem } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type LookedUpProduct = {
  productId: string;
  productCode: string;
  barcode: string;
  productName: string;
  category: string;
  unit: string;
  defaultSellingPrice: number;
  currentStock: number;
  availableQuantity: number;
};

type QrPayload = {
  productId: string;
  productCode: string;
  productName: string;
  codeValue: string;
  qrDataUrl: string;
};

export function BarcodeLookupScreen() {
  const navigation = useNavigation<NavProp>();
  const [scanInput, setScanInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<LookedUpProduct | null>(null);
  const [qrModal, setQrModal] = useState<QrPayload | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [customBarcode, setCustomBarcode] = useState('');
  const [savingBarcode, setSavingBarcode] = useState(false);

  const { data: inventoryItems = [] } = useInventoryList({ limit: 100 });

  const handleLookup = async (codeArg?: string) => {
    const code = (codeArg ?? scanInput).trim();
    if (!code) return;
    setSearching(true);
    try {
      const res = await apiGet<{ success: boolean; data: LookedUpProduct }>(
        `/products/lookup/${encodeURIComponent(code)}`,
      );
      setFound(res.data);
      setCustomBarcode(res.data.barcode || '');
    } catch (err: any) {
      setFound(null);
      popup.error(
        'Not Found',
        err?.response?.data?.message || `No product matched "${code}"`,
      );
    } finally {
      setSearching(false);
    }
  };

  const handleOpenQr = async (productId: string) => {
    setLoadingQr(true);
    try {
      const res = await apiGet<{ success: boolean; data: QrPayload }>(
        `/products/${productId}/qrcode`,
      );
      setQrModal(res.data);
    } catch (err: any) {
      popup.error(
        'QR Error',
        err?.response?.data?.message || 'Could not generate QR label.',
      );
    } finally {
      setLoadingQr(false);
    }
  };

  const handleShareQr = async () => {
    if (!qrModal) return;
    try {
      await Share.open({
        title: `${qrModal.productName} QR Label`,
        message: `${qrModal.productName} (${qrModal.codeValue})`,
        url: qrModal.qrDataUrl,
        type: 'image/png',
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleSaveBarcode = async () => {
    if (!found) return;
    setSavingBarcode(true);
    try {
      const res = await apiPatch<{
        success: boolean;
        data: { barcode: string };
      }>(`/products/${found.productId}/barcode`, {
        barcode: customBarcode.trim(),
      });
      setFound({ ...found, barcode: res.data.barcode });
      popup.success('Saved', 'Product barcode updated successfully.');
    } catch (err: any) {
      popup.error(
        'Save Failed',
        err?.response?.data?.message || 'Could not update barcode.',
      );
    } finally {
      setSavingBarcode(false);
    }
  };

  const handleSelectFromList = (item: InventoryItem) => {
    setScanInput(item.productCode);
    handleLookup(item.productCode);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* Scanner / Code Input Box */}
        <View style={styles.scanCard}>
          <View style={styles.scanHeader}>
            <Barcode size={20} color={colors.primary} />
            <Text style={styles.scanTitle}>
              Scan Barcode / Enter Product Code
            </Text>
          </View>
          <Text style={styles.scanSub}>
            Works with USB / Bluetooth barcode scanners or type code manually.
          </Text>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Scan or type barcode / SKU..."
              placeholderTextColor={colors.textMuted}
              value={scanInput}
              onChangeText={setScanInput}
              onSubmitEditing={() => handleLookup()}
              returnKeyType="search"
              autoFocus
            />
            <TouchableOpacity
              style={styles.lookupBtn}
              onPress={() => handleLookup()}
              disabled={searching}
            >
              <Search size={18} color={colors.surface} />
            </TouchableOpacity>
          </View>
        </View>

        {searching || loadingQr ? (
          <View style={styles.loaderBox}>
            <IosLoader size={26} color={colors.primary} />
          </View>
        ) : null}

        {/* Looked-up Product Result Card */}
        {found ? (
          <View style={styles.resultCard}>
            <View style={styles.resultTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.codeBadge}>{found.productCode}</Text>
                <Text style={styles.productName}>{found.productName}</Text>
                <Text style={styles.metaLine}>
                  Stock: {found.currentStock} {found.unit} • Rate: ₹
                  {found.defaultSellingPrice}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.qrIconBtn}
                onPress={() => handleOpenQr(found.productId)}
              >
                <QrCode size={22} color={colors.primary} />
                <Text style={styles.qrIconText}>QR</Text>
              </TouchableOpacity>
            </View>

            {/* Quick Actions */}
            <View style={styles.actionsGrid}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() =>
                  navigation.navigate('StockEntryForm', {
                    productId: found.productId,
                    productName: found.productName,
                    currentStock: found.currentStock,
                    unit: found.unit,
                  })
                }
              >
                <PackagePlus size={16} color={colors.primary} />
                <Text style={styles.actionText}>Add Stock</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('SalesOrderForm')}
              >
                <ShoppingCart size={16} color={colors.primary} />
                <Text style={styles.actionText}>New Sale</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() =>
                  navigation.navigate('ProductDetail', {
                    productId: found.productId,
                  })
                }
              >
                <Eye size={16} color={colors.primary} />
                <Text style={styles.actionText}>Details</Text>
              </TouchableOpacity>
            </View>

            {/* Assign / Link Custom Barcode */}
            <View style={styles.linkBarcodeWrap}>
              <Text style={styles.miniLabel}>
                Link Custom Barcode (EAN / Box Barcode)
              </Text>
              <View style={styles.linkRow}>
                <TextInput
                  style={styles.miniInput}
                  placeholder="Scan or type barcode to link..."
                  placeholderTextColor={colors.textMuted}
                  value={customBarcode}
                  onChangeText={setCustomBarcode}
                />
                <TouchableOpacity
                  style={styles.saveChip}
                  onPress={handleSaveBarcode}
                  disabled={savingBarcode}
                >
                  <Text style={styles.saveChipText}>
                    {savingBarcode ? '...' : 'Save'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : null}

        {/* Quick QR Label List */}
        <Text style={styles.sectionLabel}>PRODUCT QR LABELS</Text>
        <View style={styles.listGroup}>
          <FlatList
            data={inventoryItems.slice(0, 25)}
            keyExtractor={(item) => item.productId}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={styles.divider} />}
            renderItem={({ item }) => (
              <View style={styles.productRow}>
                <TouchableOpacity
                  style={styles.productRowMain}
                  onPress={() => handleSelectFromList(item)}
                >
                  <View style={styles.prodIcon}>
                    <Package size={17} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.productName}
                    </Text>
                    <Text style={styles.rowSub}>
                      {item.productCode} • Stock: {item.currentStock}{' '}
                      {item.unit}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.smallQrBtn}
                  onPress={() => handleOpenQr(item.productId)}
                >
                  <QrCode size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      </ScrollView>

      {/* QR Preview & Share Modal */}
      <Modal
        visible={Boolean(qrModal)}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.qrModalCard}>
            <View style={styles.qrModalTop}>
              <Text style={styles.qrModalTitle} numberOfLines={1}>
                {qrModal?.productName}
              </Text>
              <TouchableOpacity onPress={() => setQrModal(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            {qrModal?.qrDataUrl ? (
              <Image
                source={{ uri: qrModal.qrDataUrl }}
                style={styles.qrImage}
                resizeMode="contain"
              />
            ) : null}
            <Text style={styles.qrCodeLabel}>{qrModal?.codeValue}</Text>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShareQr}>
              <Share2 size={16} color={colors.surface} />
              <Text style={styles.shareBtnText}>Share / Print QR Label</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: 48 },
  scanCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs + 2,
    ...shadows.card,
  },
  scanHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  scanTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  scanSub: { fontSize: fontSize.xs, color: colors.textSecondary },
  inputRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  lookupBtn: {
    width: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderBox: { paddingVertical: spacing.md, alignItems: 'center' },
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
    gap: spacing.md,
    ...shadows.card,
  },
  resultTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  codeBadge: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  productName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  metaLine: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  qrIconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    minWidth: 52,
  },
  qrIconText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    marginTop: 2,
  },
  actionsGrid: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  actionText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  linkBarcodeWrap: {
    borderTopWidth: 1,
    borderColor: colors.borderSubtle,
    paddingTop: spacing.sm,
    gap: 6,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    color: colors.textMuted,
  },
  linkRow: { flexDirection: 'row', gap: spacing.sm },
  miniInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  saveChip: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    justifyContent: 'center',
  },
  saveChipText: {
    color: colors.surface,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textMuted,
    letterSpacing: 0.6,
    marginTop: spacing.xs,
  },
  listGroup: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  divider: { height: 1, backgroundColor: colors.borderSubtle },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  productRowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  prodIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  rowSub: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 1 },
  smallQrBtn: {
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  qrModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  qrModalTop: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  qrModalTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  qrImage: { width: 220, height: 220 },
  qrCodeLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  shareBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
  },
  shareBtnText: {
    color: colors.surface,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
});
