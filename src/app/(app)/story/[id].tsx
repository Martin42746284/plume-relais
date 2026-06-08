import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useStoryStore } from '../../../store/storyStore';
import { useAuthStore } from '../../../store/authStore';
import { useContributionStore } from '../../../store/contributionStore';
import { TurnTimer } from '../../../components/TurnTimer';
import { canViewStoryContent, formatBlindStoryPreview } from '../../../utils/visibilityRules';
import { useRealtimeSubscription } from '../../../hooks/useRealtimeSubscription';

export default function StoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory, loading, fetchStoryDetail, joinStory } = useStoryStore();
  const {
    currentTurn,
    fetchCurrentTurn,
    userContributionId,
    getUserContributionForTurn,
    fetchTurnContributions
  } = useContributionStore();
  const [isParticipant, setIsParticipant] = useState(false);
  const [joiningError, setJoiningError] = useState('');
  const [displayedContent, setDisplayedContent] = useState('');

  useEffect(() => {
    if (id) {
      fetchStoryDetail(id);
      fetchCurrentTurn(id);
    }
  }, [id]);

  // Setup realtime subscriptions for contributions
  useRealtimeSubscription(
    'contributions',
    `story_id=eq.${id}`,
    (newContribution) => {
      if (currentTurn?.id === newContribution.turn_id) {
        fetchTurnContributions(currentTurn.id);
      }
    },
    (updatedContribution) => {
      if (currentTurn?.id === updatedContribution.turn_id) {
        fetchTurnContributions(currentTurn.id);
      }
    }
  );

  // Setup realtime subscriptions for turns
  useRealtimeSubscription(
    'turns',
    `story_id=eq.${id}`,
    () => {
      fetchCurrentTurn(id);
    },
    () => {
      fetchCurrentTurn(id);
    }
  );

  useEffect(() => {
    if (currentStory) {
      // Determine what content to show based on visibility rules
      const canView = canViewStoryContent(
        currentStory.display_mode,
        !!userContributionId
      );

      if (canView) {
        // Build full story content
        let fullContent = currentStory.opening_paragraph;
        if (currentStory.contributions && currentStory.contributions.length > 0) {
          fullContent += '\n\n' + currentStory.contributions
            .map((c: any) => c.text)
            .join('\n\n');
        }
        setDisplayedContent(fullContent);
      } else {
        // In blind mode before contribution, show message
        setDisplayedContent('Complete your contribution to read the full story!');
      }
    }
  }, [currentStory, userContributionId]);

  useEffect(() => {
    if (currentStory && user?.id) {
      // Check if user is a participant
      setIsParticipant(currentStory.creator_id === user.id);

      // If participant, check if they've already contributed
      if (currentTurn?.id) {
        getUserContributionForTurn(currentTurn.id, user.id);
      }
    }
  }, [currentStory, user?.id, currentTurn?.id]);

  const handleJoin = async () => {
    if (!id || !user?.id) {
      setJoiningError('User not found');
      return;
    }

    try {
      setJoiningError('');
      await joinStory(id, user.id);
      setIsParticipant(true);
      Alert.alert('Success', 'You have joined the story!');
    } catch (err) {
      setJoiningError(err instanceof Error ? err.message : 'Failed to join story');
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to join story');
    }
  };

  const handleContribute = () => {
    if (!id) return;
    router.push(`/(app)/story/${id}/contribute`);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (!currentStory) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Story not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{currentStory.title}</Text>
        <Text style={styles.author}>by {currentStory.creator?.username}</Text>
        <Text style={styles.status}>
          {currentStory.status === 'active' ? '🟢 Active' : '✅ Completed'}
        </Text>
      </View>

      <View style={styles.info}>
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>Mode</Text>
          <Text style={styles.infoValue}>
            {currentStory.display_mode === 'full' ? 'Full Story' : 'Blind Relay'}
          </Text>
        </View>
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>Visibility</Text>
          <Text style={styles.infoValue}>
            {currentStory.visibility === 'public' ? 'Public' : 'Private'}
          </Text>
        </View>
      </View>

      {currentTurn && (
        <View style={styles.timerSection}>
          <TurnTimer
            createdAt={currentTurn.created_at}
            duration={currentStory.turn_duration}
            enabled={currentStory.status === 'active' && currentTurn.status === 'open'}
          />
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>The Story</Text>
        <Text style={styles.content}>{displayedContent}</Text>

        {currentStory.display_mode === 'blind' && !userContributionId && currentStory.status === 'active' && (
          <View style={styles.blindModeWarning}>
            <Text style={styles.blindModeWarningText}>
              📖 Blind Mode: You can only see the story after contributing!
            </Text>
          </View>
        )}
      </View>

      {joiningError && <Text style={styles.errorText}>{joiningError}</Text>}

      <View style={styles.actions}>
        {isParticipant && currentStory.status === 'active' ? (
          <>
            <TouchableOpacity style={styles.button} onPress={handleContribute}>
              <Text style={styles.buttonText}>Contribute</Text>
            </TouchableOpacity>
            {currentTurn && (
              <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={() => router.push(`/(app)/story/${id}/vote`)}>
                <Text style={styles.secondaryButtonText}>Vote on Proposals</Text>
              </TouchableOpacity>
            )}
          </>
        ) : !isParticipant && currentStory.status === 'active' ? (
          <TouchableOpacity style={styles.button} onPress={handleJoin}>
            <Text style={styles.buttonText}>Join Story</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  author: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  status: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
  },
  info: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  timerSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  blindModeWarning: {
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fef3c7',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#f59e0b',
  },
  blindModeWarningText: {
    fontSize: 13,
    color: '#92400e',
    fontWeight: '500',
  },
  content: {
    fontSize: 14,
    lineHeight: 22,
    color: '#333',
    marginBottom: 16,
  },
  contributions: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  contribution: {
    marginBottom: 16,
  },
  contributionAuthor: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 4,
  },
  contributionText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#333',
  },
  actions: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  button: {
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
  errorText: {
    color: '#ef4444',
    marginHorizontal: 16,
    marginBottom: 16,
    fontSize: 14,
  },
});
