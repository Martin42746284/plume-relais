import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStoryStore } from '../../../../store/storyStore';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore, type Contribution } from '../../../../store/contributionStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { useRealtimeSubscription } from '../../../../hooks/useRealtimeSubscription';
import { colors, spacing, borderRadius, typography, shadows } from '../../../../styles/theme';
import { Button } from '../../../../components/Button';
import { useToastStore } from '../../../../store/toastStore';

export default function ManageTurnScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory, fetchStoryDetail } = useStoryStore();
  const { currentTurn, turnContributions, loading, fetchCurrentTurn, fetchTurnContributions, closeTurn, getWinningContribution } =
    useContributionStore();
  const { addToast } = useToastStore();

  useEffect(() => {
    if (id) {
      fetchStoryDetail(id);
      fetchCurrentTurn(id);
    }
  }, [id]);

  useEffect(() => {
    if (currentTurn?.id) {
      fetchTurnContributions(currentTurn.id);
    }
  }, [currentTurn?.id]);

  // Real-time subscription: contributions changes (vote counts)
  useRealtimeSubscription(
    'contributions',
    currentTurn?.id ? `turn_id=eq.${currentTurn.id}` : '',
    {
      onInsert: () => currentTurn?.id && fetchTurnContributions(currentTurn.id),
      onUpdate: () => currentTurn?.id && fetchTurnContributions(currentTurn.id),
    }
  );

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

  const handleCloseTurn = async () => {
    if (!currentTurn?.id || turnContributions.length === 0) {
      addToast('No contributions to vote on', 'error');
      return;
    }

    // Get the contribution with the most votes
    const maxVotes = Math.max(...turnContributions.map(c => c.vote_count));
    const winnersWithMaxVotes = turnContributions.filter(c => c.vote_count === maxVotes);
    
    // If there's a tie, pick the first one chronologically
    const winningContribution = winnersWithMaxVotes[0];
    const hasTie = winnersWithMaxVotes.length > 1;

    try {
      const result = await closeTurn(currentTurn.id, winningContribution.id);

      let message = hasTie
        ? `Tie detected! "${winningContribution.text}" selected.`
        : `"${winningContribution.text}" won!`;

      message += '\nNew turn created.';
      addToast(message, 'success');
      router.back();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to close turn';
      addToast(message, 'error');
    }
  };

  // Check if user is the story creator
  if (currentStory && user?.id !== currentStory.creator_id) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Only the story creator can manage turns</Text>
      </View>
    );
  }

  if (loading || !currentTurn) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Get status for display
  const maxVotes = Math.max(...turnContributions.map(c => c.vote_count), 0);
  const winnersCount = turnContributions.filter(c => c.vote_count === maxVotes).length;
  const hasVotes = maxVotes > 0;
  const hasTie = hasVotes && winnersCount > 1;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Manage Turn #{currentTurn.turn_number}</Text>
        <Text style={styles.status}>{currentTurn.status === 'open' ? 'Open' : 'Closed'}</Text>
      </View>

      {currentStory && (
        <View style={styles.timerSection}>
          <TurnTimer
            createdAt={currentTurn.created_at}
            duration={currentStory.turn_duration}
            enabled={currentTurn.status === 'open'}
          />
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contributions ({turnContributions.length})</Text>

        {hasTie && (
          <View style={styles.tieWarning}>
            <Text style={styles.tieWarningText}>There's a tie! The first will be selected.</Text>
          </View>
        )}

        {hasVotes && !hasTie && (
          <View style={styles.winnerInfo}>
            <Text style={styles.winnerInfoText}>There's a clear leader</Text>
          </View>
        )}

        {!hasVotes && (
          <View style={styles.noVotesInfo}>
            <Text style={styles.noVotesInfoText}>No votes yet - the first contribution will win</Text>
          </View>
        )}

        {turnContributions.length === 0 ? (
          <Text style={styles.emptyText}>No contributions yet</Text>
        ) : (
          <View style={styles.contributionsList}>
            {turnContributions.map((contribution, index) => {
              const isWinner = maxVotes > 0 && contribution.vote_count === maxVotes && 
                               turnContributions.filter(c => c.vote_count === maxVotes).length === 1;
              
              return (
                <View
                  key={contribution.id}
                  style={[
                    styles.contributionCard,
                    isWinner && styles.contributionCardWinner,
                    shadows.sm,
                  ]}
                >
                  <View style={styles.contributionHeader}>
                    <View style={styles.contributionInfo}>
                      <Text style={styles.author}>{contribution.creator?.username}</Text>
                      <View style={styles.voteBadge}>
                        <Text style={styles.votes}>{contribution.vote_count} votes</Text>
                      </View>
                    </View>
                    {isWinner && (
                      <Text style={styles.winnerMark}>*</Text>
                    )}
                  </View>
                  <Text style={styles.text}>{contribution.text}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {currentTurn.status === 'open' && turnContributions.length > 0 && (
          <Button
            label="Close Turn & Select Winner"
            onPress={handleCloseTurn}
            variant="primary"
            loading={loading}
            disabled={loading}
          />
        )}

        {currentStory?.visibility === 'private' && (
          <Button
            label="Manage Invitations"
            onPress={() => router.push(`/(app)/story/${id}/invite`)}
            variant="outline"
            disabled={loading}
          />
        )}

        <Button
          label="Back"
          onPress={() => router.back()}
          variant="outline"
          disabled={loading}
        />
      </View>

      {currentTurn.status === 'closed' && (
        <View style={styles.closedSection}>
          <Text style={styles.closedTitle}>Turn Closed</Text>
          <Text style={styles.closedText}>New turn has been created</Text>
          <Button
            label="Back"
            onPress={() => router.back()}
            variant="primary"
          />
        </View>
      )}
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
  status: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
  },
  timerSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.neutral[50],
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  section: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.md,
  },
  tieWarning: {
    backgroundColor: colors.warningLight,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  tieWarningText: {
    fontSize: typography.fontSize.sm,
    color: colors.warningDark,
    fontWeight: typography.fontWeight.medium,
  },
  winnerInfo: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  winnerInfoText: {
    fontSize: typography.fontSize.sm,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.medium,
  },
  noVotesInfo: {
    backgroundColor: colors.neutral[100],
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.neutral[400],
  },
  noVotesInfoText: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[700],
    fontWeight: typography.fontWeight.medium,
  },
  contributionsList: {
    gap: spacing.md,
  },
  contributionCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  contributionCardWinner: {
    borderColor: colors.warning,
    backgroundColor: colors.warningLight,
    borderWidth: 2,
  },
  contributionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  contributionInfo: {
    flex: 1,
  },
  author: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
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
  },
  text: {
    fontSize: typography.fontSize.base,
    lineHeight: 20,
    color: colors.neutral[700],
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  closedSection: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.successLight,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.success,
    alignItems: 'center',
  },
  closedTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.success,
    marginBottom: spacing.sm,
  },
  closedText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[700],
    marginBottom: spacing.lg,
  },
  emptyText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[400],
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  errorText: {
    fontSize: typography.fontSize.base,
    color: colors.danger,
  },
});
