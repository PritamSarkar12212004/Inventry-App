import React, { useState } from 'react';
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { apiDelete, apiGet, apiPatch, apiPost } from '../../../core/api';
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
import type {
  AddStaffPayload,
  StaffMember,
  UpdateStaffPayload,
  UserRole,
} from '../types';

type WorkerRole = Exclude<UserRole, 'OWNER'>;

const ROLE_OPTIONS: Array<{
  key: WorkerRole;
  label: string;
  desc: string;
}> = [
  {
    key: 'MANAGER',
    label: 'Manager',
    desc: 'Full operational access including reports, expenses & staff',
  },
  {
    key: 'BILLING_STAFF',
    label: 'Billing Staff',
    desc: 'Sales orders, customers & stock view (Finance & settings hidden)',
  },
  {
    key: 'GODOWN_STAFF',
    label: 'Godown / Factory Staff',
    desc: 'Stock entry, manufacturing, GRN & damage (Finance & settings hidden)',
  },
];

const STAFF_QUERY_KEY = ['auth', 'staff'] as const;

const roleLabel = (role: string) =>
  ROLE_OPTIONS.find((r) => r.key === role)?.label ?? role;

export function StaffManagementScreen() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState<WorkerRole>('GODOWN_STAFF');
  const [removeTarget, setRemoveTarget] = useState<StaffMember | null>(null);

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
      setModalOpen(false);
      setName('');
      setPhone('');
      setSelectedRole('GODOWN_STAFF');
      popup.success(
        'Worker Added',
        'They can now log in using their phone number & OTP.',
      );
    },
    onError: (err: any) => {
      popup.error(
        'Could Not Add Worker',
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
          Add factory, godown, or billing staff by phone number. They log in
          with OTP and only see features allowed for their role.
        </Text>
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
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.avatar}>
                  <Users size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.workerName}>{item.name || 'Worker'}</Text>
                  <View style={styles.phoneRow}>
                    <Phone size={12} color={colors.textMuted} />
                    <Text style={styles.workerPhone}>+91 {item.phone}</Text>
                  </View>
                </View>
                <View style={styles.roleBadge}>
                  <Text style={styles.roleBadgeText}>
                    {roleLabel(item.role)}
                  </Text>
                </View>
              </View>

              <View style={styles.cardActions}>
                <View style={styles.activeRow}>
                  <Text style={styles.activeLabel}>
                    {item.isActive ? 'Active Access' : 'Access Paused'}
                  </Text>
                  <Switch
                    value={item.isActive}
                    disabled={updateMutation.isPending}
                    onValueChange={(val) =>
                      updateMutation.mutate({
                        id: item.id,
                        payload: { isActive: val },
                      })
                    }
                    trackColor={{
                      false: colors.border,
                      true: colors.primarySoft,
                    }}
                    thumbColor={item.isActive ? colors.primary : colors.textMuted}
                  />
                </View>

                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => setRemoveTarget(item)}
                >
                  <Trash2 size={15} color={colors.danger} />
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <UserPlus size={28} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Workers Added Yet</Text>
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
        onPress={() => setModalOpen(true)}
      >
        <Plus size={19} color={colors.surface} />
        <Text style={styles.fabText}>Add Worker</Text>
      </TouchableOpacity>

      <Modal
        visible={modalOpen}
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Staff / Worker</Text>
            <TouchableOpacity onPress={() => setModalOpen(false)}>
              <X size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.formScroll}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.label}>Worker Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Suresh Kumar"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>10-Digit Mobile Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 9876543210"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={styles.label}>Select Access Role *</Text>
            <View style={{ gap: spacing.sm }}>
              {ROLE_OPTIONS.map((opt) => {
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
                {addMutation.isPending ? 'Adding...' : 'Add Worker'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <IosConfirmModal
        visible={Boolean(removeTarget)}
        title="Remove Worker?"
        message={`${removeTarget?.name || 'This worker'} will immediately lose access and be signed out.`}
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
});
