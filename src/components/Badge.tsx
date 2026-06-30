import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

export type BadgeVariant = 'primary' | 'success' | 'danger' | 'warning' | 'neutral';
export type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: string;
  style?: ViewStyle;
}

export function Badge({ label, variant = 'primary', size = 'md', icon, style }: BadgeProps) {
  const getBackgroundColor = () => {
    switch (variant) {
      case 'success':
        return colors.successLight;
      case 'danger':
        return colors.dangerLight;
      case 'warning':
        return colors.warningLight;
      case 'neutral':
        return colors.neutral[200];
      default:
        return colors.primaryLight;
    }
  };

  const getTextColor = () => {
    switch (variant) {
      case 'success':
        return colors.successDark;
      case 'danger':
        return colors.dangerDark;
      case 'warning':
        return colors.warningDark;
      case 'neutral':
        return colors.neutral[700];
      default:
        return colors.primaryDark;
    }
  };

  const getPadding = () => {
    switch (size) {
      case 'sm':
        return { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs };
      case 'lg':
        return { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm };
      default:
        return { paddingHorizontal: spacing.md, paddingVertical: spacing.sm };
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'sm':
        return typography.fontSize.xs;
      case 'lg':
        return typography.fontSize.base;
      default:
        return typography.fontSize.sm;
    }
  };

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: getBackgroundColor(),
          ...getPadding(),
        },
        style,
      ]}
    >
      {icon && <Text style={styles.icon}>{icon}</Text>}
      <Text
        style={[
          styles.label,
          {
            color: getTextColor(),
            fontSize: getFontSize(),
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
    gap: spacing.xs,
  },
  icon: {
    fontSize: 12,
  },
  label: {
    fontWeight: typography.fontWeight.semibold,
  },
});
