import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetTextInput,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookUser,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Lock,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { apiDelete, apiGet, apiPatch, apiPost } from '../../../core/api';
import { IosConfirmModal } from '../../../core/components/IosConfirmModal';
import { IosLoader } from '../../../core/components/IosLoader';
import {
  usePhoneContacts,
  type PhoneContactItem,
} from '../../../core/hooks/usePhoneContacts';
import { popup } from '../../../core/store/popupStore';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../../../core/theme';
import type {
  AddStaffPayload,
  StaffMember,
  UpdateStaffPayload,
  UserRole,
} from '../types';
import { useMe } from '../hooks';

type WorkerRole = Exclude<UserRole, 'OWNER'>;

const ROLE_OPTIONS: Array<{
  key: WorkerRole;
  label: string;
  desc: string;
  allowed: string[];
  restricted: string[];
}> = [
  {
    key: 'MANAGER',
    label: 'Manager',
    desc: 'Full day-to-day operations, reports, expenses & team oversight',
    allowed: [
      'Full Dashboard & Analytics',
      'Stock, Sales, Customers & Suppliers',
      'Expenses, Finance & Reminders',
      'Add Billing & Stock Staff',
    ],
    restricted: [
      'Company Bank / UPI / GSTIN Settings',
      'Delete Products or Sales Orders',
    ],
  },
  {
    key: 'BILLING_STAFF',
    label: 'Billing Staff',
    desc: 'Counter billing, customer management & payment collection',
    allowed: [
      'Create Sales Orders & Share PDFs',
      'Customers & Pending Payments',
      'View Stock Quantities',
    ],
    restricted: [
      'Profit, Finance, Expenses & Analytics',
      'Suppliers, Settings & Delete Actions',
    ],
  },
  {
    key: 'GODOWN_STAFF',
    label: 'Stock Staff',
    desc: 'Warehouse inventory tracking, stock entries & low-stock alerts',
    allowed: [
      'All Stock & Low Stock Alerts',
      'Add Stock Entries & Damage Reports',
      'Update Product Stock & Details',
    ],
    restricted: [
      'Sales Orders, Customers & Revenue',
      'Profit, Valuation, Finance & Settings',
    ],
  },
];

const STAFF_QUERY_KEY = ['auth', 'staff'] as const;

const roleLabel = (role: string) =>
  ROLE_OPTIONS.find((r) => r.key === role)?.label ?? role;

