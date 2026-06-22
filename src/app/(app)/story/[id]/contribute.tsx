import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '../../../../store/authStore';
import { useContributionStore } from '../../../../store/contributionStore';
import { useStoryStore } from '../../../../store/storyStore';
import { TurnTimer } from '../../../../components/TurnTimer';
import { formatBlindStoryPreview } from '../../../../utils/visibilityRules';

export default function ContributeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory, fetchStoryDetail } = useStoryStore();
  const { currentTurn, loading, submitContribution, fetchCurrentTurn } = useContributionStore();

  const [text, setText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      fetchStoryDetail(id);
      fetchCurrentTurn(id);
    }
  }, [id]);

  // Build story preview
  const storyPreview = currentStory ? (
    currentStory.display_mode === 'blind'
      ? formatBlindStoryPreview(currentStory.opening_paragraph)
      : currentStory.opening_paragraph
  ) : '';

  const handleSubmit = async () => {
    setError('');

    if (!text.trim()) {
      setError('Please write a contribution');
      return;
    }

    if (!id || !user?.id) {
      setError('Missing user or story information');
      return;
    }

    if (!currentTurn?.id) {
      setError('No active turn found for this story');
      return;
    }

    try {
      await submitContribution(id, currentTurn.id, user.id, text.trim());
      Alert.alert('Success', 'Your contribution has been submitted!');
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit contribution');
    }
  };

  const handleCancel = () => {
    if (text.trim()) {
      Alert.alert('Discard Draft', 'Are you sure you want to discard your draft?', [
        { text: 'Keep', onPress: () => {} },
        {
          text: 'Discard',
          onPress: () => router.back(),
          style: 'destructive',
        },
      ]);
    } else {
      router.back();
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Write the Next Paragraph</Text>
        <Text style={styles.storyTitle}>{currentStory?.title}</Text>
      </View>

      {currentTurn && (
        <View style={styles.timerSection}>
          <TurnTimer
            createdAt={currentTurn.created_at}
            duration={currentStory?.turn_duration}
            enabled={true}
          />
        </View>
      )}

      <View style={styles.preview}>
        <Text style={styles.previewLabel}>
          {currentStory?.display_mode === 'blind'
            ? 'Last Paragraphs (Blind Mode):'
            : 'Story So Far:'}
        </Text>
        <Text style={styles.previewText} numberOfLines={4}>
          {storyPreview}
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Your Paragraph *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Continue the story..."
          value={text}
          onChangeText={setText}
          editable={!loading}
          multiline
          numberOfLines={8}
          placeholderTextColor="#999"
          textAlignVertical="top"
        />
        <Text style={styles.charCount}>
          {text.length} characters
        </Text>
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Contribution</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleCancel}
          disabled={loading}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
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
  storyTitle: {
    fontSize: 14,
    color: '#666',
  },
  timerSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  preview: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6',
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  previewText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#333',
  },
  form: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    backgroundColor: '#fff',
  },
  textArea: {
    textAlignVertical: 'top',
    minHeight: 200,
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
    textAlign: 'right',
  },
  errorText: {
    color: '#ef4444',
    marginHorizontal: 16,
    marginBottom: 16,
    fontSize: 14,
  },
  actions: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
