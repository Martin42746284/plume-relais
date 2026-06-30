import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useEffect, useState } from 'react';
import { useReputationStore, type Badge } from '../store/reputationStore';
import { colors, spacing, borderRadius, typography, shadows } from '../styles/theme';

interface BadgeListProps {
  userId?: string;
  horizontal?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BadgeList({ userId, horizontal = false, size = 'md' }: BadgeListProps) {
  const { userBadges, fetchUserBadges, getBadgeInfo } = useReputationStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      setLoading(true);
      fetchUserBadges(userId).finally(() => setLoading(false));
    }
  }, [userId, fetchUserBadges]);

  if (loading || !userBadges.length) {
    return null;
  }

  const sizeStyles = {
    sm: { size: 32, iconSize: 16, padding: spacing.xs },
    md: { size: 48, iconSize: 24, padding: spacing.sm },
    lg: { size: 64, iconSize: 32, padding: spacing.md },
  };

  const style = sizeStyles[size];

  const badgeElements = userBadges.map((badge) => {
    const info = getBadgeInfo(badge.badge_type);
    return (
      <View
        key={badge.id}
        style={[
          styles.badge,
          {
            width: style.size,
            height: style.size,
            padding: style.padding,
          },
        ]}
      >
        <Text style={{ fontSize: style.iconSize }}>{info.icon}</Text>
        {badge.count > 1 && (
          <View style={styles.badgeCount}>
            <Text style={styles.badgeCountText}>{badge.count}</Text>
          </View>
        )}
      </View>
    );
  });

  if (horizontal) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalContainer}>
        {badgeElements}
      </ScrollView>
    );
  }

  return <View style={styles.gridContainer}>{badgeElements}</View>;
}

const styles = StyleSheet.create({
  horizontalContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  badge: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    position: 'relative',
    ...shadows.sm,
  },
  badgeCount: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.danger,
    borderRadius: borderRadius.full,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.neutral.white,
  },
  badgeCountText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral.white,
  },
});
