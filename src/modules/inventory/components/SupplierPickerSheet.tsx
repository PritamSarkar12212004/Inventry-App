import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetModal,
  BottomSheetTextInput,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Check,
  ChevronDown,
  Phone,
  Plus,
  Search,
  User,
  X,
} from 'lucide-react-native';
import { IosLoader } from '../../../core/components/IosLoader';
import { useDebounce } from '../../../core/hooks/useDebounce';
import {
  normalizePhoneDigits,
  usePhoneContacts,
} from '../../../core/hooks/usePhoneContacts';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  spacing,
  touchTarget,
} from '../../../core/theme';
import { INVENTORY_COPY } from '../data';
import { useInfiniteSuppliers } from '../hooks';
import { inventoryStyles } from '../styles';

type UnifiedSupplierRow = {
  id: string;
  name: string;
  phone: string;
  source: 'DB' | 'PHONE';
};

type SupplierPickerSheetProps = {
  supplierName: string;
  onSelectSupplier: (name: string, phone: string) => void;
};

export function SupplierPickerSheet({
  supplierName,
  onSelectSupplier,
}: SupplierPickerSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const debouncedSearch = useDebounce(search.trim(), 300);
  const snapPoints = useMemo(() => ['100%'], []);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteSuppliers(debouncedSearch || undefined);

  const { contacts: phoneContacts, isLoadingContacts } =
    usePhoneContacts(isSheetOpen);

  const dbSuppliers = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  const mergedItems = useMemo<UnifiedSupplierRow[]>(() => {
    const query = search.trim().toLowerCase();
    const queryDigits = search.replace(/\D/g, '');

    const dbRows: UnifiedSupplierRow[] = dbSuppliers.map((s) => ({
      id: `db_${s.id}`,
      name: s.name,
      phone: s.phone,
      source: 'DB',
    }));

    const dbPhoneSet = new Set(
      dbSuppliers
        .map((s) => normalizePhoneDigits(s.phone))
        .filter((p) => p.length >= 10),
    );

    const filteredContacts: UnifiedSupplierRow[] = [];
    const maxPhoneResults = query ? 100 : 50;

    for (const c of phoneContacts) {
      if (dbPhoneSet.has(c.phone)) continue;
      if (query) {
        const matchesName = c.name.toLowerCase().includes(query);
        const matchesPhone =
          queryDigits.length > 0 && c.phone.includes(queryDigits);
        if (!matchesName && !matchesPhone) continue;
      }
      filteredContacts.push({
        id: c.id,
        name: c.name,
        phone: c.phone,
        source: 'PHONE',
      });
      if (filteredContacts.length >= maxPhoneResults) break;
    }

    return [...dbRows, ...filteredContacts];
  }, [dbSuppliers, phoneContacts, search]);

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const trimmedSearch = search.trim();
  const exactMatchExists = mergedItems.some(
    (s) =>
      s.name.toLowerCase() === trimmedSearch.toLowerCase() ||
      (trimmedSearch.replace(/\D/g, '').length >= 10 &&
        normalizePhoneDigits(s.phone) === normalizePhoneDigits(trimmedSearch)),
  );

  const handleOpen = () => {
    Keyboard.dismiss();
    setSearch(supplierName || '');
    setIsSheetOpen(true);
    sheetRef.current?.present();
  };

  const handleClose = () => {
    Keyboard.dismiss();
    setIsSheetOpen(false);
    sheetRef.current?.dismiss();
  };

  const handleSelectRow = (item: UnifiedSupplierRow) => {
    onSelectSupplier(item.name, normalizePhoneDigits(item.phone) || item.phone);
    setSearch('');
    handleClose();
  };

  const handleUseNewName = () => {
    if (!trimmedSearch) return;
    const digitsOnly = trimmedSearch.replace(/\D/g, '');
    const isPhoneQuery =
      digitsOnly.length >= 10 && digitsOnly.length === trimmedSearch.replace(/[\s+\-()]/g, '').length;
    if (isPhoneQuery) {
      onSelectSupplier('', digitsOnly.slice(-10));
    } else {
      onSelectSupplier(trimmedSearch, '');
    }
    setSearch('');
    handleClose();
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.35}
      />
    ),
    [],
  );

  return (
    <View>
      <Text style={inventoryStyles.label}>
        {INVENTORY_COPY.form.supplierNameLabel}
      </Text>
      <TouchableOpacity
        style={inventoryStyles.selectorBox}
        onPress={handleOpen}
        activeOpacity={0.8}
      >
        <Text
          style={[
            inventoryStyles.selectorText,
            !supplierName && inventoryStyles.selectorPlaceholder,
          ]}
          numberOfLines={1}
        >
          {supplierName || INVENTORY_COPY.form.supplierNamePlaceholder}
        </Text>
        <ChevronDown size={18} color={colors.textSecondary} />
      </TouchableOpacity>

      <BottomSheetModal
        ref={sheetRef}
        index={0}
        snapPoints={snapPoints}
        topInset={insets.top}
        enablePanDownToClose
        enableDynamicSizing={false}
        onDismiss={() => setIsSheetOpen(false)}
        backdropComponent={renderBackdrop}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        handleIndicatorStyle={styles.handleIndicator}
        backgroundStyle={styles.sheetBg}
      >
        <View style={[styles.sheetContent, { paddingBottom: insets.bottom }]}>
          <View style={styles.header}>
            <Text style={styles.title}>Select Supplier</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color={colors.textMuted} />
            <BottomSheetTextInput
              style={styles.searchInput}
              placeholder="Search name, phone, or contacts..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 ? (
              <TouchableOpacity onPress={() => setSearch('')}>
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {trimmedSearch && !exactMatchExists ? (
            <TouchableOpacity style={styles.addRow} onPress={handleUseNewName}>
              <Plus size={16} color={colors.primary} />
              <Text style={styles.addRowText}>
                Use &quot;{trimmedSearch}&quot; as new supplier
              </Text>
            </TouchableOpacity>
          ) : null}

          {isLoading && mergedItems.length === 0 ? (
            <View style={styles.centerBox}>
              <IosLoader size={24} color={colors.primary} />
            </View>
          ) : (
            <BottomSheetFlatList
              data={mergedItems}
              keyExtractor={(item: UnifiedSupplierRow) => item.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.listContent}
              renderItem={({ item }: { item: UnifiedSupplierRow }) => {
                const isSelected =
                  item.name.toLowerCase() === supplierName.toLowerCase();
                const isPhone = item.source === 'PHONE';
                return (
                  <TouchableOpacity
                    style={styles.itemRow}
                    onPress={() => handleSelectRow(item)}
                  >
                    <View
                      style={[
                        styles.avatarBox,
                        isPhone && styles.avatarBoxPhone,
                      ]}
                    >
                      {isPhone ? (
                        <Phone size={16} color="#059669" />
                      ) : (
                        <User size={18} color={colors.primary} />
                      )}
                    </View>
                    <View style={styles.itemInfo}>
                      <View style={styles.nameRow}>
                        <Text
                          style={[
                            styles.itemTitle,
                            isSelected && styles.itemTitleActive,
                          ]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <View
                          style={[
                            styles.sourcePill,
                            isPhone
                              ? styles.sourcePillPhone
                              : styles.sourcePillDb,
                          ]}
                        >
                          <Text
                            style={[
                              styles.sourcePillText,
                              isPhone
                                ? styles.sourcePillTextPhone
                                : styles.sourcePillTextDb,
                            ]}
                          >
                            {isPhone ? 'Phone' : 'Saved'}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.itemMeta}>+91 {item.phone}</Text>
                    </View>
                    {isSelected ? (
                      <Check size={18} color={colors.primary} />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.4}
              ListFooterComponent={
                isFetchingNextPage || isLoadingContacts ? (
                  <View style={inventoryStyles.listFooterLoader}>
                    <IosLoader size={20} color={colors.primary} />
                  </View>
                ) : undefined
              }
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  No suppliers or contacts found. Type a name above to add one.
                </Text>
              }
            />
          )}
        </View>
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  handleIndicator: {
    backgroundColor: colors.border,
    width: 40,
  },
  sheetBg: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sheetContent: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget.iconButton,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.sm,
  },
  addRowText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  centerBox: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: spacing.xxl,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  avatarBox: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBoxPhone: {
    backgroundColor: '#ECFDF5',
  },
  itemInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  itemTitle: {
    flexShrink: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  itemTitleActive: {
    color: colors.primary,
  },
  sourcePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  sourcePillDb: {
    backgroundColor: colors.primarySoft,
  },
  sourcePillPhone: {
    backgroundColor: '#ECFDF5',
  },
  sourcePillText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
  },
  sourcePillTextDb: {
    color: colors.primary,
  },
  sourcePillTextPhone: {
    color: '#059669',
  },
  itemMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: fontSize.sm,
    color: colors.textMuted,
    paddingVertical: spacing.xl,
  },
});
