import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useStoryStore } from '../../../../store/storyStore';
import { useAuthStore } from '../../../../store/authStore';
import { supabase } from '../../../../utils/supabase';
import { storyExportService } from '../../../../utils/storyExport';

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

  const handleReaction = async (reactionType: string) => {
    if (!user?.id || !id) return;

    try {
      // Remove old reaction if exists
      if (userReaction) {
        await supabase
          .from('reactions')
          .delete()
          .eq('story_id', id)
          .eq('user_id', user.id)
          .eq('reaction_type', userReaction);
      }

      // Add new reaction if different
      if (userReaction !== reactionType) {
        await supabase.from('reactions').insert([
          {
            story_id: id,
            user_id: user.id,
            reaction_type: reactionType,
          },
        ]);
      }

      setUserReaction(userReaction === reactionType ? null : reactionType);
      fetchReactions();
    } catch (error) {
      console.error('Error updating reaction:', error);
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

  const handleShare = async () => {
    if (!currentStory) return;

    try {
      // Share the full story text
      await storyExportService.shareStoryWithLink(
        currentStory,
        `plumerelais://story/${currentStory.id}`
      );
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleShareAsText = async () => {
    if (!currentStory) return;

    try {
      await storyExportService.shareStoryAsText(currentStory);
    } catch (error) {
      console.error('Error sharing text:', error);
    }
  };

  const handleExportAsFile = async () => {
    if (!currentStory) return;

    try {
      if (typeof window !== 'undefined') {
        storyExportService.downloadStoryAsText(currentStory);
      }
    } catch (error) {
      console.error('Error exporting:', error);
    }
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
        <View style={styles.buttonGroup}>
          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Text style={styles.shareButtonText}>Share 🔗</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton} onPress={handleShareAsText}>
            <Text style={styles.shareButtonText}>Share Text 📋</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton} onPress={handleExportAsFile}>
            <Text style={styles.shareButtonText}>Download 💾</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.reactions}>
        {['❤️', '👏', '😂', '🤔', '😍'].map((emoji) => (
          <TouchableOpacity
            key={emoji}
            style={[
              styles.reactionButton,
              userReaction === emoji && styles.reactionButtonSelected,
            ]}
            onPress={() => handleReaction(emoji)}
          >
            <Text style={styles.emoji}>{emoji}</Text>
            <Text style={styles.reactionCount}>
              {reactions[emoji] || 0}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.content}>
        <Text style={styles.storyText}>{currentStory.opening_paragraph}</Text>
        {currentStory.contributions?.map((contribution: any) => (
          <View key={contribution.id}>
            <Text style={styles.storyText}>{'\n\n' + contribution.text}</Text>
          </View>
        ))}
      </View>

      <View style={styles.commentsSection}>
        <Text style={styles.commentsTitle}>Comments</Text>

        <View style={styles.commentInput}>
          <TextInput
            style={styles.input}
            placeholder="Add a comment..."
            value={newComment}
            onChangeText={setNewComment}
            placeholderTextColor="#999"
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
          <ActivityIndicator size="small" color="#3b82f6" style={{ marginTop: 16 }} />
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
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  author: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  shareButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    minWidth: 80,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  reactions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  reactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
  },
  reactionButtonSelected: {
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  emoji: {
    fontSize: 18,
  },
  reactionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  content: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  storyText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#333',
  },
  commentsSection: {
    padding: 16,
  },
  commentsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  commentInput: {
    marginBottom: 16,
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  commentButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  commentButtonDisabled: {
    opacity: 0.5,
  },
  commentButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  commentsList: {
    gap: 12,
  },
  comment: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
    marginBottom: 6,
  },
  commentDate: {
    fontSize: 12,
    color: '#999',
  },
  noComments: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
});
