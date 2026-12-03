import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Globe,
  LifeBuoy,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react-native';
import { apiClient } from '../../../core/api';
import { useRemoteAppConfig } from '../../../core/hooks/useRemoteAppConfig';
import { useBranding } from '../../../core/hooks/useBranding';
import { popup } from '../../../core/store/popupStore';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from '../../../core/theme';

const CATEGORIES = ['BILLING', 'STOCK', 'STAFF', 'BUG', 'ACCOUNT', 'OTHER'] as const;

interface UserTicket {
  _id: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  replies?: Array<{ senderType: string; message: string; createdAt: string }>;
  createdAt: string;
}

export function SupportScreen() {
  const queryClient = useQueryClient();
  const { data: config } = useRemoteAppConfig();

  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('BILLING');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const branding = config?.branding;
  const ticketsEnabled = config?.featureFlags?.enableSupportTickets !== false;

  const { data: tickets, isLoading: loadingTickets } = useQuery({
    queryKey: ['support', 'my-tickets'],
    enabled: ticketsEnabled,
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: UserTicket[] }>('/support/tickets');
      return data.data || [];
    },
  });

  const submitMut = useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post('/support/tickets', {
        category,
        subject: subject.trim(),
        message: message.trim(),
        appVersion: config?.latestVersion || '1.0.1',
      });
      return data;
    },
    onSuccess: () => {
      setSubject('');
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['support', 'my-tickets'] });
      popup.success(
        'Ticket Submitted',
        'Our BillKarta support team has received your ticket and will reply shortly.',
      );
    },
    onError: (err: any) => {
      popup.error(
        'Could Not Submit',
        err?.response?.data?.message || 'Please check your connection and try again.',
      );
    },
  });

  const openLink = async (url: string, label: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      popup.error('Unable to Open', `Could not open ${label}.`);
    }
  };

  const brand = useBranding();
  const supportEmail =
    branding?.supportEmail?.trim() || brand.supportEmail || 'support@suyukt.in';
  const supportPhone = branding?.supportPhone?.trim() || '';
  const supportWhatsApp = branding?.supportWhatsApp?.trim() || '';
  const websiteUrl = branding?.websiteUrl?.trim() || 'https://billkarta.in';

  const canSubmit = subject.trim().length >= 3 && message.trim().length >= 5;

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <LifeBuoy size={24} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>
              {brand.appName} Help &amp; Support
            </Text>
            <Text style={styles.heroSub}>
              Reach our team directly or raise a support ticket anytime
            </Text>
          </View>
        </View>

        {/* Live Support Channels from Remote App Config */}
        <Text style={styles.sectionLabel}>DIRECT SUPPORT CHANNELS</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              void openLink(`mailto:${supportEmail}`, 'Email');
            }}
          >
            <View style={styles.rowIcon}>
              <Mail size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Email Support</Text>
              <Text style={styles.rowSub}>{supportEmail}</Text>
            </View>
          </TouchableOpacity>

          {supportPhone ? (
            <>
              <View style={styles.divider} />
              <TouchableOpacity
                style={styles.row}
                onPress={() => {
                  void openLink(`tel:${supportPhone}`, 'Phone');
                }}
              >
                <View style={styles.rowIcon}>
                  <Phone size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Call Support</Text>
                  <Text style={styles.rowSub}>{supportPhone}</Text>
                </View>
              </TouchableOpacity>
            </>
          ) : null}

          {supportWhatsApp ? (
            <>
              <View style={styles.divider} />
              <TouchableOpacity
                style={styles.row}
                onPress={() => {
                  const digits = supportWhatsApp.replace(/\D/g, '');
                  const full = digits.length === 10 ? `91${digits}` : digits;
                  void openLink(`https://wa.me/${full}`, 'WhatsApp');
                }}
              >
                <View style={styles.rowIcon}>
                  <MessageCircle size={18} color="#16A34A" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>WhatsApp Support</Text>
                  <Text style={styles.rowSub}>{supportWhatsApp}</Text>
                </View>
              </TouchableOpacity>
            </>
          ) : null}

          {websiteUrl ? (
            <>
              <View style={styles.divider} />
              <TouchableOpacity
                style={styles.row}
                onPress={() => {
                  const href = websiteUrl.startsWith('http')
                    ? websiteUrl
                    : `https://${websiteUrl}`;
                  void openLink(href, 'Website');
                }}
              >
                <View style={styles.rowIcon}>
                  <Globe size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Official Website</Text>
                  <Text style={styles.rowSub}>{websiteUrl}</Text>
                </View>
              </TouchableOpacity>
            </>
          ) : null}
        </View>

        {/* Raise a Support Ticket */}
        {ticketsEnabled ? (
          <>
            <Text style={styles.sectionLabel}>RAISE A SUPPORT TICKET</Text>
            <View style={[styles.card, { padding: spacing.md }]}>
              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.catRow}>
                {CATEGORIES.map((c) => {
                  const active = category === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.catChip, active && styles.catChipActive]}
                      onPress={() => setCategory(c)}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          active && styles.catChipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Subject</Text>
              <TextInput
                value={subject}
                onChangeText={setSubject}
                placeholder="Brief summary of your issue"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Message</Text>
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder="Explain your issue in detail..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={[styles.input, { height: 96, paddingTop: 10 }]}
              />

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!canSubmit || submitMut.isPending) && { opacity: 0.5 },
                ]}
                disabled={!canSubmit || submitMut.isPending}
                onPress={() => submitMut.mutate()}
              >
                {submitMut.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={15} color="#FFFFFF" />
                )}
                <Text style={styles.submitBtnText}>
                  {submitMut.isPending ? 'Submitting...' : 'Submit Ticket'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Recent Tickets */}
            <Text style={styles.sectionLabel}>YOUR RECENT TICKETS</Text>
            {loadingTickets ? (
              <ActivityIndicator
                size="small"
                color={colors.primary}
                style={{ marginVertical: 16 }}
              />
            ) : !tickets || tickets.length === 0 ? (
              <View style={[styles.card, { padding: spacing.lg, alignItems: 'center' }]}>
                <Text style={styles.rowSub}>No support tickets raised yet.</Text>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                {tickets.slice(0, 8).map((t) => (
                  <View key={t._id} style={[styles.card, { padding: spacing.md }]}>
                    <View style={styles.ticketHeader}>
                      <Text style={styles.ticketCat}>{t.category}</Text>
                      <Text style={styles.ticketStatus}>{t.status}</Text>
                    </View>
                    <Text style={styles.rowTitle}>{t.subject}</Text>
                    <Text style={[styles.rowSub, { marginTop: 4 }]}>
                      {t.message}
                    </Text>
                    {t.replies && t.replies.length > 0 ? (
                      <View style={styles.replyBox}>
                        <Text style={styles.replyLabel}>Support Reply:</Text>
                        <Text style={styles.replyText}>
                          {t.replies[t.replies.length - 1]?.message}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  heroSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginLeft: spacing.md + 38 + spacing.md,
  },
  fieldLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 10,
  },
  catRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    height: 44,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  submitBtn: {
    marginTop: spacing.md,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  ticketCat: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  ticketStatus: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: '#0F766E',
  },
  replyBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: radius.sm,
    backgroundColor: '#EFF6FF',
  },
  replyLabel: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  replyText: {
    fontSize: fontSize.xs,
    color: colors.textPrimary,
    marginTop: 2,
  },
});
