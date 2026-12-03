import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlaskConical } from 'lucide-react-native';
import type { AxiosError } from 'axios';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../../core/navigation/types';
import { useRemoteAppConfig } from '../../../core/hooks/useRemoteAppConfig';
import { popup } from '../../../core/store/popupStore';
import { colors, fontSize, fontWeight, radius, spacing } from '../../../core/theme';
import {
  AdminPhoneForm,
  AuthButton,
  AuthHeroHeader,
  RoleSwitchButton,
} from '../components';
import { AUTH_COPY } from '../data';
import { useSendOtp } from '../hooks';
import { authStyles } from '../styles';
import type { ApiResponse } from '../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'PhoneLogin'>;
type LoginRole = 'admin' | 'employee';

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

export function PhoneLoginScreen({ navigation }: Props) {
  const [role, setRole] = useState<LoginRole>('admin');
  const [phone, setPhone] = useState('');
  const didAutoFillDemoRef = useRef(false);
  const { data: remoteConfig } = useRemoteAppConfig();
  const { mutate: sendOtp, isPending: isSendingOtp } = useSendOtp();

  const isDemoModeActive = Boolean(
    remoteConfig?.demoReviewerEnabled && remoteConfig?.demoReviewerPhone,
  );
  const demoPhone = (remoteConfig?.demoReviewerPhone || '').replace(/\D/g, '').slice(-10);
  const demoOtp = remoteConfig?.demoReviewerOtp || '';

  useEffect(() => {
    if (isDemoModeActive && demoPhone && !didAutoFillDemoRef.current) {
      didAutoFillDemoRef.current = true;
      setRole('admin');
      setPhone(demoPhone);
    }
  }, [isDemoModeActive, demoPhone]);

  const cleanedPhone = phone.trim();
  const isDemoPhoneMatch = Boolean(
    isDemoModeActive && demoPhone && cleanedPhone === demoPhone,
  );
  const isPhoneValid =
    INDIAN_PHONE_REGEX.test(cleanedPhone) || isDemoPhoneMatch;
  const activeCopy = role === 'admin' ? AUTH_COPY.admin : AUTH_COPY.employee;

  const handlePhoneChange = (value: string) => {
    setPhone(value.replace(/\D/g, '').slice(0, 10));
  };

  const handleContinue = () => {
    if (isSendingOtp) return;

    const cleaned = phone.trim();
    if (!INDIAN_PHONE_REGEX.test(cleaned) && !(isDemoModeActive && cleaned === demoPhone)) {
      popup.error('Invalid Number', AUTH_COPY.errors.invalidPhone);
      return;
    }

    sendOtp(
      { phone: cleaned, loginAs: role === 'employee' ? 'STAFF' : 'OWNER' },
      {
        onSuccess: () => {
          navigation.navigate('OtpVerify', { phone: cleaned });
        },
        onError: err => {
          const axiosErr = err as AxiosError<ApiResponse<null>>;
          const rawMsg = axiosErr.response?.data?.message;
          const msg =
            typeof rawMsg === 'string' && rawMsg.trim()
              ? rawMsg
              : AUTH_COPY.errors.sendOtpFailed;
          popup.error('OTP Request Failed', msg);
        },
      },
    );
  };

  return (
    <View style={authStyles.root}>
      <StatusBar barStyle="dark-content" />

      <AuthHeroHeader
        title={activeCopy.heroTitle}
        subtitle={activeCopy.heroSubtitle}
      />

      <KeyboardAvoidingView
        style={authStyles.sheetWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={authStyles.sheetScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={authStyles.formArea}>
            {isDemoModeActive && demoPhone ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  setRole('admin');
                  setPhone(demoPhone);
                }}
                style={demoStyles.banner}
              >
                <View style={demoStyles.iconWrap}>
                  <FlaskConical size={16} color={colors.primary} />
                </View>
                <View style={demoStyles.textWrap}>
                  <Text style={demoStyles.title}>
                    Demo Mode Active (Pre-filled for Review)
                  </Text>
                  <Text style={demoStyles.subtitle}>
                    Phone: +91 {demoPhone}
                    {demoOtp ? `  •  OTP: ${demoOtp}` : ''}
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}

            <AdminPhoneForm
              phone={phone}
              onChangePhone={handlePhoneChange}
              label={activeCopy.phoneLabel}
              helperText={activeCopy.phoneHelper}
            />
          </View>

          <SafeAreaView edges={['bottom']} style={authStyles.bottomArea}>
            <AuthButton
              title={activeCopy.submitLabel}
              onPress={handleContinue}
              disabled={!isPhoneValid}
              loading={isSendingOtp}
            />

            <View style={authStyles.dividerRow}>
              <View style={authStyles.dividerLine} />
              <Text style={authStyles.dividerText}>OR</Text>
              <View style={authStyles.dividerLine} />
            </View>

            <RoleSwitchButton
              role={role}
              disabled={isSendingOtp}
              onPress={() => {
                setRole(prev => (prev === 'admin' ? 'employee' : 'admin'));
              }}
            />

            <Text style={authStyles.footerText}>{AUTH_COPY.footerNote}</Text>
          </SafeAreaView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const demoStyles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  subtitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: 2,
  },
});
