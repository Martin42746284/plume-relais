import { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

interface ContributionTimerProps {
  duration: number; // in seconds
  onTimeUp?: () => void;
  enabled?: boolean;
}

export function ContributionTimer({ duration, onTimeUp, enabled = true }: ContributionTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState(duration);
  const [isWarning, setIsWarning] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!enabled || duration === 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        const newTime = prev - 1;
        if (newTime <= 0) {
          onTimeUp?.();
          return 0;
        }
        // Warning when less than 60 seconds
        setIsWarning(newTime <= 60);
        return newTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [enabled, duration, onTimeUp]);

  useEffect(() => {
    if (isWarning) {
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
  }, [isWarning, pulseAnim]);

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const percentage = (timeRemaining / duration) * 100;

  return (
    <Animated.View
      style={[
        styles.container,
        isWarning && styles.containerWarning,
        { transform: [{ scale: pulseAnim }] },
      ]}
    >
      <Text style={styles.label}>⏱️ Time to Write</Text>
      <View style={styles.timerContainer}>
        <View style={[styles.progressBar, { width: `${percentage}%` }]} />
        <Text style={[styles.time, isWarning && styles.timeWarning]}>
          {minutes}:{seconds.toString().padStart(2, '0')}
        </Text>
      </View>
      {isWarning && (
        <Text style={styles.warningText}>Hurry up! Time is running out.</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primaryLight,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  containerWarning: {
    backgroundColor: colors.warningLight,
    borderLeftColor: colors.warning,
  },
  label: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[600],
    marginBottom: spacing.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  timerContainer: {
    position: 'relative',
    height: 40,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  progressBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.primary,
    opacity: 0.2,
  },
  time: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    textAlign: 'center',
  },
  timeWarning: {
    color: colors.warning,
  },
  warningText: {
    fontSize: typography.fontSize.xs,
    color: colors.warning,
    marginTop: spacing.sm,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
  },
});
