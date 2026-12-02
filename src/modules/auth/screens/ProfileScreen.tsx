import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import {
  ArrowLeft,
  AtSign,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileBadge2,
  Image as ImageIcon,
  Landmark,
  LogOut,
  Mail,
  MapPin,
  PenTool,
  Phone,
  QrCode,
  Trash2,
  UploadCloud,
  User,
  X,
} from 'lucide-react-native';
import {
  safeLaunchCamera,
  safeLaunchImageLibrary,
} from '../../../core/util/safeImagePicker';
import type { AxiosError } from 'axios';
import { getApiOrigin } from '../../../core/api';
import { IosLoader } from '../../../core/components/IosLoader';
import { SkeletonImage } from '../../../core/components/SkeletonImage';
import { authStore, useAuthStore } from '../../../core/store/authStore';
import { popup } from '../../../core/store/popupStore';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../../../core/theme';
import { compressImageUri } from '../../../core/util/imageCompressor';
import {
  AuthButton,
  AuthInput,
  CompanyLogoPicker,
  ProfileHeader,
} from '../components';
import { AUTH_COPY } from '../data';
import { useLogout, useMe, useSaveProfile } from '../hooks';
import { useBusinessSettings } from '../../settings/hooks';
import { ProfileFormSkeleton } from '../skeletons';
import { profileStyles } from '../styles';
import type { ApiResponse } from '../types';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

type OnboardingStep = 1 | 2 | 3;
type PaymentTab = 'GST_UPI' | 'NON_GST_UPI' | 'BANK';
type SheetTarget = 'STAMP' | 'GST_QR' | 'NON_GST_QR' | null;

const STEP_TITLES: Record<OnboardingStep, string> = {
  1: 'Business Profile',
  2: 'Address & Tax',
  3: 'Stamp & Payment',
};

const ACCOUNT_TYPE_OPTIONS = [
  {
    value: 'Saving Account',
    subtitle: 'Personal or sole-proprietor savings bank account',
  },
  {
    value: 'Current Account',
    subtitle: 'Standard business & high-volume transaction account',
  },
  {
    value: 'Overdraft (OD) Account',
    subtitle: 'Credit-backed account against deposits or collateral',
  },
  {
    value: 'Cash Credit (CC) Account',
    subtitle: 'Working capital facility against inventory or receivables',
  },
  {
    value: 'Salary Account',
    subtitle: 'Zero-balance payroll bank account',
  },
  {
    value: 'Business Account',
    subtitle: 'Dedicated commercial or MSME banking account',
  },
] as const;

function resolveMediaUrl(raw?: string | null): string | null {
  if (!raw) return null;
  if (
    raw.startsWith('http') ||
    raw.startsWith('file:') ||
    raw.startsWith('content:')
  ) {
    return raw;
  }
  return `${getApiOrigin()}${raw}`;
}

