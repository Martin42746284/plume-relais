import { useEffect, useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStoryStore } from '../../../../store/storyStore';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore } from '../../../../store/contributionStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { canViewStoryContent } from '../../../../utils/visibilityRules';
import { supabase } from '../../../../utils/supabase';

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

  // Refresh when screen is focused (after returning from manage turn)
  useFocusEffect(
    useCallback(() => {
      if (id) {
        console.log('Refreshing story detail on screen focus');
        fetchStoryDetail(id);
        fetchCurrentTurn(id);
      }
    }, [id, fetchStoryDetail, fetchCurrentTurn])
  );

  useEffect(() => {
    if (currentStory) {
      const canView = canViewStoryContent(
        currentStory.display_mode,
        !!userContributionId
      );

      if (canView) {
        let fullContent = currentStory.opening_paragraph;
        if (currentStory.contributions && currentStory.contributions.length > 0) {
          fullContent += '\n\n' + currentStory.contributions
            .map((c: any) => c.text)
            .join('\n\n');
        }
        setDisplayedContent(fullContent);
      } else {
        setDisplayedContent('Complete your contribution to read the full story!');
      }
    }
  }, [currentStory, userContributionId]);

  useEffect(() => {
    if (currentStory && user?.id) {
      setIsParticipant(currentStory.creator_id === user.id);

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
          {(() => {
            // Check if global timer has expired
            const timerExpired = currentStory && currentStory.total_duration && currentStory.created_at
              ? (Date.now() - new Date(currentStory.created_at).getTime()) / 1000 > currentStory.total_duration
              : false;

            if (timerExpired || currentStory.status === 'completed') {
              return '✅ Completed';
            }
            return '🟢 Active';
          })()}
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

      {currentStory && currentStory.total_duration && currentStory.total_duration > 0 && (
        <View style={styles.timerSection}>
          <View style={styles.timerLabel}>
            <Text style={styles.timerLabelText}>Story Duration Remaining</Text>
          </View>
          <TurnTimer
            createdAt={currentStory.created_at}
            duration={currentStory.total_duration}
            enabled={currentStory.status === 'active'}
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
        {(() => {
          // Check if global timer has expired
          const timerExpired = currentStory && currentStory.total_duration && currentStory.created_at
            ? (Date.now() - new Date(currentStory.created_at).getTime()) / 1000 > currentStory.total_duration
            : false;

          if (timerExpired || currentStory.status === 'completed') {
            return (
              <View style={styles.completedMessage}>
                <Text style={styles.completedMessageText}>✅ This story has been completed</Text>
              </View>
            );
          }

          if (isParticipant && currentStory.status === 'active') {
            return (
              <>
                <TouchableOpacity
                  style={styles.button}
                  onPress={handleContribute}
                >
                  <Text style={styles.buttonText}>Contribute</Text>
                </TouchableOpacity>
                {currentTurn && (
                  <TouchableOpacity
                    style={[styles.button, styles.secondaryButton]}
                    onPress={() => router.push(`/(app)/story/${id}/vote`)}
                  >
                    <Text style={styles.secondaryButtonText}>Vote on Proposals</Text>
                  </TouchableOpacity>
                )}
                {user?.id === currentStory.creator_id && currentTurn && (
                  <TouchableOpacity
                    style={[styles.button, styles.manageButton]}
                    onPress={() => router.push(`/(app)/story/${id}/manage`)}
                  >
                    <Text style={styles.manageButtonText}>Manage Turn</Text>
                  </TouchableOpacity>
                )}
              </>
            );
          }

          if (!isParticipant && currentStory.status === 'active') {
            return (
              <TouchableOpacity style={styles.button} onPress={handleJoin}>
                <Text style={styles.buttonText}>Join Story</Text>
              </TouchableOpacity>
            );
          }

          return null;
        })()}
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
  timerLabel: {
    marginBottom: 8,
  },
  timerLabelText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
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
  manageButton: {
    backgroundColor: '#f59e0b',
  },
  manageButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  completedMessage: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  completedMessageText: {
    fontSize: 14,
    color: '#047857',
    fontWeight: '600',
    textAlign: 'center',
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
