import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore, type Contribution } from '../../../../store/contributionStore';
import { useStoryStore } from '../../../../store/storyStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { useRealtimeSubscription } from '../../../../hooks/useRealtimeSubscription';

export default function VoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory, fetchStoryDetail } = useStoryStore();
  const { currentTurn, turnContributions, loading, fetchCurrentTurn, fetchTurnContributions, submitVote, getUserVoteForTurn } =
    useContributionStore();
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

  // Setup realtime subscriptions for live vote count updates (only if turn exists)
  const filter = currentTurn?.id ? `turn_id=eq.${currentTurn.id}` : null;
  useRealtimeSubscription(
    'votes',
    filter || '',
    () => {
      if (currentTurn?.id) {
        fetchTurnContributions(currentTurn.id);
      }
    }
  );

  const handleVote = async (contributionId: string) => {
    if (!currentTurn?.id || !user?.id) {
      return;
    }

    try {
      await submitVote(currentTurn.id, contributionId, user.id);
      setSelectedId(contributionId);
    } catch (err) {
      // Error is handled in store
    }
  };

  const ContributionCardComponent = ({ contribution, isSelected, isOwn }: any) => (
    <View
      style={[
        styles.card,
        isSelected && styles.cardSelected,
        isOwn && styles.cardOwn,
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <Text style={styles.author}>{contribution.creator?.username}</Text>
          <Text style={styles.votes}>{contribution.vote_count} votes</Text>
        </View>
        {isSelected && <Text style={styles.selectedBadge}>✓</Text>}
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
        <ActivityIndicator size="large" color="#3b82f6" />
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

      {currentTurn && currentStory && (
        <View style={styles.timerSection}>
          <TurnTimer
            createdAt={currentTurn.created_at}
            duration={currentStory.turn_duration}
            enabled={currentTurn.status === 'open'}
          />
        </View>
      )}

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
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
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
    minHeight: 300,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  timerSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  info: {
    fontSize: 14,
    color: '#666',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  cardSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  cardOwn: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
    opacity: 0.7,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardInfo: {
    flex: 1,
  },
  author: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  votes: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3b82f6',
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
    color: '#333',
    marginBottom: 12,
  },
  voteButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
    marginBottom: 8,
  },
  voteButtonDisabled: {
    backgroundColor: '#e5e7eb',
    opacity: 0.6,
  },
  voteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  voteButtonTextDisabled: {
    color: '#999',
  },
  ownBadge: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#999',
    textAlign: 'center',
  },
  selectedBadge: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10b981',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
  actions: {
    padding: 16,
    gap: 12,
  },
  backButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  backButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
