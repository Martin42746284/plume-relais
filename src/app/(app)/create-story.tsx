import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Picker,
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
  const [turnDuration, setTurnDuration] = useState('3600');
  const [displayMode, setDisplayMode] = useState<'full' | 'blind'>('full');
  const [error, setError] = useState('');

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
      await createStory({
        creator_id: user.id,
        title: title.trim(),
        opening_paragraph: openingParagraph.trim(),
        visibility,
        max_contributions: parseInt(maxContributions) || 10,
        turn_duration: parseInt(turnDuration) || 3600,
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
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={visibility}
                onValueChange={(value) => setVisibility(value as 'public' | 'private')}
                enabled={!loading}
              >
                <Picker.Item label="Public" value="public" />
                <Picker.Item label="Private" value="private" />
              </Picker>
            </View>
          </View>

          <View style={[styles.field, styles.fieldHalf]}>
            <Text style={styles.label}>Display Mode</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={displayMode}
                onValueChange={(value) => setDisplayMode(value as 'full' | 'blind')}
                enabled={!loading}
              >
                <Picker.Item label="Full" value="full" />
                <Picker.Item label="Blind" value="blind" />
              </Picker>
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

          <View style={[styles.field, styles.fieldHalf]}>
            <Text style={styles.label}>Turn Duration (sec)</Text>
            <TextInput
              style={styles.input}
              placeholder="3600"
              value={turnDuration}
              onChangeText={setTurnDuration}
              editable={!loading}
              keyboardType="number-pad"
              placeholderTextColor="#999"
            />
          </View>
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
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  errorText: {
    color: '#ef4444',
    marginBottom: 16,
    fontSize: 14,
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