export function StaffManagementScreen() {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { data: me } = useMe();
  const isOwner = !me?.role || me.role === 'OWNER';
  const assignableRoles = useMemo(
    () =>
      isOwner
        ? ROLE_OPTIONS
        : ROLE_OPTIONS.filter((opt) => opt.key !== 'MANAGER'),
    [isOwner],
  );
  const addSheetRef = useRef<BottomSheetModal>(null);
  const contactSheetRef = useRef<BottomSheetModal>(null);
  const manageSheetRef = useRef<BottomSheetModal>(null);
  const addSnapPoints = useMemo(() => ['82%', '95%'], []);
  const contactSnapPoints = useMemo(() => ['92%'], []);
  const manageSnapPoints = useMemo(() => ['52%'], []);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState<WorkerRole>('GODOWN_STAFF');
  const [manageTargetId, setManageTargetId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<StaffMember | null>(null);
  const [showRoleGuide, setShowRoleGuide] = useState(false);
  const [isContactSheetOpen, setIsContactSheetOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState('');

  const { contacts: phoneContacts, isLoadingContacts } =
    usePhoneContacts(isContactSheetOpen);

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    const qDigits = contactSearch.replace(/\D/g, '');
    const maxItems = q ? 100 : 60;
    const result: PhoneContactItem[] = [];
    for (const c of phoneContacts) {
      if (q) {
        const matchName = c.name.toLowerCase().includes(q);
        const matchPhone = qDigits.length > 0 && c.phone.includes(qDigits);
        if (!matchName && !matchPhone) continue;
      }
      result.push(c);
      if (result.length >= maxItems) break;
    }
    return result;
  }, [phoneContacts, contactSearch]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.4}
      />
    ),
    [],
  );

  const openAddSheet = () => {
    Keyboard.dismiss();
    addSheetRef.current?.present();
  };

  const closeAddSheet = () => {
    Keyboard.dismiss();
    addSheetRef.current?.dismiss();
  };

  const openContactPicker = () => {
    Keyboard.dismiss();
    setContactSearch('');
    setIsContactSheetOpen(true);
    contactSheetRef.current?.present();
  };

  const closeContactPicker = () => {
    Keyboard.dismiss();
    setIsContactSheetOpen(false);
    contactSheetRef.current?.dismiss();
  };

  const handleSelectPhoneContact = (contact: PhoneContactItem) => {
    setName(contact.name);
    setPhone(contact.phone);
    closeContactPicker();
  };

  const {
    data: staffList = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: STAFF_QUERY_KEY,
    queryFn: async () => {
      const res = await apiGet<{
        success: boolean;
        data: { items: StaffMember[] };
      }>('/auth/staff');
      return res.data?.items ?? [];
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload: AddStaffPayload) =>
      apiPost<{ success: boolean; data: StaffMember }, AddStaffPayload>(
        '/auth/staff',
        payload,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STAFF_QUERY_KEY });
      closeAddSheet();
      setName('');
      setPhone('');
      setSelectedRole('GODOWN_STAFF');
      popup.success(
        'Staff Added',
        'They can now log in using Employee Login with their phone & OTP.',
      );
    },
    onError: (err: any) => {
      popup.error(
        'Could Not Add Staff',
        err?.response?.data?.message || 'Please check details and try again.',
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateStaffPayload }) =>
      apiPatch<{ success: boolean; data: StaffMember }, UpdateStaffPayload>(
        `/auth/staff/${id}`,
        payload,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STAFF_QUERY_KEY });
    },
    onError: (err: any) => {
      popup.error(
        'Update Failed',
        err?.response?.data?.message || 'Could not update worker.',
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/auth/staff/${id}`),
    onSuccess: () => {
      setRemoveTarget(null);
      setManageTargetId(null);
      manageSheetRef.current?.dismiss();
      queryClient.invalidateQueries({ queryKey: STAFF_QUERY_KEY });
      popup.success('Worker Removed', 'Access revoked and signed out.');
    },
    onError: (err: any) => {
      setRemoveTarget(null);
      popup.error(
        'Remove Failed',
        err?.response?.data?.message || 'Could not remove worker.',
      );
    },
  });

  const manageTarget = useMemo(
    () => staffList.find((s) => s.id === manageTargetId) ?? null,
    [staffList, manageTargetId],
  );

  const openManageSheet = useCallback((member: StaffMember) => {
    setManageTargetId(member.id);
    manageSheetRef.current?.present();
  }, []);

  const closeManageSheet = useCallback(() => {
    manageSheetRef.current?.dismiss();
  }, []);

  const handleAdd = () => {
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!cleanName) {
      popup.error('Name Required', 'Enter worker name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      popup.error('Invalid Phone', 'Enter a valid 10-digit mobile number.');
      return;
    }
    addMutation.mutate({
      name: cleanName,
      phone: cleanPhone,
      role: selectedRole,
    });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.infoBanner}>
        <ShieldCheck size={18} color={colors.primary} />
        <Text style={styles.infoText}>
          Add staff by phone number. They sign in with OTP and only see features
          permitted for their assigned position.
        </Text>
      </View>

      {/* Collapsible Role Permissions Guide */}
      <View
        style={{
          marginHorizontal: spacing.lg,
          marginBottom: spacing.sm,
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: 'hidden',
        }}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setShowRoleGuide((prev) => !prev)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Lock size={15} color={colors.primary} />
            <Text
              style={{
                fontSize: fontSize.xs,
                fontWeight: fontWeight.bold,
                color: colors.textPrimary,
              }}
            >
              Position Access Guide (Tap to {showRoleGuide ? 'hide' : 'view'})
            </Text>
          </View>
          {showRoleGuide ? (
            <ChevronUp size={16} color={colors.textMuted} />
          ) : (
            <ChevronDown size={16} color={colors.textMuted} />
          )}
        </TouchableOpacity>

        {showRoleGuide ? (
          <View
            style={{
              borderTopWidth: 1,
              borderColor: colors.borderSubtle,
              padding: spacing.md,
              gap: spacing.md,
            }}
          >
            {ROLE_OPTIONS.map((opt) => (
              <View key={opt.key} style={{ gap: 4 }}>
                <Text
                  style={{
                    fontSize: fontSize.xs,
                    fontWeight: fontWeight.bold,
                    color: colors.primary,
                  }}
                >
                  {opt.label}
                </Text>
                {opt.allowed.map((a) => (
                  <View
                    key={a}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                  >
                    <CheckCircle2 size={12} color={colors.success} />
                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.textPrimary,
                        flex: 1,
                      }}
                    >
                      {a}
                    </Text>
                  </View>
                ))}
                {opt.restricted.map((r) => (
                  <View
                    key={r}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                  >
                    <Lock size={12} color={colors.danger} />
                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.textMuted,
                        flex: 1,
                      }}
                    >
                      No access: {r}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <IosLoader size={28} color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={staffList}
          keyExtractor={(item) => item.id}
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
            const canManageItem = isOwner || item.role !== 'MANAGER';
            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={canManageItem ? 0.78 : 1}
                disabled={!canManageItem}
                onPress={() => openManageSheet(item)}
              >
                <View style={styles.cardTop}>
                  <View style={styles.avatar}>
                    <Users size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.workerName}>
                      {item.name || 'Worker'}
                    </Text>
                    <View style={styles.phoneRow}>
                      <Phone size={12} color={colors.textMuted} />
                      <Text style={styles.workerPhone}>+91 {item.phone}</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <View style={styles.roleBadge}>
                      <Text style={styles.roleBadgeText}>
                        {roleLabel(item.role)}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: fontWeight.semibold,
                        color: item.isActive
                          ? colors.success
                          : colors.textMuted,
                      }}
                    >
                      {item.isActive ? '● Active' : '● Paused'}
                    </Text>
                  </View>
                  {canManageItem ? (
                    <ChevronRight size={17} color={colors.textMuted} />
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <UserPlus size={28} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Staff Added Yet</Text>
              <Text style={styles.emptySub}>
                Give your godown or billing staff access to manage stock and
                orders without exposing profits or business settings.
              </Text>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={openAddSheet}
      >
        <Plus size={19} color={colors.surface} />
        <Text style={styles.fabText}>Add Staff</Text>
      </TouchableOpacity>

      {/* Add Staff Bottom Sheet */}
      <BottomSheetModal
        ref={addSheetRef}
        index={0}
        snapPoints={addSnapPoints}
        topInset={insets.top}
        enablePanDownToClose={!addMutation.isPending}
        enableDynamicSizing={false}
        backdropComponent={renderBackdrop}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        handleIndicatorStyle={styles.sheetHandle}
        backgroundStyle={styles.sheetBg}
      >
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add Staff</Text>
          <TouchableOpacity
            onPress={closeAddSheet}
            disabled={addMutation.isPending}
            hitSlop={8}
          >
            <X size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <BottomSheetScrollView
          contentContainerStyle={[
            styles.formScroll,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.pickContactBanner}
            activeOpacity={0.8}
            onPress={openContactPicker}
          >
            <View style={styles.pickContactIcon}>
              <BookUser size={18} color={colors.primary} />
            </View>
            <View style={styles.pickContactTextWrap}>
              <Text style={styles.pickContactTitle}>
                Pick from Phone Contacts
              </Text>
              <Text style={styles.pickContactSub}>
                Auto-fill staff name & 10-digit phone number
              </Text>
            </View>
          </TouchableOpacity>

          <Text style={styles.label}>Staff Name *</Text>
          <BottomSheetTextInput
            style={styles.input}
            placeholder="Enter staff name"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>10-Digit Mobile Number *</Text>
          <BottomSheetTextInput
            style={styles.input}
            placeholder="Enter 10-digit mobile number"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            maxLength={10}
            value={phone}
            onChangeText={(val) => setPhone(val.replace(/\D/g, '').slice(0, 10))}
          />

          <Text style={styles.label}>Select Access Role *</Text>
          <View style={{ gap: spacing.sm }}>
            {assignableRoles.map((opt) => {
              const active = selectedRole === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.roleCard, active && styles.roleCardActive]}
                  onPress={() => setSelectedRole(opt.key)}
                >
                  <Text
                    style={[
                      styles.roleTitle,
                      active && { color: colors.primary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text style={styles.roleDesc}>{opt.desc}</Text>
                  <View style={{ marginTop: 6, gap: 3 }}>
                    {opt.allowed.map((a) => (
                      <View
                        key={a}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <CheckCircle2 size={12} color={colors.success} />
                        <Text
                          style={{
                            fontSize: 11,
                            color: colors.textPrimary,
                            flex: 1,
                          }}
                        >
                          {a}
                        </Text>
                      </View>
                    ))}
                    {opt.restricted.map((r) => (
                      <View
                        key={r}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <Lock size={11} color={colors.danger} />
                        <Text
                          style={{
                            fontSize: 11,
                            color: colors.textMuted,
                            flex: 1,
                          }}
                        >
                          Locked: {r}
                        </Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[
              styles.submitBtn,
              addMutation.isPending && { opacity: 0.7 },
            ]}
            onPress={handleAdd}
            disabled={addMutation.isPending}
          >
            <Text style={styles.submitBtnText}>
              {addMutation.isPending ? 'Adding...' : 'Add Staff'}
            </Text>
          </TouchableOpacity>
        </BottomSheetScrollView>
      </BottomSheetModal>

      {/* Phone Contacts Picker Bottom Sheet */}
      <BottomSheetModal
        ref={contactSheetRef}
        index={0}
        snapPoints={contactSnapPoints}
        topInset={insets.top}
        enablePanDownToClose
        enableDynamicSizing={false}
        onDismiss={() => setIsContactSheetOpen(false)}
        backdropComponent={renderBackdrop}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        handleIndicatorStyle={styles.sheetHandle}
        backgroundStyle={styles.sheetBg}
      >
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Contact</Text>
          <TouchableOpacity onPress={closeContactPicker} hitSlop={8}>
            <X size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.contactSearchWrap}>
          <Search size={17} color={colors.textMuted} />
          <BottomSheetTextInput
            style={styles.contactSearchInput}
            placeholder="Search name or phone number..."
            placeholderTextColor={colors.textMuted}
            value={contactSearch}
            onChangeText={setContactSearch}
          />
          {contactSearch.length > 0 ? (
            <TouchableOpacity onPress={() => setContactSearch('')} hitSlop={8}>
              <X size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {isLoadingContacts && filteredContacts.length === 0 ? (
          <View style={styles.center}>
            <IosLoader size={24} color={colors.primary} />
          </View>
        ) : (
          <BottomSheetFlatList
            data={filteredContacts}
            keyExtractor={(item: PhoneContactItem) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.contactListContent,
              { paddingBottom: Math.max(insets.bottom, 20) + 16 },
            ]}
            renderItem={({ item }: { item: PhoneContactItem }) => (
              <TouchableOpacity
                style={styles.contactRow}
                activeOpacity={0.75}
                onPress={() => handleSelectPhoneContact(item)}
              >
                <View style={styles.contactAvatar}>
                  <Phone size={15} color="#059669" />
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.contactPhone}>+91 {item.phone}</Text>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text style={styles.contactEmptyText}>
                No phone contacts found. You can enter details manually.
              </Text>
            }
          />
        )}
      </BottomSheetModal>

      {/* Manage Staff Details Bottom Sheet (Role, Active Toggle, Remove tucked inside) */}
      <BottomSheetModal
        ref={manageSheetRef}
        snapPoints={manageSnapPoints}
        backdropComponent={renderBackdrop}
        enablePanDownToClose
        onDismiss={() => setManageTargetId(null)}
        backgroundStyle={styles.sheetBg}
        handleIndicatorStyle={styles.sheetHandle}
      >
        {manageTarget ? (
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              paddingBottom: Math.max(insets.bottom, 20) + 16,
              gap: spacing.md,
            }}
          >
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  {manageTarget.name || 'Worker'}
                </Text>
                <Text style={styles.workerPhone}>
                  +91 {manageTarget.phone} • {roleLabel(manageTarget.role)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeManageSheet}
                style={styles.sheetCloseBtn}
              >
                <X size={18} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={styles.fieldLabel}>Position</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {assignableRoles.map((opt) => {
                  const active = manageTarget.role === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      disabled={active || updateMutation.isPending}
                      onPress={() =>
                        updateMutation.mutate({
                          id: manageTarget.id,
                          payload: { role: opt.key },
                        })
                      }
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: radius.md,
                        borderWidth: 1.2,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active
                          ? colors.primarySoft
                          : colors.surfaceSubtle,
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: fontSize.xs,
                          fontWeight: active
                            ? fontWeight.bold
                            : fontWeight.semibold,
                          color: active ? colors.primary : colors.textSecondary,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: colors.surfaceSubtle,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm + 4,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: fontSize.sm,
                    fontWeight: fontWeight.semibold,
                    color: colors.textPrimary,
                  }}
                >
                  {manageTarget.isActive ? 'Active Access' : 'Access Paused'}
                </Text>
                <Text style={{ fontSize: fontSize.xs, color: colors.textMuted }}>
                  Turn off to temporarily pause login access
                </Text>
              </View>
              <Switch
                value={manageTarget.isActive}
                disabled={updateMutation.isPending}
                onValueChange={(val) =>
                  updateMutation.mutate({
                    id: manageTarget.id,
                    payload: { isActive: val },
                  })
                }
                trackColor={{
                  false: colors.border,
                  true: colors.primarySoft,
                }}
                thumbColor={
                  manageTarget.isActive ? colors.primary : colors.textMuted
                }
              />
            </View>

            <TouchableOpacity
              style={[
                styles.removeBtn,
                {
                  justifyContent: 'center',
                  paddingVertical: 13,
                  borderRadius: radius.md,
                  marginTop: spacing.xs,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => {
                const target = manageTarget;
                closeManageSheet();
                setRemoveTarget(target);
              }}
            >
              <Trash2 size={16} color={colors.danger} />
              <Text style={[styles.removeText, { fontSize: fontSize.sm }]}>
                Remove Staff Member
              </Text>
            </TouchableOpacity>
          </BottomSheetScrollView>
        ) : null}
      </BottomSheetModal>

      <IosConfirmModal
        visible={Boolean(removeTarget)}
        title="Remove Staff?"
        message={`${removeTarget?.name || 'This staff member'} will immediately lose access and be signed out.`}
        confirmText="Remove"
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) removeMutation.mutate(removeTarget.id);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    margin: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: {
    flex: 1,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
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
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workerName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  workerPhone: { fontSize: fontSize.xs, color: colors.textSecondary },
  roleBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderColor: colors.borderSubtle,
    paddingTop: spacing.sm,
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  activeLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontWeight: fontWeight.semibold,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  removeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.danger,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 56,
    paddingHorizontal: spacing.xl,
  },
  emptyIcon: {
    width: 56,
    height: 56,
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
  formScroll: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  label: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
    marginTop: spacing.xs,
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
  roleCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  roleCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  roleTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  roleDesc: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    lineHeight: 16,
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
  sheetHandle: {
    backgroundColor: colors.border,
    width: 40,
  },
  sheetBg: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  pickContactBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: spacing.xs,
  },
  pickContactIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickContactTextWrap: {
    flex: 1,
  },
  pickContactTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  pickContactSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  contactSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contactSearchInput: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  contactListContent: {
    paddingHorizontal: spacing.lg,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  contactAvatar: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  contactPhone: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  contactEmptyText: {
    textAlign: 'center',
    fontSize: fontSize.sm,
    color: colors.textMuted,
    paddingVertical: spacing.xl,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  sheetTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
