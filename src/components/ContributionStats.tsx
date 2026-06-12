import { View, Text, StyleSheet } from 'react-native';

interface ContributionStatsProps {
  totalVotes: number;
  participantCount: number;
  contributionCount: number;
}

export const ContributionStats = ({
  totalVotes,
  participantCount,
  contributionCount,
}: ContributionStatsProps) => {
  return (
    <View style={styles.container}>
      <StatItem
        label="Contributions"
        value={contributionCount.toString()}
        icon="✏️"
      />
      <StatItem
        label="Votes Cast"
        value={totalVotes.toString()}
        icon="🗳️"
      />
      <StatItem
        label="Participants"
        value={participantCount.toString()}
        icon="👥"
      />
    </View>
  );
};

interface StatItemProps {
  label: string;
  value: string;
  icon: string;
}

const StatItem = ({ label, value, icon }: StatItemProps) => (
  <View style={styles.item}>
    <Text style={styles.icon}>{icon}</Text>
    <View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: '#f0f9ff',
    borderBottomWidth: 1,
    borderBottomColor: '#bfdbfe',
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e7ff',
  },
  icon: {
    fontSize: 18,
  },
  label: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
  },
  value: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e40af',
  },
});
