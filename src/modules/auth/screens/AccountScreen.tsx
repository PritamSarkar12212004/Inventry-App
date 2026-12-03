import React, { useState } from 'react';
import {
  Linking,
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
  Building2,
  ChevronRight,
  ExternalLink,
  Headphones,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react-native';
import { getApiOrigin } from '../../../core/api';
import { IosConfirmModal } from '../../../core/components/IosConfirmModal';
import { SkeletonImage } from '../../../core/components/SkeletonImage';
import { useRemoteAppConfig } from '../../../core/hooks/useRemoteAppConfig';
import { useBranding } from '../../../core/hooks/useBranding';
import { APP_VERSION } from '../../../core/constants/appVersion';
import type { RootStackParamList } from '../../../core/navigation/types';
import { authStore } from '../../../core/store/authStore';
import { popup } from '../../../core/store/popupStore';
import { colors, fontSize, fontWeight, radius, spacing } from '../../../core/theme';
import { useBusinessSettings, useLogout, useMe } from '../hooks';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function AccountScreen() {
  const navigation = useNavigation<NavProp>();
  const { data: user } = useMe();
  const { data: business } = useBusinessSettings();
  const { data: remoteConfig } = useRemoteAppConfig();
  const brand = useBranding();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const isOwner = !user?.role || user.role === 'OWNER';

  const companyName = business?.businessName || user?.name || 'BillKarta';
  const email = business?.email || user?.email || '';
  const phone = user?.phone ? `+91 ${user.phone}` : '—';
  const logoUrl = business?.logoUrl
    ? business.logoUrl.startsWith('http')
      ? business.logoUrl
      : `${getApiOrigin()}${business.logoUrl}`
    : null;

  const roleDisplayLabel =
    user?.role === 'MANAGER'
      ? 'Manager'
      : user?.role === 'BILLING_STAFF'
      ? 'Billing Staff'
      : user?.role === 'GODOWN_STAFF'
      ? 'Stock Staff'
      : 'Owner';

  const handleConfirmLogout = () => {
    setLogoutModalOpen(false);
    logout(undefined, {
      onSettled: () => {
        authStore.logout();
      },
    });
  };

  const handleOpenExternalUrl = async (url: string, label: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      popup.error(
        'Unable to Open Link',
        `Could not open ${label} in your browser.`,
      );
    }
  };

  const handleOpenPrivacyPolicy = () => {
    void handleOpenExternalUrl(
      `${getApiOrigin()}/privacy-policy`,
      'Privacy Policy',
    );
  };

  const handleOpenDeleteAccount = () => {
    const queryParts: string[] = [];
    if (user?.phone) {
      queryParts.push(`phone=${encodeURIComponent(user.phone)}`);
    }
    if (companyName) {
      queryParts.push(`name=${encodeURIComponent(companyName)}`);
    }
    const qs = queryParts.join('&');
    const url = `${getApiOrigin()}/delete-account${qs ? `?${qs}` : ''}`;
    void handleOpenExternalUrl(url, 'Account Deletion page');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Account Summary Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            {logoUrl ? (
              <SkeletonImage
                uri={logoUrl}
                style={styles.avatarImg}
                resizeMode="cover"
                borderRadius={radius.md}
              />
            ) : (
              <Building2 size={26} color={colors.primary} />
            )}
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.companyName} numberOfLines={1}>
              {companyName}
            </Text>
            {user?.role && user.role !== 'OWNER' ? (
              <View style={styles.rolePill}>
                <Text style={styles.rolePillText}>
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
        </View>

        {/* Edit Profile (Owner only) */}
        {isOwner ? (
          <>
            <Text style={styles.sectionLabel}>PROFILE</Text>
            <View style={styles.menuGroup}>
              <TouchableOpacity
                style={styles.menuRow}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <View style={styles.iconBox}>
                  <User size={19} color={colors.primary} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>Edit Profile</Text>
                  <Text style={styles.menuSub}>
                    Company logo, name &amp; email address
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </>
        ) : null}

        {/* Help & Support */}
        <Text style={styles.sectionLabel}>HELP &amp; SUPPORT</Text>
        <View style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuRow}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('Support')}
          >
            <View style={styles.iconBox}>
              <Headphones size={19} color={colors.primary} />
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.menuTitle}>Help &amp; Support</Text>
              <Text style={styles.menuSub} numberOfLines={1}>
                {remoteConfig?.branding?.supportEmail ||
                  remoteConfig?.branding?.supportPhone ||
                  'Contact support, WhatsApp & raise tickets'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Legal & Privacy */}
        <Text style={styles.sectionLabel}>LEGAL &amp; PRIVACY</Text>
        <View style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuRow}
            activeOpacity={0.75}
            onPress={handleOpenPrivacyPolicy}
          >
            <View style={styles.iconBox}>
              <ShieldCheck size={19} color={colors.primary} />
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.menuTitle}>Privacy Policy</Text>
              <Text style={styles.menuSub}>
                How {brand.appName} protects your data
              </Text>
            </View>
            <ExternalLink size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuRow}
            activeOpacity={0.75}
            onPress={handleOpenDeleteAccount}
          >
            <View style={styles.dangerIconBox}>
              <Trash2 size={19} color={colors.danger} />
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.dangerTitle}>Delete Account</Text>
              <Text style={styles.menuSub}>
                Request permanent account deletion on web
              </Text>
            </View>
            <ExternalLink size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <Text style={styles.sectionLabel}>SESSION</Text>
        <View style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuRow}
            activeOpacity={0.75}
            onPress={() => setLogoutModalOpen(true)}
            disabled={isLoggingOut}
          >
            <View style={styles.dangerIconBox}>
              <LogOut size={19} color={colors.danger} />
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.dangerTitle}>
                {isLoggingOut ? 'Logging out...' : 'Log Out'}
              </Text>
              <Text style={styles.menuSub}>Sign out from this device</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionFooter}>
          {brand.signature} • v{APP_VERSION}
        </Text>
      </ScrollView>

      <IosConfirmModal
        visible={logoutModalOpen}
        title="Log Out"
        message="Are you sure you want to log out from your account?"
        confirmText="Log Out"
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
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
    width: 58,
    height: 58,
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
  rolePill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
    marginTop: 2,
    marginBottom: 4,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.primary,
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
  dangerIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerBg,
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
  dangerTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.danger,
  },
  menuSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  versionFooter: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
