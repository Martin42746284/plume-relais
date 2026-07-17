import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { useStoryStore } from '../../../../store/storyStore';
import { useAuthStore } from '../../../../store/authStore';
import { supabase } from '../../../../utils/supabase';
import { storyExportService } from '../../../../utils/storyExport';
import { colors, spacing, typography, shadows } from '../../../../styles/theme';

interface Comment {
  id: string;
  text: string;
  user_id: string;
  creator: { username: string };
  created_at: string;
}

export default function ReadStoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentStory, loading, fetchStoryDetail } = useStoryStore();
  const { user } = useAuthStore();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [reactions, setReactions] = useState<{ [key: string]: number }>({});
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [loadingComments, setLoadingComments] = useState(false);
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    if (id) {
      fetchStoryDetail(id);
      fetchComments();
      fetchReactions();
      checkUserReaction();
    }
  }, [id]);

  const fetchComments = async () => {
    try {
      setLoadingComments(true);
      const { data } = await supabase
        .from('comments')
        .select(`
          *,
          creator:user_id(username)
        `)
        .eq('story_id', id)
        .order('created_at', { ascending: false });

      if (data) {
        setComments(data as Comment[]);
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoadingComments(false);
    }
  };

  const fetchReactions = async () => {
    try {
      const { data } = await supabase
        .from('reactions')
        .select('reaction_type')
        .eq('story_id', id);

      if (data) {
        const counts: { [key: string]: number } = {};
        data.forEach((r: any) => {
          counts[r.reaction_type] = (counts[r.reaction_type] || 0) + 1;
        });
        setReactions(counts);
      }
    } catch (error) {
      console.error('Error fetching reactions:', error);
    }
  };

  const checkUserReaction = async () => {
    if (!user?.id) return;
    try {
      const { data } = await supabase
        .from('reactions')
        .select('reaction_type')
        .eq('story_id', id)
        .eq('user_id', user.id)
        .limit(1)
        .single();

      if (data) {
        setUserReaction(data.reaction_type);
      }
    } catch (error) {
      // No reaction yet
    }
  };

  const handleLike = async () => {
    if (!user?.id || !id) return;

    try {
      if (userReaction === '❤️') {
        // Unlike
        await supabase
          .from('reactions')
          .delete()
          .eq('story_id', id)
          .eq('user_id', user.id)
          .eq('reaction_type', '❤️');

        setUserReaction(null);

        // Update local state immediately
        setReactions(prev => ({
          ...prev,
          '❤️': Math.max(0, (prev['❤️'] || 0) - 1)
        }));
      } else {
        // Like - remove old reaction if exists
        if (userReaction) {
          await supabase
            .from('reactions')
            .delete()
            .eq('story_id', id)
            .eq('user_id', user.id)
            .eq('reaction_type', userReaction);
        }

        // Add like
        await supabase.from('reactions').upsert(
          [
            {
              story_id: id,
              user_id: user.id,
              reaction_type: '❤️',
            },
          ],
          { onConflict: 'story_id,user_id,reaction_type' }
        );

        setUserReaction('❤️');

        // Update local state immediately
        setReactions(prev => ({
          ...prev,
          '❤️': (prev['❤️'] || 0) + 1
        }));
      }
    } catch (error) {
      console.error('Error updating like:', error);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !user?.id || !id) return;

    try {
      const { data } = await supabase
        .from('comments')
        .insert([
          {
            story_id: id,
            user_id: user.id,
            text: newComment.trim(),
          },
        ])
        .select(`
          *,
          creator:user_id(username)
        `)
        .single();

      if (data) {
        setComments([data as Comment, ...comments]);
        setNewComment('');
      }
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleShareAsText = async () => {
    if (!currentStory) return;

    try {
      // Sur le web, copier dans le clipboard au lieu d'utiliser Share
      if (typeof window !== 'undefined') {
        try {
          await storyExportService.copyToClipboard(currentStory);
          alert('Story copied to clipboard! 📋');
        } catch (clipboardError) {
          // Si clipboard échoue, afficher le texte dans un alert
          const text = storyExportService.generateStoryText(currentStory);
          alert(`Story text:\n\n${text}`);
        }
      } else {
        // Sur mobile, utiliser Share
        const deepLink = Linking.createURL(`story/${id}`);
        await storyExportService.shareStoryWithLink(currentStory, deepLink);
      }
    } catch (error) {
      console.error('Error sharing text:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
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

  const totalReactions = Object.values(reactions).reduce((a, b) => a + b, 0);

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{currentStory.title}</Text>
        <Text style={styles.author}>by {currentStory.creator?.username}</Text>
      </View>

      {/* Cover Image */}
      {currentStory.cover_image_url && (
        <Image
          source={{ uri: currentStory.cover_image_url }}
          style={styles.coverImage}
        />
      )}

      {/* Story Content */}
      <View style={styles.content}>
        <View style={styles.paragraphBlock}>
          <Text style={styles.storyText}>{currentStory.opening_paragraph}</Text>
          <Text style={styles.paragraphAuthor}>— {currentStory.creator?.username || 'Auteur'}</Text>
        </View>
        {currentStory.contributions?.map((contribution: any) => (
          <View key={contribution.id} style={styles.paragraphBlock}>
            <Text style={styles.storyText}>{contribution.text}</Text>
            <Text style={styles.paragraphAuthor}>— {contribution.creator?.username || 'Contributeur'}</Text>
          </View>
        ))}
      </View>

      {/* Action Bar - Facebook/Instagram style */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={[styles.actionButton, userReaction === '❤️' && styles.actionButtonActive]}
          onPress={handleLike}
        >
          <Text style={styles.actionIcon}>❤️</Text>
          <Text style={[styles.actionLabel, userReaction === '❤️' && styles.actionLabelActive]}>
            {(reactions['❤️'] || 0) > 0 ? reactions['❤️'] : 'J\'aime'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setShowComments(true)}
        >
          <Text style={styles.actionIcon}>💬</Text>
          <Text style={styles.actionLabel}>
            {comments.length > 0 ? comments.length : 'Commenter'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleShareAsText}
        >
          <Text style={styles.actionIcon}>↗️</Text>
          <Text style={styles.actionLabel}>Partager</Text>
        </TouchableOpacity>
      </View>

      {/* Reactions Summary - affiche le like count */}
      {reactions['❤️'] && (
        <View style={styles.reactionsBar}>
          <View style={styles.reactionItem}>
            <Text style={styles.reactionEmoji}>❤️</Text>
            <Text style={styles.reactionCount}>{reactions['❤️']}</Text>
          </View>
        </View>
      )}

      {/* Comments Section */}
      {showComments && (
        <View style={styles.commentsSection}>
          <View style={styles.commentHeader}>
            <Text style={styles.commentsTitle}>Comments</Text>
            <TouchableOpacity onPress={() => setShowComments(false)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.commentInput}>
            <TextInput
              style={styles.input}
              placeholder="Write a comment..."
              value={newComment}
              onChangeText={setNewComment}
              placeholderTextColor={colors.neutral[400]}
              multiline
              numberOfLines={2}
            />
            <TouchableOpacity
              style={[styles.commentButton, !newComment.trim() && styles.commentButtonDisabled]}
              onPress={handleAddComment}
              disabled={!newComment.trim()}
            >
              <Text style={styles.commentButtonText}>Post</Text>
            </TouchableOpacity>
          </View>

          {loadingComments ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: spacing.md }} />
          ) : comments.length === 0 ? (
            <Text style={styles.noComments}>No comments yet. Be the first!</Text>
          ) : (
            <View style={styles.commentsList}>
              {comments.map((comment) => (
                <View key={comment.id} style={styles.comment}>
                  <Text style={styles.commentAuthor}>{comment.creator?.username}</Text>
                  <Text style={styles.commentText}>{comment.text}</Text>
                  <Text style={styles.commentDate}>
                    {new Date(comment.created_at).toLocaleDateString()}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    backgroundColor: colors.neutral.white,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.neutral[900],
    marginBottom: spacing.sm,
    lineHeight: 32,
  },
  author: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
    fontWeight: typography.fontWeight.medium,
  },
  coverImage: {
    width: '100%',
    height: 300,
    backgroundColor: colors.neutral[100],
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    backgroundColor: colors.neutral.white,
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.neutral.white,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[200],
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.neutral[50],
  },
  actionButtonActive: {
    backgroundColor: colors.primaryLight,
  },
  actionIcon: {
    fontSize: 22,
  },
  actionLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[600],
  },
  actionLabelActive: {
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },
  reactionPickerButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: colors.neutral[50],
  },
  reactionPickerButtonActive: {
    backgroundColor: colors.primaryLight,
    transform: [{ scale: 1.1 }],
  },
  reactionPickerEmoji: {
    fontSize: 24,
  },
  paragraphBlock: {
    marginBottom: spacing.xl,
  },
  storyText: {
    fontSize: 16,
    lineHeight: 28,
    color: colors.neutral[800],
    marginBottom: 0,
    textAlign: 'justify',
    fontFamily: 'Georgia, serif',
  },
  paragraphAuthor: {
    marginTop: spacing.sm,
    color: colors.neutral[500],
    fontSize: typography.fontSize.sm,
    fontStyle: 'italic',
    textAlign: 'right',
  },
  reactionsBar: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.neutral[50],
    flexWrap: 'wrap',
  },
  reactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.neutral.white,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  reactionEmoji: {
    fontSize: 20,
  },
  reactionCount: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },
  commentsSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.neutral.white,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[200],
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  commentsTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: '700',
    color: colors.neutral[900],
  },
  closeButton: {
    fontSize: 24,
    color: colors.neutral[400],
    padding: spacing.sm,
  },
  commentInput: {
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.neutral[300],
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.fontSize.sm,
    minHeight: 60,
    textAlignVertical: 'top',
    color: colors.neutral[900],
    backgroundColor: colors.neutral[50],
  },
  commentButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  commentButtonDisabled: {
    opacity: 0.5,
  },
  commentButtonText: {
    color: colors.neutral.white,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  commentsList: {
    gap: spacing.lg,
  },
  comment: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.neutral[50],
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  commentAuthor: {
    fontSize: typography.fontSize.sm,
    fontWeight: '700',
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  commentText: {
    fontSize: typography.fontSize.sm,
    lineHeight: 22,
    color: colors.neutral[800],
    marginBottom: spacing.sm,
  },
  commentDate: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
  },
  noComments: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[500],
  },
});
