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
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStoryStore } from '../../../../store/storyStore';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore } from '../../../../store/contributionStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { canViewStoryContent } from '../../../../utils/visibilityRules';
import { supabase } from '../../../../utils/supabase';
import { useRealtimeSubscription } from '../../../../hooks/useRealtimeSubscription';
import { colors, spacing, borderRadius, typography, shadows } from '../../../../styles/theme';
import { Button } from '../../../../components/Button';
import { useToastStore } from '../../../../store/toastStore';
import { notificationService } from '../../../../utils/notificationService';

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
  const [paragraphs, setParagraphs] = useState<string[]>([]);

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

  // Real-time subscription: contributions changes
  useRealtimeSubscription(
    'contributions',
    `story_id=eq.${id}`,
    {
      onInsert: () => fetchStoryDetail(id!),
      onUpdate: () => fetchStoryDetail(id!),
      onDelete: () => fetchStoryDetail(id!),
    }
  );

  // Real-time subscription: turns changes
  useRealtimeSubscription(
    'turns',
    `story_id=eq.${id}`,
    {
      onInsert: () => fetchCurrentTurn(id!),
      onUpdate: () => fetchCurrentTurn(id!),
    }
  );

  useEffect(() => {
    if (currentStory) {
      const canView = canViewStoryContent(
        currentStory.display_mode,
        !!userContributionId
      );

      if (canView) {
        const allParagraphs = [currentStory.opening_paragraph];
        if (currentStory.contributions && currentStory.contributions.length > 0) {
          allParagraphs.push(...currentStory.contributions.map((c: any) => c.text));
        }
        setParagraphs(allParagraphs);
      } else {
        setParagraphs(['Complete your contribution to read the full story!']);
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

  const { addToast } = useToastStore();

  const handleJoin = async () => {
    if (!id || !user?.id) {
      addToast('User not found', 'error');
      return;
    }

    try {
      setJoiningError('');
      await joinStory(id, user.id);
      setIsParticipant(true);
      addToast('You have joined the story!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to join story';
      setJoiningError(message);
      addToast(message, 'error');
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
      <View style={styles.metadataSection}>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>
            {(() => {
              const timerExpired = currentStory && currentStory.total_duration && currentStory.created_at
                ? (Date.now() - new Date(currentStory.created_at).getTime()) / 1000 > currentStory.total_duration
                : false;

              if (timerExpired || currentStory.status === 'completed') {
                return 'Completed';
              }
              return 'Active';
            })()}
          </Text>
        </View>

        <View style={styles.metadataRow}>
          <View style={styles.metadataItem}>
            <Text style={styles.metadataLabel}>Mode</Text>
            <Text style={styles.metadataValue}>
              {currentStory.display_mode === 'full' ? 'Full Story' : 'Blind'}
            </Text>
          </View>
          <View style={styles.metadataDivider} />
          <View style={styles.metadataItem}>
            <Text style={styles.metadataLabel}>Visibility</Text>
            <Text style={styles.metadataValue}>
              {currentStory.visibility === 'public' ? 'Public' : 'Private'}
            </Text>
          </View>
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

      <View style={styles.storyContent}>
        {currentStory.cover_image_url && (
          <Image
            source={{ uri: currentStory.cover_image_url }}
            style={styles.coverImage}
          />
        )}
        <View style={styles.storyHeader}>
          <Text style={styles.storyTitle}>{currentStory.title}</Text>
          <Text style={styles.storyAuthorLine}>by {currentStory.creator?.username}</Text>
        </View>

        <View style={styles.narrativeContainer}>
          {paragraphs.map((para, idx) => (
            <Text key={idx} style={styles.narrativeParagraph}>
              {para}
            </Text>
          ))}
        </View>

        {currentStory.display_mode === 'blind' && !userContributionId && currentStory.status === 'active' && (
          <View style={styles.blindModeWarning}>
            <Text style={styles.blindModeWarningText}>
              Blind Mode: You can only see the story after contributing!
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
                <Text style={styles.completedMessageText}>This story has been completed</Text>
              </View>
            );
          }

          if (isParticipant && currentStory.status === 'active') {
            const hasVote = !!currentTurn;
            const isCreator = user?.id === currentStory.creator_id;

            return (
              <View style={styles.actionsContainer}>
                <Button
                  label="Contribute"
                  onPress={handleContribute}
                  variant="primary"
                />
                <View style={styles.actionButtonsRow}>
                  {hasVote && (
                    <View style={styles.actionButtonWrapper}>
                      <Button
                        label="Vote"
                        onPress={() => router.push(`/(app)/story/${id}/vote`)}
                        variant="outline"
                      />
                    </View>
                  )}
                  {isCreator && hasVote && (
                    <View style={styles.actionButtonWrapper}>
                      <Button
                        label="Manage"
                        onPress={() => router.push(`/(app)/story/${id}/manage`)}
                        variant="outline"
                      />
                    </View>
                  )}
                  <View style={styles.actionButtonWrapper}>
                    <Button
                      label="Branches"
                      onPress={() => router.push(`/(app)/story/${id}/branches`)}
                      variant="outline"
                    />
                  </View>
                </View>
              </View>
            );
          }

          if (!isParticipant && currentStory.status === 'active') {
            return (
              <View style={styles.actionsContainer}>
                <Button label="Join Story" onPress={handleJoin} variant="success" />
                <Button
                  label="View Branches"
                  onPress={() => router.push(`/(app)/story/${id}/branches`)}
                  variant="outline"
                />
              </View>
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
    backgroundColor: colors.neutral[50],
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metadataSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    marginBottom: spacing.md,
  },
  statusBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadataItem: {
    flex: 1,
  },
  metadataLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
    marginBottom: spacing.xs,
    fontWeight: typography.fontWeight.medium,
  },
  metadataValue: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
  },
  metadataDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.neutral[200],
    marginHorizontal: spacing.md,
  },
  timerSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.neutral[50],
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  timerLabel: {
    marginBottom: spacing.sm,
  },
  timerLabelText: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
    fontWeight: typography.fontWeight.medium,
  },
  storyContent: {
    backgroundColor: colors.neutral.white,
  },
  coverImage: {
    width: '100%',
    height: 250,
    backgroundColor: colors.neutral[200],
  },
  storyHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  storyTitle: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 40,
  },
  storyAuthorLine: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[500],
    fontStyle: 'italic',
    textAlign: 'center',
  },
  narrativeContainer: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  narrativeParagraph: {
    fontSize: typography.fontSize.base,
    lineHeight: 28,
    color: colors.neutral[700],
    textAlign: 'justify',
    letterSpacing: 0.3,
    fontStyle: 'italic',
  },
  blindModeWarning: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.warningLight,
    borderRadius: borderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
  },
  blindModeWarningText: {
    fontSize: typography.fontSize.sm,
    color: colors.warningDark,
    fontWeight: typography.fontWeight.medium,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  actionsContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionButtonWrapper: {
    flex: 1,
  },
  completedMessage: {
    backgroundColor: colors.successLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  completedMessageText: {
    fontSize: typography.fontSize.base,
    color: colors.successDark,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[400],
  },
  errorText: {
    color: colors.danger,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    fontSize: typography.fontSize.sm,
  },
});
