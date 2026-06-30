import { View, Text, StyleSheet, FlatList, Animated } from 'react-native';
import { useReputationStore, type Badge } from '../store/reputationStore';
import { useRef, useEffect } from 'react';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

interface BadgeDisplayProps {
  badges: Badge[];
}

export function BadgeDisplay({ badges }: BadgeDisplayProps) {
  const { getBadgeInfo } = useReputationStore();

  if (badges.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>🏆 No Badges Yet</Text>
        <Text style={styles.emptyText}>Keep contributing to earn badges!</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🏆 Your Badges</Text>
      <FlatList
        data={badges}
        keyExtractor={(item) => item.id}
        numColumns={2}
        scrollEnabled={false}
        renderItem={({ item, index }) => {
          const info = getBadgeInfo(item.badge_type as any);
          const scaleAnim = useRef(new Animated.Value(0)).current;

          useEffect(() => {
            Animated.spring(scaleAnim, {
              toValue: 1,
              useNativeDriver: true,
              speed: 5,
              bounciness: 10,
              delay: index * 100,
            }).start();
          }, []);

          return (
            <Animated.View
              style={[
                styles.badgeCard,
                { transform: [{ scale: scaleAnim }] },
              ]}
            >
              <Text style={styles.badgeIcon}>{info.icon}</Text>
              <Text style={styles.badgeLabel}>{info.label}</Text>
              <Text style={styles.badgeDescription}>{info.description}</Text>
              <Text style={styles.badgeCount}>×{item.count}</Text>
            </Animated.View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.md,
  },
  emptyContainer: {
    paddingVertical: spacing['2xl'],
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[700],
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
  },
  badgeCard: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    padding: spacing.md,
    margin: spacing.sm,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primaryLight,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  badgeIcon: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  badgeLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    textAlign: 'center',
  },
  badgeDescription: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
    textAlign: 'center',
    marginVertical: spacing.xs,
  },
  badgeCount: {
    fontSize: typography.fontSize.xs,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
    marginTop: spacing.sm,
  },
});
