import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRef } from 'react';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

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
  const pulseAnim = useRef(new Animated.Value(1)).current;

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

  useEffect(() => {
    if (timeRemaining > 0 && timeRemaining <= 60) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [timeRemaining, pulseAnim]);

  if (!enabled || finalDuration === 0) {
    return null;
  }

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = Math.floor(timeRemaining % 60);
  const isExpired = timeRemaining === 0;
  const isLowTime = timeRemaining > 0 && timeRemaining <= 60;

  return (
    <Animated.View
      style={[
        styles.container,
        isExpired && styles.expired,
        isLowTime && { transform: [{ scale: pulseAnim }] },
      ]}
    >
      <Text style={styles.label}>⏱️ Time Remaining</Text>
      <Text style={[styles.time, isLowTime && styles.timeLow]}>
        {minutes}:{seconds.toString().padStart(2, '0')}
      </Text>
      {isExpired && (
        <Text style={styles.expiredText}>⏹️ This turn has ended</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primaryLight,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    marginVertical: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  expired: {
    backgroundColor: colors.dangerLight,
    borderLeftColor: colors.danger,
    shadowColor: colors.danger,
  },
  label: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[600],
    marginBottom: spacing.xs,
    fontWeight: typography.fontWeight.semibold,
  },
  time: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },
  timeLow: {
    color: colors.danger,
  },
  expiredText: {
    fontSize: typography.fontSize.sm,
    color: colors.danger,
    fontWeight: typography.fontWeight.semibold,
    marginTop: spacing.md,
  },
});
