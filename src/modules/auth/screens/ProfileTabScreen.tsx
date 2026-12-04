import React from 'react';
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
  BarChart3,
  BellRing,
  Building2,
  ChevronRight,
  Mail,
  Phone,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react-native';
import { getApiOrigin } from '../../../core/api';
import type { RootStackParamList } from '../../../core/navigation/types';
import { colors, fontSize, fontWeight, radius, spacing } from '../../../core/theme';
import { useBranding } from '../../../core/hooks/useBranding';
import { APP_VERSION } from '../../../core/constants/appVersion';
import {
  useBusinessSettings,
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
  const brand = useBranding();

  if ((isLoadingMe && !user) || (isLoadingBusiness && !business)) {
    return (
      <View style={styles.screen}>
        <ProfileTabSkeleton />
      </View>
    );
  }

  const companyName = business?.businessName || user?.name || brand.appName;
  const email = business?.email || user?.email || '';
  const phone = user?.phone ? `+91 ${user.phone}` : '—';
  const logoUrl = business?.logoUrl
    ? business.logoUrl.startsWith('http')
      ? business.logoUrl
      : `${getApiOrigin()}${business.logoUrl}`
    : null;

  const isOwner = !user?.role || user.role === 'OWNER';
  const isOwnerOrManager =
    !user?.role || user.role === 'OWNER' || user.role === 'MANAGER';
  const roleDisplayLabel =
    user?.role === 'MANAGER'
      ? 'Manager'
      : user?.role === 'BILLING_STAFF'
      ? 'Billing Staff'
      : user?.role === 'GODOWN_STAFF'
      ? 'Stock Staff'
      : 'Owner';

  const handleNavigate = (
    screen:
      | 'Account'
      | 'EditProfile'
      | 'Analytics'
      | 'Finance'
      | 'BusinessHub'
      | 'Reminders'
      | 'StaffManagement',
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
        {/* Profile Summary Card — Tap to open the profile page (Account is a
            separate menu row below) */}
        <TouchableOpacity
          style={styles.profileCard}
          activeOpacity={0.8}
          onPress={() => handleNavigate('EditProfile')}
        >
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
            {!isOwner ? (
              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: colors.primarySoft,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: radius.full,
                  marginTop: 2,
                  marginBottom: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: fontWeight.bold,
                    color: colors.primary,
                  }}
                >
                  Position: {roleDisplayLabel}
                </Text>
              </View>
            ) : null}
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
          <ChevronRight size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {/* Settings List — Strictly role-gated */}
        {isOwnerOrManager ? (
          <>
            <Text style={styles.sectionLabel}>ACCOUNT & SETTINGS</Text>
            <View style={styles.menuGroup}>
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
              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => handleNavigate('StaffManagement')}
              >
                <View style={styles.iconBox}>
                  <Users size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Staff Access</Text>
                  <Text style={styles.menuSub}>
                    Add managers, billing & godown staff by phone
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>

              {isOwner ? (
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
                </>
              ) : null}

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
            </View>
          </>
        ) : null}

        {/* Account Tab (All Roles — Privacy Policy, Delete Account & Log Out inside) */}
        <View style={[styles.menuGroup, { marginTop: spacing.lg }]}>
          <TouchableOpacity
            style={styles.menuRow}
            activeOpacity={0.75}
            onPress={() => handleNavigate('Account')}
          >
            <View style={styles.iconBox}>
              <ShieldCheck size={19} color={colors.primary} />
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.menuTitle}>Account</Text>
              <Text style={styles.menuSub}>
                Privacy policy, account deletion &amp; sign out
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.versionFooter}>
          {brand.signature} • v{APP_VERSION}
        </Text>
      </ScrollView>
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
