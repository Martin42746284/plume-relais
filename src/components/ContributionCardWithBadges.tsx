import { View, Text, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase } from '../utils/supabase';
import { colors, spacing, borderRadius, typography, shadows } from '../styles/theme';
import type { Contribution } from '../store/contributionStore';

interface ContributionCardWithBadgesProps {
  contribution: Contribution;
  isWinner: boolean;
}

export function ContributionCardWithBadges({
  contribution,
  isWinner,
}: ContributionCardWithBadgesProps) {
  const [badges, setBadges] = useState<any[]>([]);

  useEffect(() => {
    const fetchUserBadges = async () => {
      try {
        const { data } = await supabase
          .from('user_badges')
          .select('badge_type')
          .eq('user_id', contribution.user_id)
          .in('badge_type', ['wordsmith', 'author', 'voter', 'legend']);

        if (data) {
          setBadges(data);
        }
      } catch (error) {
        console.error('Error fetching badges:', error);
      }
    };

    fetchUserBadges();
  }, [contribution.user_id]);

  const BADGE_ICONS: { [key: string]: string } = {
    wordsmith: '✍️',
    author: '📖',
    voter: '🗳️',
    legend: '⭐',
  };

  return (
    <View
      style={[
        styles.card,
        isWinner && styles.cardWinner,
        shadows.sm,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.authorSection}>
          <Text style={styles.author}>{contribution.creator?.username}</Text>
          {badges.length > 0 && (
            <View style={styles.badgesRow}>
              {badges.map((badge) => (
                <Text key={badge.badge_type} style={styles.badgeIcon}>
                  {BADGE_ICONS[badge.badge_type]}
                </Text>
              ))}
            </View>
          )}
        </View>
        <View style={styles.voteBadge}>
          <Text style={styles.votes}>{contribution.vote_count} votes</Text>
        </View>
        {isWinner && <Text style={styles.winnerMark}>👑</Text>}
      </View>
      <Text style={styles.text}>{contribution.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  cardWinner: {
    borderColor: colors.warning,
    backgroundColor: colors.warningLight,
    borderWidth: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  authorSection: {
    flex: 1,
    gap: spacing.xs,
  },
  author: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
  },
  badgesRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  badgeIcon: {
    fontSize: 14,
  },
  voteBadge: {
    backgroundColor: colors.neutral[100],
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
  },
  votes: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[700],
  },
  winnerMark: {
    fontSize: typography.fontSize.lg,
    marginLeft: spacing.md,
  },
  text: {
    fontSize: typography.fontSize.base,
    lineHeight: 20,
    color: colors.neutral[700],
  },
});
