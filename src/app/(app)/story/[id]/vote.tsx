import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore, type Contribution } from '../../../../store/contributionStore';
import { useStoryStore } from '../../../../store/storyStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { useRealtimeSubscription } from '../../../../hooks/useRealtimeSubscription';
import { colors, spacing, borderRadius, typography, shadows } from '../../../../styles/theme';
import { Button } from '../../../../components/Button';
import { useToastStore } from '../../../../store/toastStore';

export default function VoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory, fetchStoryDetail } = useStoryStore();
  const { currentTurn, turnContributions, loading, fetchCurrentTurn, fetchTurnContributions, submitVote, getUserVoteForTurn } =
    useContributionStore();
  const { addToast } = useToastStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchStoryDetail(id);
      fetchCurrentTurn(id);
    }
  }, [id]);

  // Load user's existing vote for this turn
  useEffect(() => {
    const loadUserVote = async () => {
      if (currentTurn?.id && user?.id) {
        const userVoteId = await getUserVoteForTurn(currentTurn.id, user.id);
        if (userVoteId) {
          setSelectedId(userVoteId);
        }
      }
    };
    loadUserVote();
  }, [currentTurn?.id, user?.id]);

  // Fetch contributions when turn loads
  useEffect(() => {
    if (currentTurn?.id) {
      fetchTurnContributions(currentTurn.id);
    }
  }, [currentTurn?.id]);

  // Real-time subscription: votes changes
  useRealtimeSubscription(
    'votes',
    currentTurn?.id ? `turn_id=eq.${currentTurn.id}` : '',
    {
      onInsert: () => currentTurn?.id && fetchTurnContributions(currentTurn.id),
      onUpdate: () => currentTurn?.id && fetchTurnContributions(currentTurn.id),
      onDelete: () => currentTurn?.id && fetchTurnContributions(currentTurn.id),
    }
  );

  // Real-time subscription: contributions changes (vote counts)
  useRealtimeSubscription(
    'contributions',
    currentTurn?.id ? `turn_id=eq.${currentTurn.id}` : '',
    {
      onUpdate: () => currentTurn?.id && fetchTurnContributions(currentTurn.id),
    }
  );

  const handleVote = async (contributionId: string) => {
    if (!currentTurn?.id || !user?.id) {
      return;
    }

    try {
      await submitVote(currentTurn.id, contributionId, user.id);
      setSelectedId(contributionId);
      addToast('Vote recorded!', 'success');
    } catch (err) {
      addToast('Failed to record vote', 'error');
    }
  };

  const ContributionCardComponent = ({ contribution, isSelected, isOwn }: any) => (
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
          <Text style={styles.author}>{contribution.creator?.username}</Text>
          <View style={styles.voteCountBadge}>
            <Text style={styles.voteCountText}>{contribution.vote_count} votes</Text>
          </View>
        </View>
        {isSelected && <Text style={styles.selectedBadge}>*</Text>}
      </View>
      <Text style={styles.text}>{contribution.text}</Text>
      <TouchableOpacity
        style={[styles.voteButton, isOwn && styles.voteButtonDisabled]}
        onPress={() => !isOwn && handleVote(contribution.id)}
        disabled={isOwn || loading}
      >
        <Text style={[styles.voteButtonText, isOwn && styles.voteButtonTextDisabled]}>
          {isSelected ? '✓ Voted' : 'Vote'}
        </Text>
      </TouchableOpacity>
      {isOwn && <Text style={styles.ownBadge}>Your contribution</Text>}
    </View>
  );

  if (loading && turnContributions.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Vote for the Next Paragraph</Text>
        <Text style={styles.info}>
          {turnContributions.length} {turnContributions.length === 1 ? 'entry' : 'entries'}
        </Text>
      </View>

      {turnContributions.length === 0 ? (
        <View style={[styles.center, { paddingTop: 50 }]}>
          <Text style={styles.emptyText}>No contributions yet</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {turnContributions.map((contribution: Contribution) => (
            <ContributionCardComponent
              key={contribution.id}
              contribution={contribution}
              isSelected={selectedId === contribution.id}
              isOwn={contribution.user_id === user?.id}
            />
          ))}
        </View>
      )}

      <View style={styles.actions}>
        <Button
          label="← Back"
          onPress={() => router.back()}
          variant="outline"
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 300,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
    ...shadows.sm,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  info: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  cardOwn: {
    backgroundColor: colors.neutral[100],
    borderColor: colors.neutral[300],
    opacity: 0.7,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  cardInfo: {
    flex: 1,
  },
  author: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  voteCountBadge: {
    backgroundColor: colors.neutral[100],
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
  },
  voteCountText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[700],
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
    marginBottom: spacing.sm,
  },
  voteButtonDisabled: {
    backgroundColor: colors.neutral[300],
    opacity: 0.6,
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
    fontStyle: 'italic',
    color: colors.neutral[500],
    textAlign: 'center',
  },
  selectedBadge: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.success,
  },
  emptyText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[400],
  },
  actions: {
    padding: spacing.lg,
    gap: spacing.md,
  },
});
