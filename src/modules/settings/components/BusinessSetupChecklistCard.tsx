import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  ShieldCheck,
} from 'lucide-react-native';
import type { RootStackParamList } from '../../../core/navigation/types';
import {
  colors,
  fontSize,
  fontWeight,
  radius,
  shadows,
  spacing,
} from '../../../core/theme';
import type { BusinessSettingData } from '../types';
import { evaluateBillingReadiness } from '../utils/billingReadiness';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type BusinessSetupChecklistCardProps = {
  settings?: BusinessSettingData | null;
};

export function BusinessSetupChecklistCard({
  settings,
}: BusinessSetupChecklistCardProps) {
  const navigation = useNavigation<NavProp>();
  const readiness = useMemo(
    () => evaluateBillingReadiness(settings),
    [settings],
  );
  const [expanded, setExpanded] = useState(readiness.percent < 60);

  if (!settings || readiness.isComplete) {
    return null;
  }

  const nextPendingStep = readiness.steps.find((s) => !s.done);

  return (
    <View style={styles.card}>
      {/* Top Header */}
      <TouchableOpacity
        style={styles.headerRow}
        activeOpacity={0.8}
        onPress={() => setExpanded((prev) => !prev)}
      >
        <View style={styles.headerLeft}>
          <View style={styles.iconWrap}>
            <ShieldCheck size={18} color="#2563EB" strokeWidth={2.3} />
          </View>
          <View style={styles.titleCol}>
            <View style={styles.titleLine}>
              <Text style={styles.title}>Complete Business Setup</Text>
              <View style={styles.pctBadge}>
                <Text style={styles.pctBadgeText}>
                  {readiness.completedCount}/{readiness.totalCount}
                </Text>
              </View>
            </View>
            <Text style={styles.subtitle} numberOfLines={1}>
              Add billing info for professional PDF invoices
            </Text>
          </View>
        </View>

        <View style={styles.chevronBtn}>
          {expanded ? (
            <ChevronUp size={18} color="#475569" />
          ) : (
            <ChevronDown size={18} color="#475569" />
          )}
        </View>
      </TouchableOpacity>

      {/* Progress Bar */}
      <View style={styles.progressWrap}>
        <View style={styles.progressTrack}>
          <View
            style={[styles.progressFill, { width: `${readiness.percent}%` }]}
          />
        </View>
        <Text style={styles.progressText}>{readiness.percent}% complete</Text>
      </View>

      {/* Collapsible Checklist */}
      {expanded ? (
        <View style={styles.stepsList}>
          {readiness.steps.map((step) => (
            <TouchableOpacity
              key={step.id}
              style={[styles.stepRow, step.done && styles.stepRowDone]}
              activeOpacity={step.done ? 1 : 0.75}
              disabled={step.done}
              onPress={() => navigation.navigate(step.targetScreen)}
            >
              {step.done ? (
                <CheckCircle2 size={18} color="#059669" strokeWidth={2.2} />
              ) : (
                <Circle size={18} color="#94A3B8" strokeWidth={2} />
              )}

              <View style={styles.stepInfo}>
                <Text
                  style={[styles.stepTitle, step.done && styles.stepTitleDone]}
                  numberOfLines={1}
                >
                  {step.title}
                </Text>
                {!step.done ? (
                  <Text style={styles.stepSub} numberOfLines={1}>
                    {step.subtitle}
                  </Text>
                ) : null}
              </View>

              {step.done ? (
                <Text style={styles.doneLabel}>Done</Text>
              ) : (
                <View style={styles.setupPill}>
                  <Text style={styles.setupPillText}>Setup</Text>
                  <ChevronRight size={12} color="#2563EB" strokeWidth={2.5} />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      ) : nextPendingStep ? (
        <TouchableOpacity
          style={styles.quickNextRow}
          activeOpacity={0.8}
          onPress={() => navigation.navigate(nextPendingStep.targetScreen)}
        >
          <Text style={styles.quickNextText} numberOfLines={1}>
            Next: <Text style={styles.quickNextBold}>{nextPendingStep.title}</Text>
          </Text>
          <View style={styles.setupPill}>
            <Text style={styles.setupPillText}>Setup Now</Text>
            <ChevronRight size={12} color="#2563EB" strokeWidth={2.5} />
          </View>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    padding: 14,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    fontSize: 14,
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
  pctBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pctBadgeText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: '#2563EB',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  chevronBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#2563EB',
  },
  progressText: {
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    color: '#2563EB',
  },
  stepsList: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepRowDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#DCFCE7',
    paddingVertical: 7,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: fontWeight.semibold,
    color: '#0F172A',
  },
  stepTitleDone: {
    color: '#166534',
  },
  stepSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  doneLabel: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: '#059669',
  },
  setupPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  setupPillText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: '#2563EB',
  },
  quickNextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  quickNextText: {
    fontSize: 12,
    color: '#475569',
    flex: 1,
  },
  quickNextBold: {
    fontWeight: fontWeight.bold,
    color: '#0F172A',
  },
});
