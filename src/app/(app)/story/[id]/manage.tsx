import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStoryStore } from '../../../../store/storyStore';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore, type Contribution } from '../../../../store/contributionStore';
import { TurnTimer } from '../../../../components/TurnTimer';

export default function ManageTurnScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory, fetchStoryDetail } = useStoryStore();
  const { currentTurn, turnContributions, loading, fetchCurrentTurn, fetchTurnContributions, closeTurn, getWinningContribution } =
    useContributionStore();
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

  const handleCloseTurn = async () => {
    console.log('handleCloseTurn called');
    console.log('currentTurn?.id:', currentTurn?.id);
    console.log('turnContributions:', turnContributions);

    if (!currentTurn?.id || turnContributions.length === 0) {
      Alert.alert('Error', 'No contributions to vote on');
      return;
    }

    // Get the contribution with the most votes
    const maxVotes = Math.max(...turnContributions.map(c => c.vote_count));
    const winnersWithMaxVotes = turnContributions.filter(c => c.vote_count === maxVotes);

    // If there's a tie, pick the first one chronologically
    const winningContribution = winnersWithMaxVotes[0];
    const hasTie = winnersWithMaxVotes.length > 1;

    console.log('Winning contribution:', winningContribution, 'with votes:', winningContribution.vote_count, 'Tie:', hasTie);

    try {
      console.log('Calling closeTurn with:', currentTurn.id, winningContribution.id);
      const result = await closeTurn(currentTurn.id, winningContribution.id);
      console.log('Close turn successful!', result);

      const storyCompleted = result?.story_completed;

      let message = '';
      if (hasTie) {
        message = `There was a tie! "${winningContribution.text}" was selected randomly.`;
      } else {
        message = `"${winningContribution.text}" won!`;
      }

      if (storyCompleted) {
        message += '\n\n✅ Story completed! Global timer has expired.';
      } else {
        message += '\n\nNew turn created. Let the story continue!';
      }

      Alert.alert('Success', message);
      router.back();
    } catch (err) {
      console.error('Close turn error:', err);
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to close turn');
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
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Manage Turn #{currentTurn.turn_number}</Text>
        <Text style={styles.status}>{currentTurn.status === 'open' ? '🟢 Open' : '✅ Closed'}</Text>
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

        {turnContributions.length === 0 ? (
          <Text style={styles.emptyText}>No contributions yet</Text>
        ) : (
          <>
            {(() => {
              const maxVotes = Math.max(...turnContributions.map(c => c.vote_count), 0);
              const winnersCount = turnContributions.filter(c => c.vote_count === maxVotes).length;
              const hasVotes = maxVotes > 0;
              const hasTie = hasVotes && winnersCount > 1;

              return hasTie ? (
                <View style={styles.tieWarning}>
                  <Text style={styles.tieWarningText}>⚠️ There's a tie! The winner will be chosen randomly when you close.</Text>
                </View>
              ) : hasVotes ? (
                <View style={styles.winnerInfo}>
                  <Text style={styles.winnerInfoText}>👑 There's a clear leader</Text>
                </View>
              ) : (
                <View style={styles.noVotesInfo}>
                  <Text style={styles.noVotesInfoText}>No votes yet - the winner will be the first contribution</Text>
                </View>
              );
            })()}

            <View style={styles.contributionsList}>
              {turnContributions.map((contribution) => {
                // Get max votes
                const maxVotes = Math.max(...turnContributions.map(c => c.vote_count), 0);
                // Only show as winner if: votes > 0 AND this is the only one with max votes
                const isWinner = maxVotes > 0 && contribution.vote_count === maxVotes &&
                                 turnContributions.filter(c => c.vote_count === maxVotes).length === 1;

                return (
                  <View
                    key={contribution.id}
                    style={[
                      styles.contributionCard,
                      isWinner && styles.contributionCardWinner,
                    ]}
                  >
                    <View style={styles.contributionHeader}>
                      <View style={styles.contributionInfo}>
                        <Text style={styles.author}>{contribution.creator?.username}</Text>
                        <Text style={styles.votes}>{contribution.vote_count} votes</Text>
                      </View>
                      {isWinner && (
                        <Text style={styles.winnerMark}>👑 Leading</Text>
                      )}
                    </View>
                    <Text style={styles.text}>{contribution.text}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </View>

      {currentTurn.status === 'open' && turnContributions.length > 0 && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleCloseTurn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.closeButtonText}>Close Turn & Select Winner</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      )}

      {currentTurn.status === 'closed' && (
        <View style={styles.closedSection}>
          <Text style={styles.closedTitle}>Turn Closed</Text>
          <Text style={styles.closedText}>
            Winner: {winningContribution?.creator?.username}
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  status: {
    fontSize: 14,
    color: '#666',
  },
  timerSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  tieWarning: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  tieWarningText: {
    fontSize: 13,
    color: '#92400e',
    fontWeight: '500',
  },
  winnerInfo: {
    backgroundColor: '#dbeafe',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  winnerInfoText: {
    fontSize: 13,
    color: '#1e40af',
    fontWeight: '500',
  },
  noVotesInfo: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#6b7280',
  },
  noVotesInfoText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  contributionsList: {
    gap: 12,
  },
  contributionCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  contributionCardSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  contributionCardWinner: {
    borderColor: '#f59e0b',
    backgroundColor: '#fffbf0',
    borderWidth: 2,
  },
  contributionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  contributionInfo: {
    flex: 1,
  },
  author: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  votes: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
  },
  selectedMark: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#10b981',
  },
  winnerMark: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#f59e0b',
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    color: '#666',
  },
  actions: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  closeButton: {
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  closedSection: {
    marginHorizontal: 16,
    marginVertical: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  closedTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: 8,
  },
  closedText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
  },
});
