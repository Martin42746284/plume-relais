import { View, StyleSheet, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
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
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius: radius,
          opacity,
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
      <SkeletonLoader width="100%" height={150} style={styles.mb12} borderRadius={borderRadius.lg} />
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

export const SkeletonCard = StoryCardSkeleton;
export const SkeletonList = ContributionSkeleton;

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
