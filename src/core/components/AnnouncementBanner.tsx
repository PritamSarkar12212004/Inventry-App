import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, Info, Megaphone, TriangleAlert, X } from 'lucide-react-native';
import { useAnnouncements } from '../hooks/useAnnouncements';
import type { AnnouncementType } from '../hooks/useAnnouncements';
import { useAuthStore } from '../store/authStore';
import { colors, fontSize, fontWeight, radius, spacing } from '../theme';

const TONES: Record<
  AnnouncementType,
  { bg: string; border: string; text: string; icon: string }
> = {
  INFO: { bg: '#EFF6FF', border: '#BFDBFE', text: '#1E40AF', icon: '#2563EB' },
  SUCCESS: { bg: '#ECFDF5', border: '#A7F3D0', text: '#065F46', icon: '#059669' },
  WARNING: { bg: '#FFFBEB', border: '#FDE68A', text: '#92400E', icon: '#D97706' },
  PROMO: { bg: '#F5F3FF', border: '#DDD6FE', text: '#5B21B6', icon: '#7C3AED' },
};

const ICONS = {
  INFO: Info,
  SUCCESS: CheckCircle2,
  WARNING: TriangleAlert,
  PROMO: Megaphone,
};

export function AnnouncementBanner() {
  const insets = useSafeAreaInsets();
  const auth = useAuthStore();
  const { data } = useAnnouncements(Boolean(auth.isAuthenticated));
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  const latest = data?.[0];
  const visible = Boolean(latest && latest.id !== dismissedId);

  // A new broadcast should re-open the banner even if an older one was dismissed.
  useEffect(() => {
    if (latest && dismissedId && latest.id !== dismissedId) {
      setDismissedId(null);
    }
  }, [latest, dismissedId]);

  if (!visible || !latest) return null;

  const tone = TONES[latest.type] ?? TONES.INFO;
  const Icon = ICONS[latest.type] ?? ICONS.INFO;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingTop: insets.top + 6 }]}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: tone.bg, borderColor: tone.border },
        ]}
      >
        <Icon size={17} color={tone.icon} style={styles.icon} />
        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: tone.text }]} numberOfLines={1}>
            {latest.title}
          </Text>
          <Text style={[styles.message, { color: tone.text }]}>
            {latest.message}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityLabel="Dismiss announcement"
          onPress={() => setDismissedId(latest.id)}
          style={styles.closeBtn}
        >
          <X size={15} color={tone.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 60,
    paddingHorizontal: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  icon: {
    marginTop: 2,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  message: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    marginTop: 2,
    opacity: 0.9,
  },
  closeBtn: {
    padding: 4,
    marginTop: -2,
    marginRight: -4,
  },
});
