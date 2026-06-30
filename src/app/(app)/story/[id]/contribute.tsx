import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore } from '../../../../store/contributionStore';
import { useStoryStore } from '../../../../store/storyStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { ContributionTimer } from '../../../../components/ContributionTimer';
import { formatBlindStoryPreview } from '../../../../utils/visibilityRules';
import { useRealtimeSubscription } from '../../../../hooks/useRealtimeSubscription';
import { colors, spacing, borderRadius, typography, shadows } from '../../../../styles/theme';
import { Button } from '../../../../components/Button';
import { FormInput } from '../../../../components/FormInput';
import { useToastStore } from '../../../../store/toastStore';

export default function ContributeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory, fetchStoryDetail } = useStoryStore();
  const { currentTurn, loading, submitContribution, fetchCurrentTurn } = useContributionStore();
  const { addToast } = useToastStore();

  const [text, setText] = useState('');
  const [textError, setTextError] = useState('');

  useEffect(() => {
    if (id) {
      fetchStoryDetail(id);
      fetchCurrentTurn(id);
    }
  }, [id]);

  // Real-time subscription: story changes
  useRealtimeSubscription(
    'stories',
    `id=eq.${id}`,
    {
      onUpdate: () => id && fetchStoryDetail(id),
    }
  );

  // Real-time subscription: turn changes
  useRealtimeSubscription(
    'turns',
    `story_id=eq.${id}`,
    {
      onUpdate: () => id && fetchCurrentTurn(id),
    }
  );

  // Build story preview
  const storyPreview = currentStory ? (
    currentStory.display_mode === 'blind'
      ? formatBlindStoryPreview(currentStory.opening_paragraph)
      : currentStory.opening_paragraph
  ) : '';

  const handleCancel = () => {
    if (text.trim()) {
      addToast('Draft discarded', 'warning');
    }
    router.back();
  };

  const handleSubmit = async () => {
    setTextError('');

    if (!text.trim()) {
      setTextError('Please write a contribution');
      return;
    }

    if (!id || !user?.id) {
      addToast('Missing user or story information', 'error');
      return;
    }

    if (!currentTurn?.id) {
      addToast('No active turn found for this story', 'error');
      return;
    }

    try {
      await submitContribution(id, currentTurn.id, user.id, text.trim());
      setText('');
      addToast('Your contribution has been added!', 'success');
      router.back();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to submit contribution';
      addToast(message, 'error');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>✍️ Write the Next Paragraph</Text>
        <Text style={styles.storyTitle}>{currentStory?.title}</Text>
      </View>

      {currentTurn && (
        <View style={styles.timerSection}>
          <TurnTimer
            createdAt={currentStory?.created_at}
            duration={currentStory?.total_duration}
            enabled={currentStory?.status === 'active'}
          />
        </View>
      )}

      <View style={styles.previewSection}>
        <Text style={styles.previewLabel}>
          {currentStory?.display_mode === 'blind' ? '📖 Last Paragraphs (Blind Mode):' : '📖 Story So Far:'}
        </Text>
        <View style={styles.previewBox}>
          <Text style={styles.previewText} numberOfLines={6}>
            {storyPreview}
          </Text>
        </View>
      </View>

      {currentTurn && (
        <ContributionTimer
          duration={currentStory?.turn_duration || 600}
          enabled={currentStory?.status === 'active'}
        />
      )}

      <View style={styles.formSection}>
        <FormInput
          label="Your Paragraph *"
          placeholder="Continue the story..."
          value={text}
          onChangeText={setText}
          error={textError}
          editable={!loading}
          multiline
          numberOfLines={8}
          maxLength={1000}
          showCharCount
        />
      </View>

      <View style={styles.actions}>
        <Button
          label="Submit Contribution"
          onPress={handleSubmit}
          variant="primary"
          loading={loading}
          disabled={loading}
        />

        <Button
          label="Cancel"
          onPress={handleCancel}
          variant="outline"
          disabled={loading}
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
  storyTitle: {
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
  previewSection: {
    padding: spacing.lg,
  },
  previewLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[700],
    marginBottom: spacing.md,
  },
  previewBox: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    maxHeight: 120,
  },
  previewText: {
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
    color: colors.neutral[700],
  },
  formSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
});
