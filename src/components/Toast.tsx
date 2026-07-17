import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  onDismiss?: () => void;
}

export function Toast({ message, type = 'info', duration = 3000, onDismiss }: ToastProps) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => onDismiss?.());
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  const getBackgroundColor = () => {
    switch (type) {
      case 'success':
        return colors.successLight;
      case 'error':
        return colors.dangerLight;
      case 'warning':
        return colors.warningLight;
      default:
        return colors.primaryLight;
    }
  };

  const getTextColor = () => {
    switch (type) {
      case 'success':
        return colors.successDark;
      case 'error':
        return colors.dangerDark;
      case 'warning':
        return colors.warningDark;
      default:
        return colors.primaryDark;
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      default:
        return 'ℹ️';
    }
  };

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      <View
        style={[
          styles.toast,
          {
            backgroundColor: getBackgroundColor(),
            borderLeftColor: getTextColor(),
          },
        ]}
      >
        <Text style={styles.icon}>{getIcon()}</Text>
        <Text style={[styles.message, { color: getTextColor() }]}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 1000,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderLeftWidth: 4,
  },
  icon: {
    fontSize: 18,
    marginRight: spacing.md,
  },
  message: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
  },
});
