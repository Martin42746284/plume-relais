import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useStoryStore } from '../../../store/storyStore';
import { useAuthStore } from '../../../store/authStore';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { AnimatedFade } from '../../../components/AnimatedFade';
import { useRealtimeSubscription } from '../../../hooks/useRealtimeSubscription';
import { useCallback } from 'react';
import { colors, spacing, borderRadius, typography, shadows } from '../../../styles/theme';
import { StoryCardSkeleton } from '../../../components/SkeletonLoader';
import { Button } from '../../../components/Button';

export default function StoriesScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { myStories, openStories, completedStories, loading, error, fetchMyStories, fetchOpenStories, fetchCompletedStories } =
    useStoryStore();
  const [activeTab, setActiveTab] = useState<'my' | 'open' | 'completed'>('open');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchMyStories(user.id);
      fetchOpenStories();
      fetchCompletedStories();
    }
  }, [user?.id]);

  const handleRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    try {
      await Promise.all([
        fetchMyStories(user.id),
        fetchOpenStories(),
        fetchCompletedStories(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  // Real-time subscription: stories changes
  useRealtimeSubscription('stories', '', {
    onInsert: () => {
      if (user?.id) {
        fetchMyStories(user.id);
        fetchOpenStories();
        fetchCompletedStories();
      }
    },
    onUpdate: () => {
      if (user?.id) {
        fetchMyStories(user.id);
        fetchOpenStories();
        fetchCompletedStories();
      }
    },
    onDelete: () => {
      if (user?.id) {
        fetchMyStories(user.id);
        fetchOpenStories();
        fetchCompletedStories();
      }
    },
  });

  const handleCreateStory = () => {
    router.push('/(app)/create-story');
  };

  const handleStoryPress = (storyId: string) => {
    router.push(`/(app)/story/${storyId}`);
  };

  const StoryCard = ({ story }: { story: any }) => {
    // Check if global timer has expired
    const timerExpired = story && story.total_duration && story.created_at
      ? (Date.now() - new Date(story.created_at).getTime()) / 1000 > story.total_duration
      : false;

    const isCompleted = timerExpired || story.status === 'completed';
    const statusColor = isCompleted ? colors.success : colors.primary;

    return (
      <TouchableOpacity
        style={[styles.storyCard, shadows.md]}
        onPress={() => handleStoryPress(story.id)}
        activeOpacity={0.7}
      >
        {story.cover_image_url && (
          <Image
            source={{ uri: story.cover_image_url }}
            style={styles.storyCardImage}
          />
        )}
        <View style={[styles.storyCardHeader, story.cover_image_url && styles.storyCardHeaderOverlay]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.storyTitle} numberOfLines={2}>
              {story.title}
            </Text>
            <Text style={styles.storyAuthor}>by {story.creator?.username}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: isCompleted ? colors.successLight : colors.primaryLight },
            ]}
          >
            <Text style={[styles.statusText, { color: statusColor }]}>
              {isCompleted ? 'C' : 'A'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Check if timer has expired for a story
  const isStoryExpired = (story: any) => {
    return story && story.total_duration && story.created_at
      ? (Date.now() - new Date(story.created_at).getTime()) / 1000 > story.total_duration
      : false;
  };

  // Get truly completed stories (either DB status='completed' OR timer expired)
  const actuallyCompletedStories = [
    ...completedStories,
    ...openStories.filter(story => isStoryExpired(story))
  ];

  // Get truly open stories (status='active' AND timer NOT expired)
  const actuallyOpenStories = openStories.filter(story => !isStoryExpired(story));

  const currentStories =
    activeTab === 'my' ? myStories : activeTab === 'open' ? actuallyOpenStories : actuallyCompletedStories;

  return (
    <View style={styles.container}>
      <View style={[styles.header, shadows.sm]}>
        <Text style={styles.headerTitle}>Histoires</Text>
        <Button
          label="+ Créer"
          onPress={handleCreateStory}
          variant="primary"
          size="sm"
          fullWidth={false}
          style={{ width: 'auto', paddingHorizontal: spacing.lg }}
        />
      </View>

      <View style={styles.tabs}>
        {(['my', 'open', 'completed'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'my' ? 'Mes histoires' : tab === 'open' ? 'Ouvertes' : 'Complétées'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && currentStories.length === 0 ? (
        <LoadingState />
      ) : error ? (
        <View style={styles.center}>
          <EmptyState
            icon="❌"
            title="Erreur lors du chargement"
            message={error}
            actionLabel="Réessayer"
            onAction={handleRefresh}
          />
        </View>
      ) : currentStories.length === 0 ? (
        <View style={styles.center}>
          <EmptyState
            icon={activeTab === 'my' ? '📝' : activeTab === 'open' ? '📖' : '✅'}
            title={
              activeTab === 'my'
                ? 'Aucune histoire pour le moment'
                : activeTab === 'open'
                ? 'Aucune histoire ouverte'
                : 'Aucune histoire complétée'
            }
            message={
              activeTab === 'my'
                ? 'Créez une histoire et commencez le relais!'
                : activeTab === 'open'
                ? 'Revenez plus tard pour de nouvelles histoires'
                : 'Les histoires complétées s\'afficheront ici'
            }
          />
        </View>
      ) : (
        <FlatList
          data={currentStories}
          renderItem={({ item, index }) => (
            <AnimatedFade delay={index * 50}>
              <StoryCard story={item} />
            </AnimatedFade>
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.neutral.white,
  },
  headerTitle: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
    paddingHorizontal: spacing.lg,
  },
  tab: {
    paddingVertical: spacing.md,
    marginRight: spacing['3xl'],
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[500],
    fontWeight: typography.fontWeight.medium,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  storyCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  storyCardImage: {
    width: '100%',
    height: 150,
    backgroundColor: colors.neutral[200],
  },
  storyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
  },
  storyCardHeaderOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  storyTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  storyAuthor: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    minWidth: 40,
    alignItems: 'center',
  },
  statusText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[400],
  },
});
