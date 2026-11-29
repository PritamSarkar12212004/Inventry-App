import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SkeletonBox } from '../../../core/components/SkeletonBox';
import { radius, spacing } from '../../../core/theme';

const BAR_HEIGHTS = [74, 52, 92, 66, 84];
const CARD_PLACEHOLDERS = [0, 1, 2];

export function AnalyticsSkeleton() {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Master Download Banner Skeleton */}
      <View style={styles.masterBanner}>
        <View style={styles.masterLeft}>
          <SkeletonBox width={40} height={40} borderRadius={12} />
          <View style={styles.flex1}>
            <SkeletonBox width="72%" height={14} />
            <SkeletonBox width="56%" height={11} style={styles.mt6} />
          </View>
        </View>
        <SkeletonBox width={108} height={34} borderRadius={10} />
      </View>

      {/* 2. Hero Profit & Cashflow Card Skeleton */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <SkeletonBox width={150} height={10} />
            <SkeletonBox width={136} height={28} style={styles.mt8} />
          </View>
          <SkeletonBox width={88} height={26} borderRadius={999} />
        </View>

        <View style={styles.metricsRow}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[styles.metricCol, i > 0 && styles.colDivider]}
            >
              <SkeletonBox width="70%" height={10} />
              <SkeletonBox width="85%" height={15} style={styles.mt6} />
            </View>
          ))}
        </View>

        <View style={styles.progressWrap}>
          <View style={styles.rowBetween}>
            <SkeletonBox width={116} height={10} />
            <SkeletonBox width={74} height={10} />
          </View>
          <SkeletonBox
            width="100%"
            height={6}
            borderRadius={999}
            style={styles.mt8}
          />
        </View>
      </View>

      {/* 3. Bar Chart Card Skeleton */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <SkeletonBox width={140} height={15} />
          <View style={styles.legendRow}>
            <SkeletonBox width={44} height={10} />
            <SkeletonBox width={44} height={10} />
          </View>
        </View>

        <View style={styles.barsArea}>
          {BAR_HEIGHTS.map((h, idx) => (
            <View key={idx} style={styles.barGroup}>
              <View style={styles.barPair}>
                <SkeletonBox width={14} height={h} borderRadius={4} />
                <SkeletonBox
                  width={14}
                  height={Math.max(28, h - 22)}
                  borderRadius={4}
                />
              </View>
              <SkeletonBox width={30} height={9} style={styles.mt6} />
            </View>
          ))}
        </View>
      </View>

      {/* 4. Donut Spend Breakdown Skeleton */}
      <View style={styles.card}>
        <SkeletonBox width={128} height={15} />
        <View style={styles.donutRow}>
          <SkeletonBox width={108} height={108} borderRadius={54} />
          <View style={styles.donutLegend}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.rowBetween}>
                <SkeletonBox width="52%" height={12} />
                <SkeletonBox width="28%" height={12} />
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* 5. Individual Report Cards Skeleton */}
      <View style={styles.sectionHeader}>
        <SkeletonBox width={160} height={11} />
        <SkeletonBox width={110} height={10} />
      </View>

      {CARD_PLACEHOLDERS.map((key) => (
        <View key={key} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.moduleTitleRow}>
              <SkeletonBox width={34} height={34} borderRadius={10} />
              <SkeletonBox width={124} height={15} />
            </View>
            <SkeletonBox width={72} height={28} borderRadius={8} />
          </View>

          <View style={styles.metricsRow}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[styles.metricCol, i > 0 && styles.colDivider]}
              >
                <SkeletonBox width="62%" height={10} />
                <SkeletonBox width="80%" height={14} style={styles.mt6} />
              </View>
            ))}
          </View>

          <View style={styles.cardFooter}>
            <SkeletonBox width={140} height={11} />
            <SkeletonBox width={76} height={12} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
    gap: 14,
  },
  flex1: {
    flex: 1,
  },
  mt6: {
    marginTop: 6,
  },
  mt8: {
    marginTop: 8,
  },
  masterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: radius.lg,
    padding: 14,
    gap: 10,
  },
  masterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    marginTop: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  metricCol: {
    flex: 1,
    paddingHorizontal: 4,
  },
  colDivider: {
    borderLeftWidth: 1,
    borderLeftColor: '#F1F5F9',
    paddingLeft: 10,
  },
  progressWrap: {
    marginTop: 12,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 10,
  },
  barsArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 128,
    marginTop: 16,
    paddingTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 6,
  },
  barGroup: {
    alignItems: 'center',
  },
  barPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  donutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 14,
  },
  donutLegend: {
    flex: 1,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingHorizontal: 2,
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
});
