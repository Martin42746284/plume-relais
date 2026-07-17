import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { useStoryStore } from '../../store/storyStore';
import { useToastStore } from '../../store/toastStore';
import { useImageUpload } from '../../hooks/useImageUpload';
import { colors, spacing, borderRadius, typography } from '../../styles/theme';
import { Button } from '../../components/Button';
import { FormInput } from '../../components/FormInput';

export default function CreateStoryScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { createStory, loading } = useStoryStore();
  const { addToast } = useToastStore();

  const [title, setTitle] = useState('');
  const [openingParagraph, setOpeningParagraph] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [maxContributions, setMaxContributions] = useState('10');
  const [totalDuration, setTotalDuration] = useState('3600');
  const [displayMode, setDisplayMode] = useState<'full' | 'blind'>('full');
  const [openSelect, setOpenSelect] = useState<'visibility' | 'displayMode' | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { uploading, selectAndUpload } = useImageUpload();

  const handlePickCoverImage = async () => {
    if (uploading) return;
    try {
      // Note: Make sure the 'story-covers' bucket exists in Supabase Storage
      // Go to Supabase → Storage → Create new bucket "story-covers" (public)
      const result = await selectAndUpload('story-covers', user?.id || 'anonymous');
      if (result) {
        setCoverImageUrl(result.url);
        addToast('✅ Cover image uploaded!', 'success');
      } else {
        addToast('Image upload cancelled', 'info');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload image';
      addToast(`❌ ${message}`, 'error');
      console.error('Cover image upload error:', err);
    }
  };

  const handleCreate = async () => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) {
      newErrors.title = 'Please enter a story title';
    }

    if (!openingParagraph.trim()) {
      newErrors.openingParagraph = 'Please enter an opening paragraph';
    }

    if (!user?.id) {
      addToast('You must be logged in', 'error');
      return;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setErrors({});
      const maxContribsNum = parseInt(maxContributions);
      const totalDurationNum = parseInt(totalDuration);
      const newErrors: Record<string, string> = {};

      if (isNaN(maxContribsNum) || maxContribsNum < 1) {
        newErrors.maxContributions = 'Must be greater than 0';
      }

      if (isNaN(totalDurationNum) || totalDurationNum < 60) {
        newErrors.totalDuration = 'Must be at least 60 seconds';
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }

      // Auto-calculate turn duration as 1/3 of total duration
      // This gives a reasonable default for each turn
      const turnDurationNum = Math.max(300, Math.floor(totalDurationNum / 3));

      await createStory({
        creator_id: user.id,
        title: title.trim(),
        opening_paragraph: openingParagraph.trim(),
        visibility,
        max_contributions: maxContribsNum,
        turn_duration: turnDurationNum,
        total_duration: totalDurationNum,
        display_mode: displayMode,
        status: 'active',
        cover_image_url: coverImageUrl || undefined,
      });

      addToast('Story created successfully!', 'success');
      router.back();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create story';
      addToast(message, 'error');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Create New Story</Text>

        <FormInput
          label="Story Title *"
          placeholder="Enter story title"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
          editable={!loading}
        />

        <FormInput
          label="Opening Paragraph *"
          placeholder="Start your story..."
          value={openingParagraph}
          onChangeText={setOpeningParagraph}
          error={errors.openingParagraph}
          editable={!loading}
          multiline
          numberOfLines={4}
        />

        <View style={styles.coverImageSection}>
          <Text style={styles.label}>Cover Image (Optional)</Text>
          {coverImageUrl && (
            <Image
              source={{ uri: coverImageUrl }}
              style={styles.coverImagePreview}
            />
          )}
          <TouchableOpacity
            style={[
              styles.uploadButton,
              (uploading || loading) && styles.uploadButtonDisabled,
            ]}
            onPress={handlePickCoverImage}
            disabled={uploading || loading}
          >
            {uploading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.uploadButtonText}>
                {coverImageUrl ? 'Change Image' : 'Upload Image'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <View style={[styles.field, styles.fieldHalf]}>
            <Text style={styles.label}>Visibility</Text>
            <TouchableOpacity
              style={[styles.selectButton, !loading && styles.selectButtonActive]}
              onPress={() => setOpenSelect('visibility')}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.selectText}>
                {visibility === 'public' ? 'Public' : 'Private'}
              </Text>
              <Text style={styles.chevron}>⌄</Text>
            </TouchableOpacity>
            {openSelect === 'visibility' && (
              <View style={styles.dropdown}>
                {[
                  { value: 'public', label: 'Public' },
                  { value: 'private', label: 'Private' },
                ].map((option) => {
                  const selected = visibility === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.dropdownOption, selected && styles.dropdownOptionSelected]}
                      onPress={() => {
                        setVisibility(option.value as 'public' | 'private');
                        setOpenSelect(null);
                      }}
                    >
                      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                        {option.label}
                      </Text>
                      {selected ? <Text style={styles.checkmark}>✓</Text> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          <View style={[styles.field, styles.fieldHalf]}>
            <Text style={styles.label}>Display Mode</Text>
            <TouchableOpacity
              style={[styles.selectButton, !loading && styles.selectButtonActive]}
              onPress={() => setOpenSelect('displayMode')}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.selectText}>
                {displayMode === 'full' ? 'Full' : 'Blind'}
              </Text>
              <Text style={styles.chevron}>⌄</Text>
            </TouchableOpacity>
            {openSelect === 'displayMode' && (
              <View style={styles.dropdown}>
                {[
                  { value: 'full', label: 'Full' },
                  { value: 'blind', label: 'Blind' },
                ].map((option) => {
                  const selected = displayMode === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.dropdownOption, selected && styles.dropdownOptionSelected]}
                      onPress={() => {
                        setDisplayMode(option.value as 'full' | 'blind');
                        setOpenSelect(null);
                      }}
                    >
                      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                        {option.label}
                      </Text>
                      {selected ? <Text style={styles.checkmark}>✓</Text> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.field, styles.fieldHalf]}>
            <FormInput
              label="Max Contributions"
              placeholder="10"
              value={maxContributions}
              onChangeText={setMaxContributions}
              error={errors.maxContributions}
              editable={!loading}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <FormInput
          label="Total Story Duration (sec) *"
          placeholder="3600"
          value={totalDuration}
          onChangeText={setTotalDuration}
          error={errors.totalDuration}
          editable={!loading}
          keyboardType="number-pad"
        />
        <Text style={styles.helperText}>
          The story will automatically complete when this timer expires. Each turn will default to 1/3 of this duration (min 5 min)
        </Text>

        <View style={styles.buttonsContainer}>
          <Button
            label="Create Story"
            onPress={handleCreate}
            variant="primary"
            loading={loading}
            disabled={loading}
          />

          <Button
            label="Cancel"
            onPress={() => router.back()}
            variant="outline"
            disabled={loading}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
  },
  content: {
    padding: spacing.lg,
  },
  title: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing['3xl'],
  },
  field: {
    marginBottom: spacing.lg,
  },
  fieldHalf: {
    flex: 1,
    marginRight: spacing.sm,
  },
  row: {
    flexDirection: 'row',
  },
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[700],
    marginBottom: spacing.sm,
  },
  selectButton: {
    borderWidth: 1,
    borderColor: colors.neutral[300],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectButtonActive: {
    borderColor: colors.primary,
  },
  selectText: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: colors.neutral[900],
  },
  chevron: {
    fontSize: typography.fontSize.lg,
    color: colors.neutral[500],
  },
  dropdown: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral.white,
    overflow: 'hidden',
    zIndex: 10,
  },
  dropdownOption: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownOptionSelected: {
    backgroundColor: colors.primaryLight,
  },
  checkmark: {
    color: colors.primary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
  },
  optionsContainer: {
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.neutral[300],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral.white,
    overflow: 'hidden',
  },
  option: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.neutral[200],
  },
  optionText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[600],
  },
  optionTextSelected: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  helperText: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    fontStyle: 'italic',
  },
  coverImageSection: {
    marginBottom: spacing.lg,
  },
  coverImagePreview: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.neutral[200],
  },
  uploadButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadButtonDisabled: {
    opacity: 0.6,
  },
  uploadButtonText: {
    color: colors.neutral.white,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  buttonsContainer: {
    gap: spacing.lg,
    marginTop: spacing.lg,
  },
});
