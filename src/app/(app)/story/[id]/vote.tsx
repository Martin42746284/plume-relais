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
import { useContributionStore } from '../../../../store/contributionStore';
import { useStoryStore } from '../../../../store/storyStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { useRealtimeSubscription } from '../../../../hooks/useRealtimeSubscription';

export default function VoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory } = useStoryStore();
  const { currentTurn, contributions, loading, userVote, fetchTurnContributions, submitVote } =
    useContributionStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Setup realtime subscriptions for live vote counts
  useRealtimeSubscription(
    'votes',
    `turn_id=eq.${currentTurn?.id}`,
    () => {
      if (currentTurn?.id) {
        fetchTurnContributions(currentTurn.id);
      }
    },
    () => {
      if (currentTurn?.id) {
        fetchTurnContributions(currentTurn.id);
      }
    }
  );

  useEffect(() => {
    if (currentTurn?.id) {
      fetchTurnContributions(currentTurn.id);
    }
  }, [currentTurn?.id]);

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

  const ContributionCard = ({ contribution, isSelected, isOwn }: any) => (
    <TouchableOpacity
      style={[
        styles.card,
        isSelected && styles.cardSelected,
        isOwn && styles.cardOwn,
      ]}
      onPress={() => !isOwn && handleVote(contribution.id)}
      disabled={isOwn || loading}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.author}>{contribution.creator?.username}</Text>
        <Text style={styles.votes}>{contribution.vote_count} votes</Text>
      </View>
      <Text style={styles.text}>{contribution.text}</Text>
      {isOwn && <Text style={styles.ownBadge}>Your contribution</Text>}
      {isSelected && <Text style={styles.selectedBadge}>✓ Your vote</Text>}
    </TouchableOpacity>
  );

  if (loading && contributions.length === 0) {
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
          {contributions.length} {contributions.length === 1 ? 'entry' : 'entries'}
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

      {contributions.length === 0 ? (
        <View style={[styles.center, { paddingTop: 50 }]}>
          <Text style={styles.emptyText}>No contributions yet</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {contributions.map((contribution) => (
            <ContributionCard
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
    marginBottom: 8,
  },
  author: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  votes: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
    color: '#333',
    marginBottom: 8,
  },
  ownBadge: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#999',
  },
  selectedBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3b82f6',
    marginTop: 8,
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
