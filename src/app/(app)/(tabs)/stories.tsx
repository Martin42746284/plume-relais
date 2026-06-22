import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useStoryStore } from '../../../store/storyStore';
import { useAuthStore } from '../../../store/authStore';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { AnimatedFade } from '../../../components/AnimatedFade';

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

    return (
      <TouchableOpacity
        style={styles.storyCard}
        onPress={() => handleStoryPress(story.id)}
      >
        <Text style={styles.storyTitle} numberOfLines={2}>
          {story.title}
        </Text>
        <Text style={styles.storyAuthor}>{story.creator?.username}</Text>
        <Text style={styles.storyStatus}>
          {isCompleted ? '✅ Completed' : '🟢 Active'}
        </Text>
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Stories</Text>
        <TouchableOpacity style={styles.createButton} onPress={handleCreateStory}>
          <Text style={styles.createButtonText}>+ Create</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {(['my', 'open', 'completed'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'my' ? 'My Stories' : tab === 'open' ? 'Open' : 'Completed'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && currentStories.length === 0 ? (
        <LoadingState message="Loading stories..." />
      ) : error ? (
        <View style={styles.center}>
          <EmptyState
            icon="⚠️"
            title="Error Loading Stories"
            description={error}
            actionLabel="Try Again"
            onAction={handleRefresh}
          />
        </View>
      ) : currentStories.length === 0 ? (
        <View style={styles.center}>
          <EmptyState
            icon={activeTab === 'my' ? '📝' : activeTab === 'open' ? '🎯' : '✅'}
            title={
              activeTab === 'my'
                ? 'No Stories Yet'
                : activeTab === 'open'
                ? 'No Open Stories'
                : 'No Completed Stories'
            }
            description={
              activeTab === 'my'
                ? 'Create a story and start the relay!'
                : activeTab === 'open'
                ? 'Check back later for new stories to join'
                : 'Completed stories will appear here'
            }
            actionLabel={activeTab === 'my' ? 'Create Story' : undefined}
            onAction={activeTab === 'my' ? handleCreateStory : undefined}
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
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  createButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  createButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingHorizontal: 16,
  },
  tab: {
    paddingVertical: 12,
    marginRight: 24,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#3b82f6',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#3b82f6',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  storyCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  storyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  storyAuthor: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  storyStatus: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '600',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
});
