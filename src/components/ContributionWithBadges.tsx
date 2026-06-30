import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase } from '../utils/supabase';
import { colors, spacing, borderRadius, typography, shadows } from '../styles/theme';

interface ContributionWithBadgesProps {
  contribution: {
    id: string;
    text: string;
    user_id: string;
    vote_count: number;
    creator?: { username: string };
  };
  isSelected: boolean;
  isOwn: boolean;
  onVote: () => void;
  disabled: boolean;
  loading: boolean;
}

export function ContributionWithBadges({
  contribution,
  isSelected,
  isOwn,
  onVote,
  disabled,
  loading,
}: ContributionWithBadgesProps) {
  const [userBadgesCount, setUserBadgesCount] = useState(0);
  const [badges, setBadges] = useState<any[]>([]);

  useEffect(() => {
    const fetchUserBadges = async () => {
      try {
        const { data } = await supabase
          .from('user_badges')
          .select('badge_type, count')
          .eq('user_id', contribution.user_id);

        if (data) {
          setBadges(data);
          setUserBadgesCount(data.length);
        }
      } catch (error) {
        console.error('Error fetching user badges:', error);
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
        isSelected && styles.cardSelected,
        isOwn && styles.cardOwn,
        shadows.sm,
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <View style={styles.authorWithBadges}>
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
          <View style={styles.voteCountBadge}>
            <Text style={styles.voteCountText}>{contribution.vote_count} votes</Text>
          </View>
        </View>
        {isSelected && <Text style={styles.selectedBadge}>✓</Text>}
      </View>
      <Text style={styles.text}>{contribution.text}</Text>
      <TouchableOpacity
        style={[styles.voteButton, isOwn && styles.voteButtonDisabled]}
        onPress={onVote}
        disabled={isOwn || disabled || loading}
      >
        <Text style={[styles.voteButtonText, isOwn && styles.voteButtonTextDisabled]}>
          {isSelected ? '✓ Voted' : 'Vote'}
        </Text>
      </TouchableOpacity>
      {isOwn && <Text style={styles.ownBadge}>Your contribution</Text>}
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
  cardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primaryLight,
  },
  cardOwn: {
    backgroundColor: colors.neutral[50],
    borderColor: colors.neutral[300],
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  cardInfo: {
    flex: 1,
    gap: spacing.sm,
  },
  authorWithBadges: {
    gap: spacing.xs,
  },
  author: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
  },
  badgesRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  badgeIcon: {
    fontSize: 16,
  },
  voteCountBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
  },
  voteCountText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral.white,
  },
  selectedBadge: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },
  text: {
    fontSize: typography.fontSize.base,
    lineHeight: 22,
    color: colors.neutral[700],
    marginBottom: spacing.md,
  },
  voteButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  voteButtonDisabled: {
    opacity: 0.5,
    backgroundColor: colors.neutral[300],
  },
  voteButtonText: {
    color: colors.neutral.white,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  voteButtonTextDisabled: {
    color: colors.neutral[500],
  },
  ownBadge: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
});
