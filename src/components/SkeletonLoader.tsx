import { View, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius } from '../styles/theme';

interface SkeletonLoaderProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export function SkeletonLoader({
  width = '100%',
  height = 16,
  borderRadius: radius = borderRadius.md,
  style,
}: SkeletonLoaderProps) {
  return (
    <View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius: radius,
        },
        style,
      ]}
    />
  );
}

// Skeleton card for story lists
export function StoryCardSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonLoader width="80%" height={20} style={styles.mb12} />
      <SkeletonLoader width="40%" height={14} style={styles.mb16} />
      <SkeletonLoader width="30%" height={14} />
    </View>
  );
}

// Skeleton for contributions list
export function ContributionSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonLoader width="60%" height={16} style={styles.mb8} />
      <SkeletonLoader width="100%" height={14} style={styles.mb4} />
      <SkeletonLoader width="100%" height={14} style={styles.mb12} />
      <SkeletonLoader width="40%" height={12} />
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.neutral[200],
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  mb4: { marginBottom: spacing.xs },
  mb8: { marginBottom: spacing.sm },
  mb12: { marginBottom: spacing.md },
  mb16: { marginBottom: spacing.lg },
});
