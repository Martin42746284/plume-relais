import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { useStoryStore } from '../../store/storyStore';

export default function CreateStoryScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { createStory, loading } = useStoryStore();

  const [title, setTitle] = useState('');
  const [openingParagraph, setOpeningParagraph] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [maxContributions, setMaxContributions] = useState('10');
  const [totalDuration, setTotalDuration] = useState('3600');
  const [displayMode, setDisplayMode] = useState<'full' | 'blind'>('full');
  const [error, setError] = useState('');

  // Fixed turn duration (10 minutes) - managed manually by creator
  const TURN_DURATION = 600;

  const handleCreate = async () => {
    setError('');

    if (!title.trim()) {
      setError('Please enter a story title');
      return;
    }

    if (!openingParagraph.trim()) {
      setError('Please enter an opening paragraph');
      return;
    }

    if (!user?.id) {
      setError('You must be logged in');
      return;
    }

    try {
      const maxContribsNum = parseInt(maxContributions);
      const totalDurationNum = parseInt(totalDuration);

      if (isNaN(maxContribsNum) || maxContribsNum < 1) {
        setError('Max contributions must be a number greater than 0');
        return;
      }

      if (isNaN(totalDurationNum) || totalDurationNum < 60) {
        setError('Total duration must be at least 60 seconds');
        return;
      }

      await createStory({
        creator_id: user.id,
        title: title.trim(),
        opening_paragraph: openingParagraph.trim(),
        visibility,
        max_contributions: maxContribsNum,
        turn_duration: TURN_DURATION,
        total_duration: totalDurationNum,
        display_mode: displayMode,
        status: 'active',
      });

      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create story');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Create New Story</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Story Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter story title"
            value={title}
            onChangeText={setTitle}
            editable={!loading}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Opening Paragraph *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Start your story..."
            value={openingParagraph}
            onChangeText={setOpeningParagraph}
            editable={!loading}
            multiline
            numberOfLines={4}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.field, styles.fieldHalf]}>
            <Text style={styles.label}>Visibility</Text>
            <TouchableOpacity
              style={[styles.selectButton, !loading && styles.selectButtonActive]}
              disabled={loading}
            >
              <Text style={styles.selectText}>
                {visibility === 'public' ? 'Public' : 'Private'}
              </Text>
            </TouchableOpacity>
            <View style={styles.optionsContainer}>
              <TouchableOpacity
                style={styles.option}
                onPress={() => setVisibility('public')}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.optionText,
                    visibility === 'public' && styles.optionTextSelected,
                  ]}
                >
                  Public
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.option}
                onPress={() => setVisibility('private')}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.optionText,
                    visibility === 'private' && styles.optionTextSelected,
                  ]}
                >
                  Private
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.field, styles.fieldHalf]}>
            <Text style={styles.label}>Display Mode</Text>
            <TouchableOpacity
              style={[styles.selectButton, !loading && styles.selectButtonActive]}
              disabled={loading}
            >
              <Text style={styles.selectText}>
                {displayMode === 'full' ? 'Full' : 'Blind'}
              </Text>
            </TouchableOpacity>
            <View style={styles.optionsContainer}>
              <TouchableOpacity
                style={styles.option}
                onPress={() => setDisplayMode('full')}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.optionText,
                    displayMode === 'full' && styles.optionTextSelected,
                  ]}
                >
                  Full
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.option}
                onPress={() => setDisplayMode('blind')}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.optionText,
                    displayMode === 'blind' && styles.optionTextSelected,
                  ]}
                >
                  Blind
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.field, styles.fieldHalf]}>
            <Text style={styles.label}>Max Contributions</Text>
            <TextInput
              style={styles.input}
              placeholder="10"
              value={maxContributions}
              onChangeText={setMaxContributions}
              editable={!loading}
              keyboardType="number-pad"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Total Story Duration (sec) *</Text>
          <TextInput
            style={styles.input}
            placeholder="3600"
            value={totalDuration}
            onChangeText={setTotalDuration}
            editable={!loading}
            keyboardType="number-pad"
            placeholderTextColor="#999"
          />
          <Text style={styles.helperText}>
            The story will automatically complete when this timer expires
          </Text>
        </View>

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Create Story</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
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
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  field: {
    marginBottom: 16,
  },
  fieldHalf: {
    flex: 1,
    marginRight: 8,
  },
  row: {
    flexDirection: 'row',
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
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#fff',
  },
  textArea: {
    textAlignVertical: 'top',
    paddingVertical: 12,
  },
  selectButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  selectButtonActive: {
    borderColor: '#3b82f6',
  },
  selectText: {
    fontSize: 14,
    color: '#333',
  },
  optionsContainer: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  option: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  optionText: {
    fontSize: 14,
    color: '#666',
  },
  optionTextSelected: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  errorText: {
    color: '#ef4444',
    marginBottom: 16,
    fontSize: 14,
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginTop: 6,
    fontStyle: 'italic',
  },
  button: {
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
