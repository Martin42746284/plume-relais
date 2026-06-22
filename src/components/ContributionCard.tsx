import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface ContributionCardProps {
  id: string;
  text: string;
  author: string;
  voteCount: number;
  hasVoted: boolean;
  isOwnContribution: boolean;
  onVote: () => void;
}

export function ContributionCard({
  id,
  text,
  author,
  voteCount,
  hasVoted,
  isOwnContribution,
  onVote,
}: ContributionCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.text} numberOfLines={3}>
          {text}
        </Text>
        <Text style={styles.author}>by {author}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.voteCount}>
          <Text style={styles.voteNumber}>{voteCount}</Text>
          <Text style={styles.voteLabel}>vote{voteCount !== 1 ? 's' : ''}</Text>
        </View>

        {!isOwnContribution && (
          <TouchableOpacity
            style={[styles.voteButton, hasVoted && styles.votedButton]}
            onPress={onVote}
            disabled={hasVoted}
          >
            <Text style={[styles.voteButtonText, hasVoted && styles.votedButtonText]}>
              {hasVoted ? '✓ Voted' : '🗳️ Vote'}
            </Text>
          </TouchableOpacity>
        )}

        {isOwnContribution && (
          <View style={styles.ownBadge}>
            <Text style={styles.ownBadgeText}>Your entry</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  content: {
    marginBottom: 12,
  },
  text: {
    fontSize: 14,
    color: '#1f2937',
    lineHeight: 20,
    marginBottom: 8,
  },
  author: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  voteCount: {
    alignItems: 'center',
  },
  voteNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  voteLabel: {
    fontSize: 11,
    color: '#6b7280',
  },
  voteButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  votedButton: {
    backgroundColor: '#d1d5db',
  },
  voteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  votedButtonText: {
    color: '#6b7280',
  },
  ownBadge: {
    backgroundColor: '#f3e8ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#d8b4fe',
  },
  ownBadgeText: {
    color: '#7c3aed',
    fontSize: 12,
    fontWeight: '600',
  },
});
