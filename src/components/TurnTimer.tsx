import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTurnTimer } from '../hooks/useTurnTimer';

interface TurnTimerProps {
  createdAt: string | null | undefined;
  duration: number | null | undefined;
  enabled?: boolean;
  onTimeUp?: () => void;
}

export const TurnTimer = ({ createdAt, duration, enabled = true, onTimeUp }: TurnTimerProps) => {
  const { timeRemaining, isTimeUp, formattedTime } = useTurnTimer(createdAt, duration, enabled);

  // Call onTimeUp when time is up
  useEffect(() => {
    if (isTimeUp && onTimeUp) {
      onTimeUp();
    }
  }, [isTimeUp, onTimeUp]);

  const isWarning = timeRemaining > 0 && timeRemaining <= 300; // 5 minutes

  return (
    <View style={[styles.container, isWarning && styles.warning, isTimeUp && styles.timeUp]}>
      <Text style={[styles.label, (isWarning || isTimeUp) && styles.labelWarning]}>
        {isTimeUp ? 'Time Up!' : 'Time Remaining'}
      </Text>
      <Text style={[styles.time, (isWarning || isTimeUp) && styles.timeWarning]}>
        {formattedTime}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#dbeafe',
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6',
  },
  warning: {
    backgroundColor: '#fef3c7',
    borderLeftColor: '#f59e0b',
  },
  timeUp: {
    backgroundColor: '#fee2e2',
    borderLeftColor: '#ef4444',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e40af',
  },
  labelWarning: {
    color: '#92400e',
  },
  time: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e40af',
    marginTop: 4,
  },
  timeWarning: {
    color: '#dc2626',
  },
});