export function ProfileScreen() {
  const route = useRoute();
  const isEditMode = route.name === 'EditProfile';
  const { isProfileCompleted } = useAuthStore();
  const { data: user, isLoading: isLoadingMe, isFetching: isFetchingMe } = useMe();
  const {
    data: business,
    isLoading: isLoadingBusiness,
    isFetching: isFetchingBusiness,
  } = useBusinessSettings();
  const { mutate: saveProfile, isPending: isSaving } = useSaveProfile();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();

  const [step, setStep] = useState<OnboardingStep>(1);
  const [paymentTab, setPaymentTab] = useState<PaymentTab>('GST_UPI');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [sheetTarget, setSheetTarget] = useState<SheetTarget>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', e => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Step 1
  const [companyName, setCompanyName] = useState('');
  const [proprietorName, setProprietorName] = useState('');
  const [email, setEmail] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [hasPickedLogo, setHasPickedLogo] = useState(false);

  // Step 2
  const [address, setAddress] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [stateCode, setStateCode] = useState('27');
  const [hasGstRegistration, setHasGstRegistration] = useState(true);
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');

  // Step 3
  const [stampUri, setStampUri] = useState<string | null>(null);
  const [hasPickedStamp, setHasPickedStamp] = useState(false);
  const [qrUri, setQrUri] = useState<string | null>(null);
  const [hasPickedQr, setHasPickedQr] = useState(false);
  const [nonGstQrUri, setNonGstQrUri] = useState<string | null>(null);
  const [hasPickedNonGstQr, setHasPickedNonGstQr] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [nonGstUpiId, setNonGstUpiId] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountType, setAccountType] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const accountTypeSheetRef = useRef<BottomSheetModal>(null);
  const accountTypeSnapPoints = useMemo(() => ['55%'], []);
  const renderAccountTypeBackdrop = useCallback(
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
  const openAccountTypeSheet = useCallback(() => {
    Keyboard.dismiss();
    accountTypeSheetRef.current?.present();
  }, []);
  const closeAccountTypeSheet = useCallback(() => {
    accountTypeSheetRef.current?.dismiss();
  }, []);

  useEffect(() => {
    const cleanDefault = (val?: string | null) => {
      const s = String(val || '').trim();
      if (
        !isEditMode &&
        (s.toLowerCase() === 'wishbox' || s.toLowerCase() === 'wishbox admin')
      ) {
        return '';
      }
      return s;
    };
    setCompanyName(
      prev =>
        prev ||
        cleanDefault(business?.businessName) ||
        cleanDefault(user?.name) ||
        '',
    );
    setProprietorName(prev => prev || business?.proprietorName || '');
    setEmail(prev => prev || business?.email || user?.email || '');
    setBusinessPhone(prev => prev || business?.phone || user?.phone || '');
    setAddress(prev => prev || business?.address || '');
    if (business?.state) setStateName(prev => prev || business.state || '');
    if (business?.stateCode) {
      setStateCode(prev => prev || business.stateCode || '');
    }
    if (business?.gstin) setGstin(prev => prev || business.gstin || '');
    if (business?.pan) setPan(prev => prev || business.pan || '');
    if (business?.upiId) setUpiId(prev => prev || business.upiId || '');
    if (business?.nonGstUpiId) {
      setNonGstUpiId(prev => prev || business.nonGstUpiId || '');
    }
    if (business?.bankDetails?.bankName) {
      setBankName(prev => prev || business.bankDetails?.bankName || '');
    }
    if (business?.bankDetails?.accountType) {
      setAccountType(prev => prev || business.bankDetails?.accountType || '');
    }
    if (business?.bankDetails?.accountHolderName) {
      setAccountHolderName(
        prev => prev || business.bankDetails?.accountHolderName || '',
      );
    }
    if (business?.bankDetails?.accountNumber) {
      setAccountNumber(
        prev => prev || business.bankDetails?.accountNumber || '',
      );
    }
    if (business?.bankDetails?.ifscCode) {
      setIfscCode(prev => prev || business.bankDetails?.ifscCode || '');
    }
    if (!hasPickedLogo && business?.logoUrl) {
      setLogoUri(resolveMediaUrl(business.logoUrl));
    }
    if (!hasPickedStamp && business?.stampUrl) {
      setStampUri(resolveMediaUrl(business.stampUrl));
    }
    if (!hasPickedQr && business?.paymentQrUrl) {
      setQrUri(resolveMediaUrl(business.paymentQrUrl));
    }
    if (!hasPickedNonGstQr && business?.nonGstPaymentQrUrl) {
      setNonGstQrUri(resolveMediaUrl(business.nonGstPaymentQrUrl));
    }
  }, [
    isEditMode,
    user,
    business,
    hasPickedLogo,
    hasPickedStamp,
    hasPickedQr,
    hasPickedNonGstQr,
  ]);

  const isLoadingInitial =
    isLoadingMe ||
    isLoadingBusiness ||
    (!user && isFetchingMe) ||
    (!business && isFetchingBusiness);
  const isBusy = isSaving || isLoggingOut;
  const isEmailValid = EMAIL_REGEX.test(email.trim());
  const hasLogo = Boolean(logoUri);
  const initialEditName = (business?.businessName || user?.name || '').trim();
  const initialEditEmail = (business?.email || user?.email || '').trim();
  const hasEditProfileChanges =
    hasPickedLogo ||
    companyName.trim() !== initialEditName ||
    email.trim() !== initialEditEmail;
  const canSaveEditMode =
    companyName.trim().length >= 2 &&
    isEmailValid &&
    hasLogo &&
    hasEditProfileChanges;

  const handleSelectLogo = (uri: string) => {
    setHasPickedLogo(true);
    setLogoUri(uri);
  };

  const handlePickImage = async (
    target: 'STAMP' | 'GST_QR' | 'NON_GST_QR',
    source: 'GALLERY' | 'CAMERA' = 'GALLERY',
  ) => {
    const pickerFn = source === 'CAMERA' ? safeLaunchCamera : safeLaunchImageLibrary;
    const result = await pickerFn({
      mediaType: 'photo',
      quality: 0.9,
      maxWidth: 1200,
      maxHeight: 1200,
      selectionLimit: 1,
    });
    const picked = result.assets?.[0]?.uri;
    if (!picked) return;
    const compressed = await compressImageUri(picked);
    if (target === 'STAMP') {
      setHasPickedStamp(true);
      setStampUri(compressed);
    } else if (target === 'GST_QR') {
      setHasPickedQr(true);
      setQrUri(compressed);
    } else {
      setHasPickedNonGstQr(true);
      setNonGstQrUri(compressed);
    }
  };

  const handleGstinChange = (val: string) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
    setGstin(clean);
    if (clean.length >= 12 && !pan.trim()) {
      setPan(clean.slice(2, 12));
    }
  };

  const validateStep1 = (): boolean => {
    if (!hasLogo) {
      popup.error('Logo Required', 'Please upload your company logo.');
      return false;
    }
    if (companyName.trim().length < 2) {
      popup.error('Company Name Required', 'Please enter your company name.');
      return false;
    }
    if (proprietorName.trim().length < 2) {
      popup.error(
        'Owner Name Required',
        'Please enter the proprietor / owner name.',
      );
      return false;
    }
    if (!isEmailValid) {
      popup.error('Invalid Email', 'Please enter a valid business email.');
      return false;
    }
    if (businessPhone.replace(/\D/g, '').length < 10) {
      popup.error(
        'Phone Required',
        'Please enter a valid 10-digit business phone number.',
      );
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (address.trim().length < 5) {
      popup.error(
        'Address Required',
        'Please enter your full business address for invoices.',
      );
      return false;
    }
    if (!stateName.trim()) {
      popup.error('State Required', 'Please enter your business state.');
      return false;
    }
    if (hasGstRegistration && gstin.trim().length !== 15) {
      popup.error(
        'Valid GSTIN Required',
        'Please enter a valid GSTIN, or turn off GST Registered for Non-GST.',
      );
      return false;
    }
    return true;
  };

  useEffect(() => {
    if (!hasGstRegistration && paymentTab === 'GST_UPI') {
      setPaymentTab('NON_GST_UPI');
    }
  }, [hasGstRegistration, paymentTab]);

  const validateStep3 = (): boolean => {
    if (!stampUri) {
      popup.error(
        'Stamp / Signature Required',
        'Please upload your company stamp or signature image.',
      );
      return false;
    }
    const hasUpiOrQr = hasGstRegistration
      ? Boolean(upiId.trim() || qrUri || nonGstUpiId.trim() || nonGstQrUri)
      : Boolean(nonGstUpiId.trim() || nonGstQrUri);
    if (!hasUpiOrQr) {
      popup.error(
        'Payment QR / UPI Required',
        hasGstRegistration
          ? 'Please add at least one Payment QR or UPI ID (GST or Non-GST).'
          : 'Please add your Non-GST Payment QR or UPI ID.',
      );
      return false;
    }
    const requiredBankFields: Array<[string, string]> = [
      [bankName, 'Bank Name'],
      [accountType, 'Account Type'],
      [accountHolderName, 'Account Holder Name'],
      [accountNumber, 'Account Number'],
      [ifscCode, 'IFSC Code'],
    ];
    const missingBankField = requiredBankFields.find(([val]) => !val.trim());
    if (missingBankField) {
      setPaymentTab('BANK');
      popup.error(
        'Bank Details Required',
        `Please enter your ${missingBankField[1]} to complete setup.`,
      );
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleCompleteOnboarding = () => {
    if (isBusy) return;
    if (!validateStep1() || !validateStep2() || !validateStep3()) return;

    saveProfile(
      {
        companyName: companyName.trim(),
        email: email.trim(),
        localLogoUri: hasPickedLogo ? logoUri : null,
        proprietorName: proprietorName.trim(),
        phone: businessPhone.replace(/\D/g, '').slice(-10),
        address: address.trim(),
        state: stateName.trim(),
        stateCode: stateCode.trim() || '27',
        gstin: hasGstRegistration ? gstin.trim().toUpperCase() : null,
        pan: pan.trim() ? pan.trim().toUpperCase() : null,
        upiId: hasGstRegistration ? upiId.trim() : '',
        nonGstUpiId: nonGstUpiId.trim(),
        bankDetails: {
          bankName: bankName.trim(),
          accountType: accountType.trim(),
          accountHolderName: accountHolderName.trim(),
          accountNumber: accountNumber.trim(),
          ifscCode: ifscCode.trim().toUpperCase(),
        },
        localStampUri: hasPickedStamp ? stampUri : null,
        localQrUri: hasGstRegistration && hasPickedQr ? qrUri : null,
        localNonGstQrUri: hasPickedNonGstQr ? nonGstQrUri : null,
      },
      {
        onSuccess: async () => {
          await authStore.completeProfile();
        },
        onError: err => {
          const axiosErr = err as AxiosError<ApiResponse<null>>;
          popup.error(
            'Setup Failed',
            axiosErr.response?.data?.message ||
              'Could not save business setup. Please try again.',
          );
        },
      },
    );
  };

  const handleSaveEditMode = () => {
    if (isBusy) return;
    if (!hasLogo) {
      popup.error('Logo Required', 'Please upload your company logo.');
      return;
    }
    if (!canSaveEditMode) {
      popup.error(
        'Invalid Input',
        'Please enter a valid company name and email address.',
      );
      return;
    }

    saveProfile(
      {
        companyName: companyName.trim(),
        email: email.trim(),
        localLogoUri: hasPickedLogo ? logoUri : null,
      },
      {
        onSuccess: async () => {
          setHasPickedLogo(false);
          popup.success(
            'Profile Updated',
            'Company profile saved successfully.',
          );
        },
        onError: err => {
          const axiosErr = err as AxiosError<ApiResponse<null>>;
          popup.error(
            'Save Failed',
            axiosErr.response?.data?.message || 'Could not save profile.',
          );
        },
      },
    );
  };

  // Edit Profile Mode (from Drawer)
  if (isEditMode) {
    return (
      <SafeAreaView style={profileStyles.root} edges={['bottom']}>
        <ProfileHeader
          title={AUTH_COPY.profile.title}
          subtitle={AUTH_COPY.profile.subtitle}
          includeTopSafeArea={false}
        />

        <KeyboardAvoidingView
          style={profileStyles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {isLoadingInitial ? (
            <ProfileFormSkeleton />
          ) : (
            <ScrollView
              contentContainerStyle={profileStyles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <CompanyLogoPicker
                logoUri={logoUri}
                hint={AUTH_COPY.profile.logoHint}
                onSelectLogo={handleSelectLogo}
              />

              <View style={profileStyles.formArea}>
                <AuthInput
                  label={AUTH_COPY.profile.companyNameLabel}
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder={AUTH_COPY.profile.companyNamePlaceholder}
                  leftIcon={<Building2 size={18} color={colors.textMuted} />}
                />

                <AuthInput
                  label={AUTH_COPY.profile.emailLabel}
                  value={email}
                  onChangeText={setEmail}
                  placeholder={AUTH_COPY.profile.emailPlaceholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<Mail size={18} color={colors.textMuted} />}
                />

                <AuthInput
                  label={AUTH_COPY.profile.phoneLabel}
                  value={user?.phone ? `+91 ${user.phone}` : '—'}
                  editable={false}
                  leftIcon={<Phone size={18} color={colors.textMuted} />}
                />
              </View>

              <View style={profileStyles.bottomActions}>
                <AuthButton
                  title={AUTH_COPY.profile.saveLabel}
                  onPress={handleSaveEditMode}
                  disabled={!canSaveEditMode || isLoggingOut}
                  loading={isSaving}
                />
              </View>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {/* Modern Minimal Top Bar with Pill Step Indicator */}
      <View style={styles.topBar}>
        <View style={styles.topBarRow}>
          <View style={styles.dotsRow}>
            {([1, 2, 3] as OnboardingStep[]).map(s => {
              const isActive = s === step;
              const isDone = s < step;
              return (
                <View
                  key={s}
                  style={[
                    styles.stepDot,
                    isDone && styles.stepDotDone,
                    isActive && styles.stepDotActive,
                  ]}
                />
              );
            })}
            <Text style={styles.stepCounter}>{step} / 3</Text>
          </View>

          {!isProfileCompleted ? (
            <TouchableOpacity
              style={styles.signOutBtn}
              onPress={() => logout()}
              disabled={isBusy}
              activeOpacity={0.75}
            >
              {isLoggingOut ? (
                <IosLoader size={14} color={colors.danger} />
              ) : (
                <>
                  <LogOut size={14} color={colors.danger} />
                  <Text style={styles.signOutText}>Sign Out</Text>
                </>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {isLoadingInitial ? (
          <ProfileFormSkeleton />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Clean Single Title */}
            <Text style={styles.heroTitle}>{STEP_TITLES[step]}</Text>

            {/* STEP 1: COMPANY IDENTITY */}
            {step === 1 ? (
              <View style={styles.cardsStack}>
                <View style={styles.logoWrap}>
                  <CompanyLogoPicker
                    logoUri={logoUri}
                    hint="Upload Company Logo *"
                    onSelectLogo={handleSelectLogo}
                  />
                </View>

                <View style={styles.sectionBlock}>
                  <View style={styles.inputsGap}>
                    <AuthInput
                      label="Company / Business Name *"
                      value={companyName}
                      onChangeText={setCompanyName}
                      placeholder="Enter company name"
                      leftIcon={
                        <Building2 size={18} color={colors.textMuted} />
                      }
                    />

                    <AuthInput
                      label="Owner / Proprietor Name *"
                      value={proprietorName}
                      onChangeText={setProprietorName}
                      placeholder="Enter proprietor name"
                      leftIcon={<User size={18} color={colors.textMuted} />}
                    />

                    <AuthInput
                      label="Business Email *"
                      value={email}
                      onChangeText={setEmail}
                      placeholder="Enter business email"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      leftIcon={<Mail size={18} color={colors.textMuted} />}
                    />

                    <AuthInput
                      label="Business Phone *"
                      value={businessPhone}
                      onChangeText={setBusinessPhone}
                      placeholder="10-digit mobile number"
                      keyboardType="phone-pad"
                      maxLength={10}
                      leftIcon={<Phone size={18} color={colors.textMuted} />}
                    />
                  </View>
                </View>
              </View>
            ) : null}

            {/* STEP 2: ADDRESS & TAX */}
            {step === 2 ? (
              <View style={styles.cardsStack}>
                <View style={styles.sectionBlock}>
                  <View style={styles.inputsGap}>
                    <AuthInput
                      label="Full Business Address *"
                      value={address}
                      onChangeText={setAddress}
                      placeholder="Enter business address"
                      multiline
                      leftIcon={<MapPin size={18} color={colors.textMuted} />}
                    />

                    <View style={styles.twoColRow}>
                      <View style={styles.flex2}>
                        <AuthInput
                          label="State *"
                          value={stateName}
                          onChangeText={setStateName}
                          placeholder="Enter state"
                        />
                      </View>
                      <View style={styles.flex1}>
                        <AuthInput
                          label="Code"
                          value={stateCode}
                          onChangeText={setStateCode}
                          placeholder="Enter code"
                          keyboardType="number-pad"
                          maxLength={2}
                        />
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.sectionDivider} />

                <View style={styles.sectionBlock}>
                  <View style={styles.gstHeaderRow}>
                    <View style={styles.gstTextCol}>
                      <Text style={styles.gstTitle}>
                        GST Registered Business
                      </Text>
                      <Text style={styles.gstSub}>
                        Turn on if you issue GST tax invoices
                      </Text>
                    </View>
                    <Switch
                      value={hasGstRegistration}
                      onValueChange={setHasGstRegistration}
                      trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                      thumbColor={
                        hasGstRegistration ? colors.primary : '#F8FAFC'
                      }
                    />
                  </View>

                  {hasGstRegistration ? (
                    <View style={[styles.inputsGap, styles.mt16]}>
                      <AuthInput
                        label="GSTIN *"
                        value={gstin}
                        onChangeText={handleGstinChange}
                        placeholder="Enter 15-digit GSTIN"
                        autoCapitalize="characters"
                        maxLength={15}
                        leftIcon={
                          <FileBadge2 size={18} color={colors.textMuted} />
                        }
                      />
                      <AuthInput
                        label="PAN Number (Optional)"
                        value={pan}
                        onChangeText={v =>
                          setPan(v.toUpperCase().slice(0, 10))
                        }
                        placeholder="Enter 10-character PAN"
                        autoCapitalize="characters"
                        maxLength={10}
                      />
                    </View>
                  ) : (
                    <View style={styles.softBlueBox}>
                      <Text style={styles.softBlueText}>
                        Non-GST invoices will be created by default. You can
                        enable GST anytime later in Business Settings.
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ) : null}

            {/* STEP 3: STAMP & PAYMENT */}
            {step === 3 ? (
              <View style={styles.cardsStack}>
                <View style={styles.sectionBlock}>
                  <Text style={styles.cardLabel}>STAMP & SIGNATURE *</Text>
                  <TouchableOpacity
                    style={[
                      styles.sigCanvas,
                      stampUri ? styles.sigCanvasFilled : undefined,
                    ]}
                    activeOpacity={0.85}
                    onPress={() => setSheetTarget('STAMP')}
                  >
                    {stampUri ? (
                      <>
                        <SkeletonImage
                          uri={stampUri}
                          containerStyle={styles.sigImage}
                          style={styles.sigImage}
                          resizeMode="contain"
                          borderRadius={radius.md}
                        />
                        <View style={styles.sigOverlayActions}>
                          <TouchableOpacity
                            style={styles.sigFloatingChip}
                            activeOpacity={0.8}
                            onPress={() => setSheetTarget('STAMP')}
                          >
                            <PenTool size={12} color="#FFFFFF" />
                            <Text style={styles.sigFloatingChipText}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.sigFloatingRemove}
                            activeOpacity={0.8}
                            onPress={() => {
                              setStampUri(null);
                              setHasPickedStamp(false);
                            }}
                          >
                            <X size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                        <Text style={styles.sigCaption}>
                          Authorised Signatory
                        </Text>
                      </>
                    ) : (
                      <View style={styles.sigEmptyInner}>
                        <View style={styles.sigIconCircle}>
                          <PenTool
                            size={20}
                            color="#0F172A"
                            strokeWidth={1.9}
                          />
                        </View>
                        <Text style={styles.sigEmptyTitle}>
                          Add Stamp or Signature
                        </Text>
                        <Text style={styles.sigEmptyHint}>
                          Tap to capture with camera or upload PNG / JPG
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.sectionDivider} />

                <View style={styles.sectionBlock}>
                  <Text style={styles.cardLabel}>PAYMENT DETAILS *</Text>

                  <View style={styles.segmentWrap}>
                    {hasGstRegistration ? (
                      <TouchableOpacity
                        style={[
                          styles.segmentBtn,
                          paymentTab === 'GST_UPI' && styles.segmentBtnActive,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => setPaymentTab('GST_UPI')}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            paymentTab === 'GST_UPI' &&
                              styles.segmentTextActive,
                          ]}
                        >
                          GST UPI
                        </Text>
                        {upiId.trim() || qrUri ? (
                          <View style={styles.qrReadyDot} />
                        ) : null}
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        paymentTab === 'NON_GST_UPI' && styles.segmentBtnActive,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => setPaymentTab('NON_GST_UPI')}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          paymentTab === 'NON_GST_UPI' &&
                            styles.segmentTextActive,
                        ]}
                      >
                        {hasGstRegistration ? 'Non-GST' : 'UPI & QR'}
                      </Text>
                      {nonGstUpiId.trim() || nonGstQrUri ? (
                        <View style={styles.qrReadyDot} />
                      ) : null}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        paymentTab === 'BANK' && styles.segmentBtnActive,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => setPaymentTab('BANK')}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          paymentTab === 'BANK' && styles.segmentTextActive,
                        ]}
                      >
                        Bank *
                      </Text>
                      {bankName.trim() &&
                      accountType.trim() &&
                      accountHolderName.trim() &&
                      accountNumber.trim() &&
                      ifscCode.trim() ? (
                        <View style={styles.qrReadyDot} />
                      ) : null}
                    </TouchableOpacity>
                  </View>

                  {paymentTab === 'GST_UPI' ? (
                    <View style={[styles.inputsGap, styles.mt20]}>
                      <AuthInput
                        label="GST UPI ID"
                        value={upiId}
                        onChangeText={setUpiId}
                        placeholder="Enter GST UPI ID"
                        autoCapitalize="none"
                        leftIcon={<AtSign size={18} color={colors.textMuted} />}
                      />

                      <TouchableOpacity
                        style={[
                          styles.sigCanvas,
                          qrUri ? styles.sigCanvasFilled : undefined,
                        ]}
                        activeOpacity={0.85}
                        onPress={() => setSheetTarget('GST_QR')}
                      >
                        {qrUri ? (
                          <>
                            <SkeletonImage
                              uri={qrUri}
                              containerStyle={styles.sigImage}
                              style={styles.sigImage}
                              resizeMode="contain"
                              borderRadius={radius.md}
                            />
                            <View style={styles.sigOverlayActions}>
                              <TouchableOpacity
                                style={styles.sigFloatingChip}
                                activeOpacity={0.8}
                                onPress={() => setSheetTarget('GST_QR')}
                              >
                                <PenTool size={12} color="#FFFFFF" />
                                <Text style={styles.sigFloatingChipText}>
                                  Edit
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.sigFloatingRemove}
                                activeOpacity={0.8}
                                onPress={() => {
                                  setQrUri(null);
                                  setHasPickedQr(false);
                                }}
                              >
                                <X size={13} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                            <Text style={styles.sigCaption}>
                              GST Payment QR
                            </Text>
                          </>
                        ) : (
                          <View style={styles.sigEmptyInner}>
                            <View style={styles.sigIconCircle}>
                              <QrCode
                                size={20}
                                color="#0F172A"
                                strokeWidth={1.9}
                              />
                            </View>
                            <Text style={styles.sigEmptyTitle}>
                              Add GST Payment QR
                            </Text>
                            <Text style={styles.sigEmptyHint}>
                              Optional • Auto-generated from UPI ID if blank
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : paymentTab === 'NON_GST_UPI' ? (
                    <View style={[styles.inputsGap, styles.mt20]}>
                      <AuthInput
                        label="Non-GST UPI ID"
                        value={nonGstUpiId}
                        onChangeText={setNonGstUpiId}
                        placeholder="Enter Non-GST UPI ID"
                        autoCapitalize="none"
                        leftIcon={<AtSign size={18} color={colors.textMuted} />}
                      />

                      <TouchableOpacity
                        style={[
                          styles.sigCanvas,
                          nonGstQrUri ? styles.sigCanvasFilled : undefined,
                        ]}
                        activeOpacity={0.85}
                        onPress={() => setSheetTarget('NON_GST_QR')}
                      >
                        {nonGstQrUri ? (
                          <>
                            <SkeletonImage
                              uri={nonGstQrUri}
                              containerStyle={styles.sigImage}
                              style={styles.sigImage}
                              resizeMode="contain"
                              borderRadius={radius.md}
                            />
                            <View style={styles.sigOverlayActions}>
                              <TouchableOpacity
                                style={styles.sigFloatingChip}
                                activeOpacity={0.8}
                                onPress={() => setSheetTarget('NON_GST_QR')}
                              >
                                <PenTool size={12} color="#FFFFFF" />
                                <Text style={styles.sigFloatingChipText}>
                                  Edit
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.sigFloatingRemove}
                                activeOpacity={0.8}
                                onPress={() => {
                                  setNonGstQrUri(null);
                                  setHasPickedNonGstQr(false);
                                }}
                              >
                                <X size={13} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                            <Text style={styles.sigCaption}>
                              Non-GST Payment QR
                            </Text>
                          </>
                        ) : (
                          <View style={styles.sigEmptyInner}>
                            <View style={styles.sigIconCircle}>
                              <QrCode
                                size={20}
                                color="#0F172A"
                                strokeWidth={1.9}
                              />
                            </View>
                            <Text style={styles.sigEmptyTitle}>
                              Add Non-GST Payment QR
                            </Text>
                            <Text style={styles.sigEmptyHint}>
                              Optional • Used on Non-GST estimation bills
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={[styles.inputsGap, styles.mt20]}>
                      <AuthInput
                        label="Bank Name *"
                        value={bankName}
                        onChangeText={setBankName}
                        placeholder="Enter bank name"
                        leftIcon={
                          <Landmark size={18} color={colors.textMuted} />
                        }
                      />
                      <View>
                        <Text style={styles.pickerLabel}>Account Type *</Text>
                        <TouchableOpacity
                          style={styles.dropdownTrigger}
                          activeOpacity={0.75}
                          onPress={openAccountTypeSheet}
                        >
                          <Landmark size={18} color={colors.textMuted} />
                          <Text
                            style={[
                              styles.dropdownText,
                              !accountType && styles.dropdownPlaceholder,
                            ]}
                            numberOfLines={1}
                          >
                            {accountType || 'Select account type'}
                          </Text>
                          <ChevronDown size={18} color={colors.textMuted} />
                        </TouchableOpacity>
                      </View>
                      <AuthInput
                        label="Account Holder Name *"
                        value={accountHolderName}
                        onChangeText={setAccountHolderName}
                        placeholder="Enter account holder name"
                        leftIcon={<User size={18} color={colors.textMuted} />}
                      />
                      <AuthInput
                        label="Account Number *"
                        value={accountNumber}
                        onChangeText={setAccountNumber}
                        placeholder="Enter account number"
                        keyboardType="number-pad"
                        leftIcon={
                          <CreditCard size={18} color={colors.textMuted} />
                        }
                      />
                      <AuthInput
                        label="IFSC Code *"
                        value={ifscCode}
                        onChangeText={v => setIfscCode(v.toUpperCase())}
                        placeholder="Enter IFSC code"
                        autoCapitalize="characters"
                        maxLength={11}
                        leftIcon={
                          <FileBadge2 size={18} color={colors.textMuted} />
                        }
                      />
                    </View>
                  )}
                </View>
              </View>
            ) : null}
          </ScrollView>
        )}

        {/* Sticky Elevated Bottom Action Bar */}
        {!isLoadingInitial ? (
          <View style={styles.stickyFooter}>
            {step > 1 ? (
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => setStep(prev => (prev - 1) as OnboardingStep)}
                disabled={isBusy}
                activeOpacity={0.8}
              >
                <ArrowLeft size={18} color="#334155" />
                <Text style={styles.backBtnText}>Back</Text>
              </TouchableOpacity>
            ) : null}

            {step < 3 ? (
              <TouchableOpacity
                style={styles.primaryCta}
                onPress={handleNextStep}
                disabled={isBusy}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryCtaText}>Continue</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.primaryCta}
                onPress={handleCompleteOnboarding}
                disabled={isBusy}
                activeOpacity={0.85}
              >
                {isSaving ? (
                  <IosLoader size={18} color="#FFFFFF" />
                ) : (
                  <>
                    <Check size={18} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.primaryCtaText}>
                      Complete Setup
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {/* Modern Minimal Bottom Sheet for Stamp / GST QR / Non-GST QR */}
      <Modal
        visible={sheetTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSheetTarget(null)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setSheetTarget(null)}
        >
          <Pressable style={styles.sheetBox} onPress={() => {}}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>
              {sheetTarget === 'STAMP'
                ? 'Stamp & Signature'
                : sheetTarget === 'GST_QR'
                  ? 'GST Payment QR'
                  : 'Non-GST Payment QR'}
            </Text>
            <Text style={styles.sheetSub}>
              {sheetTarget === 'STAMP'
                ? 'Choose how you want to add your official stamp or signature'
                : 'Upload or capture your UPI payment QR code'}
            </Text>

            <TouchableOpacity
              style={styles.sheetOptionRow}
              activeOpacity={0.75}
              onPress={() => {
                const target = sheetTarget;
                setSheetTarget(null);
                if (target) void handlePickImage(target, 'CAMERA');
              }}
            >
              <View style={styles.sheetOptionIcon}>
                <Camera size={19} color="#0F172A" />
              </View>
              <View style={styles.sheetOptionMeta}>
                <Text style={styles.sheetOptionTitle}>Take a Photo</Text>
                <Text style={styles.sheetOptionDesc}>
                  Capture directly with your camera
                </Text>
              </View>
              <ChevronRight size={17} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetOptionRow}
              activeOpacity={0.75}
              onPress={() => {
                const target = sheetTarget;
                setSheetTarget(null);
                if (target) void handlePickImage(target, 'GALLERY');
              }}
            >
              <View style={styles.sheetOptionIcon}>
                <ImageIcon size={19} color="#0F172A" />
              </View>
              <View style={styles.sheetOptionMeta}>
                <Text style={styles.sheetOptionTitle}>Choose from Gallery</Text>
                <Text style={styles.sheetOptionDesc}>
                  Upload an existing PNG or JPG image
                </Text>
              </View>
              <ChevronRight size={17} color="#94A3B8" />
            </TouchableOpacity>

            {(sheetTarget === 'STAMP' && stampUri) ||
            (sheetTarget === 'GST_QR' && qrUri) ||
            (sheetTarget === 'NON_GST_QR' && nonGstQrUri) ? (
              <TouchableOpacity
                style={[styles.sheetOptionRow, styles.sheetOptionDanger]}
                activeOpacity={0.75}
                onPress={() => {
                  if (sheetTarget === 'STAMP') {
                    setStampUri(null);
                    setHasPickedStamp(false);
                  } else if (sheetTarget === 'GST_QR') {
                    setQrUri(null);
                    setHasPickedQr(false);
                  } else if (sheetTarget === 'NON_GST_QR') {
                    setNonGstQrUri(null);
                    setHasPickedNonGstQr(false);
                  }
                  setSheetTarget(null);
                }}
              >
                <View style={styles.sheetOptionIconDanger}>
                  <Trash2 size={18} color={colors.danger} />
                </View>
                <View style={styles.sheetOptionMeta}>
                  <Text style={styles.sheetOptionTitleDanger}>
                    Remove Image
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Account Type Bottom Sheet */}
      <BottomSheetModal
        ref={accountTypeSheetRef}
        snapPoints={accountTypeSnapPoints}
        enablePanDownToClose
        backdropComponent={renderAccountTypeBackdrop}
        backgroundStyle={styles.accountSheetBg}
        handleIndicatorStyle={styles.accountSheetHandle}
      >
        <View style={styles.accountSheetHeader}>
          <View style={styles.accountSheetTitleWrap}>
            <Text style={styles.accountSheetTitle}>Select Account Type</Text>
            <Text style={styles.accountSheetSub}>
              Choose the bank account type shown on your invoices
            </Text>
          </View>
          <View style={styles.accountSheetActions}>
            {accountType ? (
              <TouchableOpacity
                style={styles.accountSheetClearPill}
                activeOpacity={0.75}
                onPress={() => {
                  setAccountType('');
                  closeAccountTypeSheet();
                }}
              >
                <Text style={styles.accountSheetClear}>Clear</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={styles.accountSheetCloseBtn}
              activeOpacity={0.75}
              onPress={closeAccountTypeSheet}
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <BottomSheetScrollView
          contentContainerStyle={styles.accountSheetListContent}
          showsVerticalScrollIndicator={false}
        >
          {ACCOUNT_TYPE_OPTIONS.map(option => {
            const isSelected = accountType === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.accountOption,
                  isSelected && styles.accountOptionActive,
                ]}
                activeOpacity={0.78}
                onPress={() => {
                  setAccountType(option.value);
                  closeAccountTypeSheet();
                }}
              >
                <View style={styles.accountOptionTextWrap}>
                  <Text
                    style={[
                      styles.accountOptionText,
                      isSelected && styles.accountOptionTextActive,
                    ]}
                  >
                    {option.value}
                  </Text>
                  <Text style={styles.accountOptionSub}>
                    {option.subtitle}
                  </Text>
                </View>
                <View
                  style={[
                    styles.accountRadioCircle,
                    isSelected && styles.accountRadioCircleActive,
                  ]}
                >
                  {isSelected ? (
                    <Check size={14} color={colors.surface} />
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </BottomSheetScrollView>
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex: {
    flex: 1,
  },
  topBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  stepDotActive: {
    width: 28,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  stepDotDone: {
    width: 10,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#059669',
  },
  stepCounter: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: fontWeight.bold,
    color: '#64748B',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FEF2F2',
  },
  signOutText: {
    fontSize: 12,
    fontWeight: fontWeight.semibold,
    color: colors.danger,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 34,
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
    marginBottom: 24,
  },
  cardsStack: {
    gap: 28,
  },
  logoWrap: {
    paddingVertical: 6,
  },
  sectionBlock: {
    gap: 6,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 2,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.8,
    color: '#64748B',
    marginBottom: 12,
  },
  inputsGap: {
    gap: 20,
  },
  mt16: {
    marginTop: 18,
  },
  mt20: {
    marginTop: 22,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  gstHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  gstTextCol: {
    flex: 1,
  },
  gstTitle: {
    fontSize: 15,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
  gstSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },
  softBlueBox: {
    marginTop: 14,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: radius.md,
    padding: 14,
  },
  softBlueText: {
    fontSize: 13,
    color: '#1E40AF',
    lineHeight: 19,
  },
  dropzone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 14,
    padding: 16,
  },
  dropzoneFilled: {
    borderStyle: 'solid',
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
  },
  dropzoneIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImg: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  dropzoneMeta: {
    flex: 1,
  },
  dropzoneTitle: {
    fontSize: 14,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
  dropzoneSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 17,
  },
  stampEmptyZone: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  signatureCueBox: {
    width: '72%',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  stampEmptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  cueLine: {
    width: '75%',
    height: 1,
    backgroundColor: '#CBD5E1',
    marginBottom: 5,
  },
  cueCaption: {
    fontSize: 10,
    fontWeight: fontWeight.semibold,
    color: '#94A3B8',
    letterSpacing: 0.4,
  },
  stampEmptyTitle: {
    fontSize: 15,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
    textAlign: 'center',
  },
  stampEmptySub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  selectorActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    width: '100%',
  },
  selectorOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  selectorOutlineText: {
    fontSize: 13,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  selectorPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  selectorPrimaryText: {
    fontSize: 13,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  selectorSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  selectorSecondaryText: {
    fontSize: 12,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  removePill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampPreviewCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 16,
    padding: 14,
  },
  stampPreviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedBadgeText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: '#059669',
  },
  changePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  changePillText: {
    fontSize: 12,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  stampStage: {
    height: 116,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  stampLargeImg: {
    width: '100%',
    height: '100%',
  },
  signatoryFooter: {
    alignItems: 'center',
    marginTop: 12,
  },
  signatoryLine: {
    width: '62%',
    height: 1,
    backgroundColor: '#CBD5E1',
    marginBottom: 6,
  },
  signatoryLabel: {
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    color: '#475569',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    ...shadows.card,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.primary,
    fontWeight: fontWeight.bold,
  },
  qrSubRow: {
    flexDirection: 'row',
    gap: 8,
  },
  qrSubPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  qrSubPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: colors.primary,
  },
  qrSubPillText: {
    fontSize: 12,
    fontWeight: fontWeight.semibold,
    color: '#64748B',
  },
  qrSubPillTextActive: {
    color: colors.primary,
    fontWeight: fontWeight.bold,
  },
  qrReadyDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#059669',
  },
  sigCanvas: {
    height: 152,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    overflow: 'hidden',
  },
  sigCanvasFilled: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
  },
  sigEmptyInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sigIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  sigEmptyTitle: {
    fontSize: 15,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
  sigEmptyHint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
    textAlign: 'center',
  },
  sigImage: {
    width: '100%',
    height: 98,
  },
  sigOverlayActions: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
  },
  sigFloatingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  sigFloatingChipText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  sigFloatingRemove: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sigCaption: {
    fontSize: 11,
    fontWeight: fontWeight.medium,
    color: '#94A3B8',
    marginTop: 6,
    letterSpacing: 0.4,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetBox: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
  sheetSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 16,
  },
  sheetOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  sheetOptionDanger: {
    backgroundColor: '#FEF2F2',
  },
  sheetOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOptionIconDanger: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOptionMeta: {
    flex: 1,
  },
  sheetOptionTitle: {
    fontSize: 14,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
  sheetOptionTitleDanger: {
    fontSize: 14,
    fontWeight: fontWeight.bold,
    color: colors.danger,
  },
  sheetOptionDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  stickyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 50,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: fontWeight.bold,
    color: '#334155',
  },
  primaryCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  primaryCtaText: {
    fontSize: 15,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  dropdownText: {
    flex: 1,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: fontWeight.medium,
  },
  dropdownPlaceholder: {
    color: colors.textMuted,
    fontWeight: fontWeight.regular,
  },
  accountSheetBg: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  accountSheetHandle: {
    backgroundColor: colors.border,
    width: 40,
    height: 4,
  },
  accountSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: spacing.sm,
  },
  accountSheetTitleWrap: {
    flex: 1,
  },
  accountSheetTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  accountSheetSub: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  accountSheetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  accountSheetClearPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: '#FEF2F2',
  },
  accountSheetClear: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.danger,
  },
  accountSheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountSheetListContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.xs,
  },
  accountOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  accountOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  accountOptionTextWrap: {
    flex: 1,
  },
  accountOptionText: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: fontWeight.semibold,
  },
  accountOptionTextActive: {
    color: colors.primary,
  },
  accountOptionSub: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  accountRadioCircle: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountRadioCircleActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  accountSectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textMuted,
    letterSpacing: 0.6,
    marginTop: spacing.xl,
    marginBottom: spacing.xs + 2,
    marginLeft: 2,
  },
  accountCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  accountDivider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginLeft: spacing.md + 38 + spacing.md,
  },
  accountIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountDangerIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: {
    flex: 1,
  },
  accountTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  accountDangerTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.danger,
  },
  accountSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
