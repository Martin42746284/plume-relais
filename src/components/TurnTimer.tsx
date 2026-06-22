import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface TurnTimerProps {
  createdAt: string | undefined;
  duration?: number;
  durationSeconds?: number;
  enabled?: boolean;
  onExpire?: () => void;
}

export function TurnTimer({ createdAt, duration, durationSeconds, enabled = true, onExpire }: TurnTimerProps) {
  const finalDuration = durationSeconds || duration || 0;
  const [timeRemaining, setTimeRemaining] = useState(0);

  useEffect(() => {
    if (!enabled || finalDuration === 0 || !createdAt) return;

    const calculateTimeRemaining = () => {
      const created = new Date(createdAt).getTime();
      const now = new Date().getTime();
      const elapsed = (now - created) / 1000;
      const remaining = Math.max(0, finalDuration - elapsed);

      setTimeRemaining(remaining);

      if (remaining === 0 && onExpire) {
        onExpire();
      }
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [createdAt, finalDuration, enabled, onExpire]);

  if (!enabled || finalDuration === 0) {
    return null;
  }

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = Math.floor(timeRemaining % 60);
  const isExpired = timeRemaining === 0;

  return (
    <View style={[styles.container, isExpired && styles.expired]}>
      <Text style={styles.label}>Time Remaining</Text>
      <Text style={styles.time}>
        {minutes}:{seconds.toString().padStart(2, '0')}
      </Text>
      {isExpired && (
        <Text style={styles.expiredText}>⏹️ This turn has ended</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f0f9ff',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
    marginVertical: 12,
  },
  expired: {
    backgroundColor: '#fef2f2',
    borderLeftColor: '#ef4444',
  },
  label: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  time: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  expiredText: {
    fontSize: 13,
    color: '#ef4444',
    fontWeight: '600',
    marginTop: 8,
  },
});
