import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../../utils/supabase';
import { colors, spacing, borderRadius, typography, shadows } from '../../../../styles/theme';
import { EmptyState } from '../../../../components/EmptyState';
import { Button } from '../../../../components/Button';

interface Branch {
  id: string;
  turn_id: string;
  text: string;
  creator?: { username: string };
  vote_count: number;
  created_at: string;
  turn_number?: number;
  is_canon: boolean;
}

export default function BranchesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupedByTurn, setGroupedByTurn] = useState<{ [key: number]: Branch[] }>({});

  useEffect(() => {
    if (id) {
      fetchBranches();
    }
  }, [id]);

  const fetchBranches = async () => {
    setLoading(true);
    try {
      // Get all contributions for this story
      const { data: contributions, error } = await supabase
        .from('contributions')
        .select(`
          id,
          turn_id,
          text,
          vote_count,
          created_at,
          is_canon,
          creator:user_id(username),
          turns:turn_id(turn_number)
        `)
        .eq('story_id', id)
        .order('turn_id', { ascending: true })
        .order('vote_count', { ascending: false });

      if (error) throw error;

      if (contributions) {
        // Map and group by turn
        const processedContributions = contributions.map((c: any) => ({
          id: c.id,
          turn_id: c.turn_id,
          text: c.text,
          creator: c.creator,
          vote_count: c.vote_count,
          created_at: c.created_at,
          is_canon: c.is_canon,
          turn_number: c.turns?.turn_number,
        })) as Branch[];

        setBranches(processedContributions);

        // Group by turn number
        const grouped: { [key: number]: Branch[] } = {};
        processedContributions.forEach((branch) => {
          const turnNum = branch.turn_number || 0;
          if (!grouped[turnNum]) {
            grouped[turnNum] = [];
          }
          grouped[turnNum].push(branch);
        });

        setGroupedByTurn(grouped);
      }
    } catch (error) {
      console.error('Failed to fetch branches:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, shadows.sm]}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Story Branches</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  const allTurns = Object.keys(groupedByTurn).map(Number).sort((a, b) => a - b);

  if (branches.length === 0) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, shadows.sm]}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Story Branches</Text>
          <View style={{ width: 40 }} />
        </View>
        <EmptyState
          icon="🌳"
          title="No Branches Yet"
          message="Contributions will appear here as the story progresses"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, shadows.sm]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Story Branches</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={allTurns}
        keyExtractor={(turn) => `turn-${turn}`}
        contentContainerStyle={styles.listContent}
        renderItem={({ item: turnNumber }) => (
          <View key={`turn-${turnNumber}`}>
            <Text style={styles.turnHeader}>Turn #{turnNumber}</Text>
            {groupedByTurn[turnNumber].map((branch, idx) => (
              <View
                key={`${branch.id}-${idx}`}
                style={[
                  styles.branchCard,
                  branch.is_canon && styles.branchCardCanon,
                  shadows.sm,
                ]}
              >
                {branch.is_canon && (
                  <View style={styles.canonBadge}>
                    <Text style={styles.canonBadgeText}>✓ Canon</Text>
                  </View>
                )}

                <View style={styles.branchHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.authorName}>{branch.creator?.username}</Text>
                    <Text style={styles.voteCount}>
                      {branch.vote_count} {branch.vote_count === 1 ? 'vote' : 'votes'}
                    </Text>
                  </View>
                  <Text style={styles.date}>
                    {new Date(branch.created_at).toLocaleDateString()}
                  </Text>
                </View>

                <Text style={styles.branchText}>{branch.text}</Text>
              </View>
            ))}
          </View>
        )}
      />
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
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  backButton: {
    fontSize: typography.fontSize.base,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  turnHeader: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[700],
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  branchCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    position: 'relative',
  },
  branchCardCanon: {
    borderColor: colors.success,
    borderWidth: 2,
    backgroundColor: '#fafffe',
  },
  canonBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  canonBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral.white,
  },
  branchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    marginRight: spacing.lg,
  },
  authorName: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  voteCount: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  date: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[400],
  },
  branchText: {
    fontSize: typography.fontSize.base,
    lineHeight: 24,
    color: colors.neutral[700],
    textAlign: 'justify',
  },
});
