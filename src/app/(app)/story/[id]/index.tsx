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
  TextInput,
  Platform,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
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
import { storyExportService } from '../../../../utils/storyExport';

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
  const [reactions, setReactions] = useState<{ [key: string]: number }>({});
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);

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

  // Load reactions
  useEffect(() => {
    if (id && currentStory?.status === 'completed') {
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

            // Check user reaction
            if (user?.id) {
              const { data: userReact } = await supabase
                .from('reactions')
                .select('reaction_type')
                .eq('story_id', id)
                .eq('user_id', user.id)
                .single();

              if (userReact) {
                setUserReaction(userReact.reaction_type);
              }
            }
          }
        } catch (error) {
          console.error('Error fetching reactions:', error);
        }
      };

      fetchReactions();
    }
  }, [id, currentStory?.status, user?.id]);

  // Update meta tags for social sharing
  useEffect(() => {
    if (currentStory && typeof document !== 'undefined') {
      const title = currentStory.title;
      const description = paragraphs[0]?.substring(0, 160) || 'A collaborative storytelling platform';
      const imageUrl = currentStory.cover_image_url || '';
      const url = typeof window !== 'undefined' ? window.location.href : '';

      // Update page title
      document.title = `${title} | Plume Relais`;

      // Update or create meta tags
      const updateMetaTag = (name: string, content: string, property: boolean = false) => {
        let tag = document.querySelector(
          property ? `meta[property="${name}"]` : `meta[name="${name}"]`
        ) as HTMLMetaElement;

        if (!tag) {
          tag = document.createElement('meta');
          property ? tag.setAttribute('property', name) : tag.setAttribute('name', name);
          document.head.appendChild(tag);
        }
        tag.setAttribute('content', content);
      };

      updateMetaTag('description', description);
      updateMetaTag('og:title', title, true);
      updateMetaTag('og:description', description, true);
      updateMetaTag('og:type', 'article', true);
      updateMetaTag('og:url', url, true);

      if (imageUrl) {
        updateMetaTag('og:image', imageUrl, true);
        updateMetaTag('og:image:width', '1200', true);
        updateMetaTag('og:image:height', '630', true);
      }

      updateMetaTag('twitter:card', 'summary_large_image');
      updateMetaTag('twitter:title', title);
      updateMetaTag('twitter:description', description);
      if (imageUrl) {
        updateMetaTag('twitter:image', imageUrl);
      }
    }
  }, [currentStory, paragraphs]);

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
    router.push((`/(app)/story/${id}/contribute`) as any);
  };

  const handleLike = async (storyId: string) => {
    if (!user?.id) return;

    try {
      if (userReaction === '❤️') {
        // Unlike
        await supabase
          .from('reactions')
          .delete()
          .eq('story_id', storyId)
          .eq('user_id', user.id)
          .eq('reaction_type', '❤️');

        setUserReaction(null);
        setReactions(prev => ({
          ...prev,
          '❤️': Math.max(0, (prev['❤️'] || 0) - 1)
        }));
      } else {
        // Like
        await supabase.from('reactions').upsert(
          [
            {
              story_id: storyId,
              user_id: user.id,
              reaction_type: '❤️',
            },
          ],
          { onConflict: 'story_id,user_id,reaction_type' }
        );

        setUserReaction('❤️');
        setReactions(prev => ({
          ...prev,
          '❤️': (prev['❤️'] || 0) + 1
        }));
      }
    } catch (error) {
      console.error('Error updating like:', error);
    }
  };

  const fetchComments = async () => {
    if (!id) return;
    try {
      const { data } = await supabase
        .from('comments')
        .select('*, profiles(username, avatar_url)')
        .eq('story_id', id)
        .order('created_at', { ascending: false });

      if (data) {
        setComments(data);
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleSubmitComment = async () => {
    if (!id || !user?.id || !commentText.trim()) return;

    try {
      await supabase.from('comments').insert([
        {
          story_id: id,
          user_id: user.id,
          text: commentText,
        },
      ]);

      setCommentText('');
      fetchComments();
      addToast('Commentaire ajouté!', 'success');
    } catch (error) {
      console.error('Error submitting comment:', error);
      addToast('Erreur lors de l\'ajout du commentaire', 'error');
    }
  };

  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments]);

  const handleShare = async () => {
    if (Platform.OS === 'web') {
      setShowShareModal(true);
    } else {
      // Mobile: use native Share API
      try {
        if (!currentStory) return;
        const deepLink = Linking.createURL(`story/${id}`);
        await storyExportService.shareStoryWithLink(currentStory, deepLink);
      } catch (error) {
        console.error('Error sharing:', error);
        addToast('Erreur lors du partage', 'error');
      }
    }
  };

  const shareToNetwork = (network: string) => {
    const title = currentStory?.title || 'Plume Relais';
    const firstParagraph = paragraphs[0]?.substring(0, 150) || '';
    const shareMessage = `${title}\n\n${firstParagraph}...`;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const encodedMessage = encodeURIComponent(shareMessage);
    const encodedUrl = encodeURIComponent(shareUrl);

    let url = '';
    switch (network) {
      case 'facebook':
        url = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedMessage}`;
        break;
      case 'twitter':
        url = `https://twitter.com/intent/tweet?text=${encodedMessage}&url=${encodedUrl}&hashtags=PlumeRelais`;
        break;
      case 'whatsapp':
        url = `https://wa.me/?text=${encodedMessage}%20${encodedUrl}`;
        break;
      case 'linkedin':
        url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
        break;
      case 'copy':
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          const fullContent = `${shareMessage}\n\nLire la story complète: ${shareUrl}`;
          navigator.clipboard.writeText(fullContent);
          addToast('Lien copié!', 'success');
        }
        setShowShareModal(false);
        return;
    }

    if (url && typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    setShowShareModal(false);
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
              <View>
                <View style={styles.actionsContainer}>
                  <Button
                    label="Lire l’histoire"
                    onPress={() => router.push((`/(app)/story/${id}/read`) as any)}
                    variant="primary"
                  />
                </View>

                <View style={styles.actionBarTop}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => router.push((`/(app)/story/${id}/branches`) as any)}
                  >
                    <Text style={styles.actionIcon}>🌳</Text>
                    <Text style={styles.actionLabel}>Branches</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.actionBar}>
                  <TouchableOpacity
                    style={[styles.actionButton, userReaction === '❤️' && styles.actionButtonActive]}
                    onPress={() => handleLike(id!)}
                  >
                    <Text style={styles.actionIcon}>❤️</Text>
                    <Text style={[styles.actionLabel, userReaction === '❤️' && styles.actionLabelActive]}>
                      {(reactions['❤️'] || 0) > 0 ? reactions['❤️'] : 'J\'aime'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => setShowComments(!showComments)}
                  >
                    <Text style={styles.actionIcon}>💬</Text>
                    <Text style={styles.actionLabel}>Commenter</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={handleShare}
                  >
                    <Text style={styles.actionIcon}>↗️</Text>
                    <Text style={styles.actionLabel}>Partager</Text>
                  </TouchableOpacity>
                </View>

                {showComments && (
                  <View style={styles.commentsSection}>
                    <ScrollView style={styles.commentsList}>
                      {comments.length === 0 ? (
                        <Text style={styles.emptyCommentsText}>Aucun commentaire pour le moment</Text>
                      ) : (
                        comments.map((comment) => (
                          <View key={comment.id} style={styles.commentItem}>
                            <Text style={styles.commentAuthor}>
                              {comment.profiles?.username || 'Anonyme'}
                            </Text>
                            <Text style={styles.commentText}>{comment.text}</Text>
                          </View>
                        ))
                      )}
                    </ScrollView>

                    {user && (
                      <View style={styles.commentInputContainer}>
                        <TextInput
                          style={styles.commentInput}
                          placeholder="Ajouter un commentaire..."
                          value={commentText}
                          onChangeText={setCommentText}
                          multiline
                          maxLength={500}
                        />
                        <TouchableOpacity
                          style={styles.submitButton}
                          onPress={handleSubmitComment}
                        >
                          <Text style={styles.submitButtonText}>Envoyer</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.completedMessage}>
                  <Text style={styles.completedMessageText}>This story has been completed</Text>
                </View>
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
                        onPress={() => router.push((`/(app)/story/${id}/vote`) as any)}
                        variant="outline"
                      />
                    </View>
                  )}
                  {isCreator && hasVote && (
                    <View style={styles.actionButtonWrapper}>
                      <Button
                        label="Manage"
                        onPress={() => router.push((`/(app)/story/${id}/manage`) as any)}
                        variant="outline"
                      />
                    </View>
                  )}
                  <View style={styles.actionButtonWrapper}>
                    <Button
                      label="Branches"
                      onPress={() => router.push((`/(app)/story/${id}/branches`) as any)}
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
                  onPress={() => router.push((`/(app)/story/${id}/branches`) as any)}
                  variant="outline"
                />
              </View>
            );
          }

          return null;
        })()}
      </View>

      <Modal
        visible={showShareModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.shareModalOverlay}>
          <View style={styles.shareModalContent}>
            <View style={styles.shareModalHeader}>
              <Text style={styles.shareModalTitle}>Partager cette story</Text>
              <TouchableOpacity onPress={() => setShowShareModal(false)}>
                <Text style={styles.shareModalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.shareOptions}>
              <TouchableOpacity
                style={styles.shareOption}
                onPress={() => shareToNetwork('facebook')}
              >
                <Text style={styles.shareOptionIcon}>f</Text>
                <Text style={styles.shareOptionLabel}>Facebook</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.shareOption}
                onPress={() => shareToNetwork('twitter')}
              >
                <Text style={styles.shareOptionIcon}>𝕏</Text>
                <Text style={styles.shareOptionLabel}>Twitter</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.shareOption}
                onPress={() => shareToNetwork('whatsapp')}
              >
                <Text style={styles.shareOptionIcon}>💬</Text>
                <Text style={styles.shareOptionLabel}>WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.shareOption}
                onPress={() => shareToNetwork('linkedin')}
              >
                <Text style={styles.shareOptionIcon}>in</Text>
                <Text style={styles.shareOptionLabel}>LinkedIn</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.shareOption}
                onPress={() => shareToNetwork('copy')}
              >
                <Text style={styles.shareOptionIcon}>🔗</Text>
                <Text style={styles.shareOptionLabel}>Copier le lien</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  actionBarTop: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
  },
  actionIcon: {
    fontSize: 18,
  },
  actionLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },
  actionButtonActive: {
    backgroundColor: colors.primary,
  },
  actionLabelActive: {
    color: colors.neutral.white,
  },
  commentsSection: {
    backgroundColor: colors.neutral[50],
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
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
  commentsList: {
    maxHeight: 250,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  commentItem: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  commentAuthor: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
    textTransform: 'capitalize',
  },
  commentText: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[700],
    lineHeight: 20,
  },
  emptyCommentsText: {
    textAlign: 'center',
    color: colors.neutral[400],
    marginVertical: spacing.lg,
    fontSize: typography.fontSize.sm,
  },
  commentInputContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.neutral[200],
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.neutral.white,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-end',
  },
  commentInput: {
    flex: 1,
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.fontSize.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    maxHeight: 100,
    color: colors.neutral[900],
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: colors.neutral.white,
    fontWeight: typography.fontWeight.bold,
    fontSize: typography.fontSize.sm,
  },
  shareModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareModalContent: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    width: '90%',
    maxWidth: 400,
  },
  shareModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
    paddingBottom: spacing.md,
  },
  shareModalTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
  },
  shareModalClose: {
    fontSize: 24,
    color: colors.neutral[500],
  },
  shareOptions: {
    gap: spacing.md,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.md,
    gap: spacing.md,
  },
  shareOptionIcon: {
    fontSize: 24,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },
  shareOptionLabel: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
  },
});
