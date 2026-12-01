import React, { useState } from 'react';
import {
  Image,
  ScrollView,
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
  BarChart3,
  Barcode,
  BellRing,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Factory,
  LogOut,
  Mail,
  Phone,
  SlidersHorizontal,
  Trash2,
  User,
  Users,
  Wallet,
} from 'lucide-react-native';
import { API_ORIGIN } from '../../../core/api';
import { IosConfirmModal } from '../../../core/components/IosConfirmModal';
import type { RootStackParamList } from '../../../core/navigation/types';
import { authStore } from '../../../core/store/authStore';
import { popup } from '../../../core/store/popupStore';
import { colors, fontSize, fontWeight, radius, spacing } from '../../../core/theme';
import {
  useBusinessSettings,
  useDeleteAccount,
  useLogout,
  useMe,
} from '../hooks';
import { ProfileTabSkeleton } from '../skeletons';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type ProfileTabScreenProps = {
  onCloseDrawer?: () => void;
};

export function ProfileTabScreen({ onCloseDrawer }: ProfileTabScreenProps = {}) {
  const navigation = useNavigation<NavProp>();
  const { data: user, isLoading: isLoadingMe } = useMe();
  const { data: business, isLoading: isLoadingBusiness } = useBusinessSettings();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const { mutate: deleteAccount, isPending: isDeletingAccount } =
    useDeleteAccount();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  if ((isLoadingMe && !user) || (isLoadingBusiness && !business)) {
    return (
      <View style={styles.screen}>
        <ProfileTabSkeleton />
      </View>
    );
  }

  const isOwnerOrManager =
    !user?.role || user.role === 'OWNER' || user.role === 'MANAGER';
  const isOwner = !user?.role || user.role === 'OWNER';

  const modules = {
    manufacturing: business?.enabledModules?.manufacturing !== false,
    returnsDamage: business?.enabledModules?.returnsDamage !== false,
    grnDispatch: business?.enabledModules?.grnDispatch !== false,
    analytics: business?.enabledModules?.analytics !== false,
  };
  const showOperationsSection = true;

  const companyName =
    business?.businessName || user?.name || 'WishBox Inventory';
  const email = business?.email || user?.email || '';
  const phone = user?.phone ? `+91 ${user.phone}` : '—';
  const logoUrl = business?.logoUrl
    ? business.logoUrl.startsWith('http')
      ? business.logoUrl
      : `${API_ORIGIN}${business.logoUrl}`
    : null;

  const handleConfirmLogout = () => {
    setLogoutModalOpen(false);
    logout(undefined, {
      onSettled: () => {
        authStore.logout();
      },
    });
  };

  const handleConfirmDeleteAccount = () => {
    setDeleteModalOpen(false);
    deleteAccount(undefined, {
      onError: (err: any) => {
        popup.error(
          'Deletion Failed',
          err?.response?.data?.message || 'Could not delete account right now.',
        );
      },
    });
  };

  const handleNavigate = (
    screen:
      | 'Analytics'
      | 'EditProfile'
      | 'Finance'
      | 'BusinessHub'
      | 'Reminders'
      | 'ManageModules'
      | 'StaffManagement'
      | 'BarcodeLookup'
      | 'Manufacturing'
      | 'ReturnsDamage'
      | 'GrnForm',
  ) => {
    onCloseDrawer?.();
    navigation.navigate(screen);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Summary Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            {logoUrl ? (
              <Image
                source={{ uri: logoUrl }}
                style={styles.avatarImg}
                resizeMode="cover"
              />
            ) : (
              <Building2 size={28} color={colors.primary} />
            )}
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.companyName} numberOfLines={1}>
              {companyName}
            </Text>
            <View style={styles.metaRow}>
              <Phone size={12} color={colors.textSecondary} />
              <Text style={styles.metaText}>{phone}</Text>
            </View>
            {email ? (
              <View style={styles.metaRow}>
                <Mail size={12} color={colors.textSecondary} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {email}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Factory & Operations */}
        {showOperationsSection ? (
          <>
            <Text style={styles.sectionLabel}>FACTORY & OPERATIONS</Text>
            <View style={[styles.menuGroup, { marginBottom: spacing.md }]}>
              {modules.manufacturing ? (
                <TouchableOpacity
                  style={styles.menuRow}
                  activeOpacity={0.75}
                  onPress={() => handleNavigate('Manufacturing')}
                >
                  <View style={styles.iconBox}>
                    <Factory size={19} color={colors.primary} />
                  </View>
                  <View style={styles.menuInfo}>
                    <Text style={styles.menuTitle}>Manufacturing</Text>
                    <Text style={styles.menuSub}>
                      Production batches & raw material usage
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}

              {modules.manufacturing && modules.returnsDamage ? (
                <View style={styles.divider} />
              ) : null}

              {modules.returnsDamage ? (
                <TouchableOpacity
                  style={styles.menuRow}
                  activeOpacity={0.75}
                  onPress={() => handleNavigate('ReturnsDamage')}
                >
                  <View style={styles.iconBox}>
                    <AlertTriangle size={19} color={colors.primary} />
                  </View>
                  <View style={styles.menuInfo}>
                    <Text style={styles.menuTitle}>Returns & Damage</Text>
                    <Text style={styles.menuSub}>
                      Wastage, damaged stock & customer returns
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}

              {(modules.manufacturing || modules.returnsDamage) &&
              modules.grnDispatch ? (
                <View style={styles.divider} />
              ) : null}

              {modules.grnDispatch ? (
                <TouchableOpacity
                  style={styles.menuRow}
                  activeOpacity={0.75}
                  onPress={() => handleNavigate('GrnForm')}
                >
                  <View style={styles.iconBox}>
                    <ClipboardCheck size={19} color={colors.primary} />
                  </View>
                  <View style={styles.menuInfo}>
                    <Text style={styles.menuTitle}>Receive Maal (GRN)</Text>
                    <Text style={styles.menuSub}>
                      Incoming supplier goods & stock receipts
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}

              {modules.manufacturing ||
              modules.returnsDamage ||
              modules.grnDispatch ? (
                <View style={styles.divider} />
              ) : null}

              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('BarcodeLookup')}
              >
                <View style={styles.iconBox}>
                  <Barcode size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Barcode & QR Labels</Text>
                  <Text style={styles.menuSub}>
                    Scan product codes & share printable QR labels
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </>
        ) : null}

        {/* Settings List */}
        <Text style={styles.sectionLabel}>ACCOUNT & SETTINGS</Text>
        <View style={styles.menuGroup}>
          {isOwnerOrManager && modules.analytics ? (
            <>
              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('Analytics')}
              >
                <View style={styles.iconBox}>
                  <BarChart3 size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Analytics & Excel</Text>
                  <Text style={styles.menuSub}>
                    Business insights & report downloads
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>

              <View style={styles.divider} />
            </>
          ) : null}

          {isOwnerOrManager ? (
            <>
              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('Finance')}
              >
                <View style={styles.iconBox}>
                  <Wallet size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Finance</Text>
                  <Text style={styles.menuSub}>
                    Pending payments & financial overview
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>

              <View style={styles.divider} />
            </>
          ) : null}

          <TouchableOpacity
            style={styles.menuRow}
            activeOpacity={0.75}
            onPress={() => handleNavigate('EditProfile')}
          >
            <View style={styles.iconBox}>
              <User size={19} color={colors.primary} />
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.menuTitle}>Edit Profile</Text>
              <Text style={styles.menuSub}>
                Company logo, name & email address
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>

          {isOwnerOrManager ? (
            <>
              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('BusinessHub')}
              >
                <View style={styles.iconBox}>
                  <Building2 size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Business & Billing</Text>
                  <Text style={styles.menuSub}>
                    Info, bank, stamp, QR & sample PDF
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('StaffManagement')}
              >
                <View style={styles.iconBox}>
                  <Users size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Staff & Worker Access</Text>
                  <Text style={styles.menuSub}>
                    Add managers, billing & godown staff
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('Reminders')}
              >
                <View style={styles.iconBox}>
                  <BellRing size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Reminders</Text>
                  <Text style={styles.menuSub}>
                    Payment & low stock alerts
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('ManageModules')}
              >
                <View style={styles.iconBox}>
                  <SlidersHorizontal size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Manage App Modules</Text>
                  <Text style={styles.menuSub}>
                    Turn features ON or OFF anytime
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </>
          ) : null}
        </View>

        {/* Logout & Delete Account */}
        <View style={styles.logoutGroup}>
          <TouchableOpacity
            style={styles.menuRow}
            activeOpacity={0.75}
            onPress={() => setLogoutModalOpen(true)}
            disabled={isLoggingOut}
          >
            <View style={styles.logoutIconBox}>
              <LogOut size={19} color={colors.danger} />
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.logoutText}>
                {isLoggingOut ? 'Logging out...' : 'Log Out'}
              </Text>
              <Text style={styles.menuSub}>Sign out from this device</Text>
            </View>
          </TouchableOpacity>

          {isOwner ? (
            <>
              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => setDeleteModalOpen(true)}
                disabled={isDeletingAccount}
              >
                <View style={styles.logoutIconBox}>
                  <Trash2 size={19} color={colors.danger} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.logoutText}>
                    {isDeletingAccount ? 'Deleting account...' : 'Delete Account'}
                  </Text>
                  <Text style={styles.menuSub}>
                    Deactivate account & sign out all devices
                  </Text>
                </View>
              </TouchableOpacity>
            </>
          ) : null}
        </View>

        <Text style={styles.versionFooter}>Inventory App • v1.0.1</Text>
      </ScrollView>

      <IosConfirmModal
        visible={logoutModalOpen}
        title="Log Out"
        message="Are you sure you want to log out from your account?"
        confirmText="Log Out"
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />

      <IosConfirmModal
        visible={deleteModalOpen}
        title="Delete Account?"
        message="Your account will be deactivated and signed out from all devices. Are you sure you want to continue?"
        confirmText="Delete Account"
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDeleteAccount}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  avatarWrap: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  profileInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  metaText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    flex: 1,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textMuted,
    letterSpacing: 0.6,
    marginTop: spacing.lg,
    marginBottom: spacing.xs + 2,
    marginLeft: 2,
  },
  menuGroup: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginLeft: spacing.md + 40 + spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuInfo: {
    flex: 1,
  },
  menuTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  menuSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  logoutGroup: {
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  logoutIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.danger,
  },
  versionFooter: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
