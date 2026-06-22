import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useReputationStore, type Badge } from '../store/reputationStore';

interface BadgeDisplayProps {
  badges: Badge[];
}

export function BadgeDisplay({ badges }: BadgeDisplayProps) {
  const { getBadgeInfo } = useReputationStore();

  if (badges.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Badges</Text>
      <FlatList
        data={badges}
        keyExtractor={(item) => item.id}
        numColumns={2}
        scrollEnabled={false}
        renderItem={({ item }) => {
          const info = getBadgeInfo(item.badge_type as any);
          return (
            <View style={styles.badgeCard}>
              <Text style={styles.badgeIcon}>{info.icon}</Text>
              <Text style={styles.badgeLabel}>{info.label}</Text>
              <Text style={styles.badgeCount}>×{item.count}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  badgeCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 12,
    margin: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  badgeIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  badgeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'center',
  },
  badgeCount: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 4,
  },
});
