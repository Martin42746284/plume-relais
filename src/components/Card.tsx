import { View, StyleSheet, ViewStyle, Animated } from 'react-native';
import { ReactNode, useRef, useEffect } from 'react';
import { colors, spacing, borderRadius, shadows } from '../styles/theme';

interface CardProps {
  children: ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
  onPress?: () => void;
  style?: ViewStyle;
}

export function Card({ children, variant = 'default', onPress, style }: CardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (!onPress) return;
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: 20,
      bounciness: 8,
    }).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 8,
    }).start();
  };

  const variantStyles =
    variant === 'elevated'
      ? styles.cardElevated
      : variant === 'outlined'
        ? styles.cardOutlined
        : styles.cardDefault;

  const content = (
    <Animated.View
      style={[
        styles.card,
        variantStyles,
        onPress && {
          transform: [{ scale: scaleAnim }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );

  return onPress ? (
    // @ts-ignore - TouchableOpacity doesn't fully support Animated.View
    <Animated.View
      onTouchStart={handlePressIn}
      onTouchEnd={handlePressOut}
      style={{ transform: [{ scale: scaleAnim }] }}
    >
      {content}
    </Animated.View>
  ) : (
    content
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    backgroundColor: colors.neutral.white,
  },
  cardDefault: {
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  cardElevated: {
    ...shadows.md,
  },
  cardOutlined: {
    borderWidth: 2,
    borderColor: colors.neutral[300],
  },
});
