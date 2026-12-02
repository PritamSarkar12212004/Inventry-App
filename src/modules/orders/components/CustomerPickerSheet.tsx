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
import { inventoryStyles } from '../../inventory/styles';
import { useInfiniteCustomers } from '../hooks';

type UnifiedCustomerRow = {
  id: string;
  customerId: string | null;
  name: string;
  phone: string;
  address: string;
  source: 'DB' | 'PHONE';
};

type CustomerPickerSheetProps = {
  customerName: string;
  onSelectCustomer: (customer: {
    customerId: string | null;
    name: string;
    phone: string;
    address: string;
  }) => void;
};

export function CustomerPickerSheet({
  customerName,
  onSelectCustomer,
}: CustomerPickerSheetProps) {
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
  } = useInfiniteCustomers(debouncedSearch || undefined);

  const { contacts: phoneContacts, isLoadingContacts } =
    usePhoneContacts(isSheetOpen);

  const dbCustomers = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  const mergedItems = useMemo<UnifiedCustomerRow[]>(() => {
    const query = search.trim().toLowerCase();
    const queryDigits = search.replace(/\D/g, '');

    const dbRows: UnifiedCustomerRow[] = dbCustomers.map((c) => ({
      id: `db_${c._id}`,
      customerId: c._id,
      name: c.name,
      phone: c.phone || '',
      address: c.billingAddress || c.shippingAddress || c.address || '',
      source: 'DB',
    }));

    const dbPhoneSet = new Set(
      dbCustomers
        .map((c) => normalizePhoneDigits(c.phone))
        .filter((p) => p.length >= 10),
    );

    const filteredContacts: UnifiedCustomerRow[] = [];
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
        customerId: null,
        name: c.name,
        phone: c.phone,
        address: '',
        source: 'PHONE',
      });
      if (filteredContacts.length >= maxPhoneResults) break;
    }

    return [...dbRows, ...filteredContacts];
  }, [dbCustomers, phoneContacts, search]);

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const trimmedSearch = search.trim();
  const exactMatchExists = mergedItems.some(
    (c) =>
      c.name.toLowerCase() === trimmedSearch.toLowerCase() ||
      (trimmedSearch.replace(/\D/g, '').length >= 10 &&
        normalizePhoneDigits(c.phone) === normalizePhoneDigits(trimmedSearch)),
  );

  const handleOpen = () => {
    Keyboard.dismiss();
    setSearch(customerName || '');
    setIsSheetOpen(true);
    sheetRef.current?.present();
  };

  const handleClose = () => {
    Keyboard.dismiss();
    setIsSheetOpen(false);
    sheetRef.current?.dismiss();
  };

  const handleSelectRow = (item: UnifiedCustomerRow) => {
    onSelectCustomer({
      customerId: item.customerId,
      name: item.name,
      phone: normalizePhoneDigits(item.phone) || item.phone,
      address: item.address,
    });
    setSearch('');
    handleClose();
  };

  const handleUseNewName = () => {
    if (!trimmedSearch) return;
    const digitsOnly = trimmedSearch.replace(/\D/g, '');
    const isPhoneQuery =
      digitsOnly.length >= 10 && digitsOnly.length === trimmedSearch.replace(/[\s+\-()]/g, '').length;
    onSelectCustomer({
      customerId: null,
      name: isPhoneQuery ? '' : trimmedSearch,
      phone: isPhoneQuery ? digitsOnly.slice(-10) : '',
      address: '',
    });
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
      <Text style={inventoryStyles.label}>Customer Name *</Text>
      <TouchableOpacity
        style={inventoryStyles.selectorBox}
        onPress={handleOpen}
        activeOpacity={0.8}
      >
        <Text
          style={[
            inventoryStyles.selectorText,
            !customerName && inventoryStyles.selectorPlaceholder,
          ]}
          numberOfLines={1}
        >
          {customerName || 'Search customer or phone contacts...'}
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
            <Text style={styles.title}>Select Customer</Text>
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
                Use &quot;{trimmedSearch}&quot; as new customer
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
              keyExtractor={(item: UnifiedCustomerRow) => item.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.listContent}
              renderItem={({ item }: { item: UnifiedCustomerRow }) => {
                const isSelected =
                  item.name.toLowerCase() === customerName.toLowerCase();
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
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {item.phone ? item.phone : 'No phone'}
                        {item.address ? ` • ${item.address}` : ''}
                      </Text>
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
                  No customers or contacts found. Type a name above to add one.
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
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
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.minHeight,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    paddingVertical: spacing.sm,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  addRowText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  listContent: {
    paddingBottom: spacing.xxl,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    gap: spacing.md,
  },
  avatarBox: {
    width: 38,
    height: 38,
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
