import { View, TextInput, Text, StyleSheet, ViewStyle, Animated, Easing } from 'react-native';
import { useRef, useEffect, useState } from 'react';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

interface FormInputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  multiline?: boolean;
  numberOfLines?: number;
  keyboardType?: 'default' | 'number-pad' | 'email-address';
  editable?: boolean;
  style?: ViewStyle;
  maxLength?: number;
  showCharCount?: boolean;
}

export function FormInput({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  multiline = false,
  numberOfLines = 1,
  keyboardType = 'default',
  editable = true,
  style,
  maxLength,
  showCharCount = false,
}: FormInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const borderColorAnim = useRef(new Animated.Value(0)).current;
  const labelScaleAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    const targetValue = isFocused || value ? 1 : 0;
    Animated.timing(borderColorAnim, {
      toValue: targetValue,
      duration: 200,
      easing: Easing.ease,
      useNativeDriver: false,
    }).start();
  }, [isFocused, value, borderColorAnim]);

  const handleFocus = () => setIsFocused(true);
  const handleBlur = () => setIsFocused(false);

  const borderColorValue = borderColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.neutral[300], colors.primary],
  });

  const labelColor = isFocused ? colors.primary : colors.neutral[700];

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text style={[styles.label, { color: labelColor }]}>
          {label}
          {error && <Text style={styles.errorLabel}> *</Text>}
        </Text>
      )}
      <View>
        <TextInput
          style={[
            styles.input,
            multiline && styles.multilineInput,
            error && styles.inputError,
            !editable && styles.inputDisabled,
            isFocused && styles.inputFocused,
          ]}
          placeholder={placeholder}
          placeholderTextColor={colors.neutral[400]}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          editable={editable}
          maxLength={maxLength}
        />
      </View>

      <View style={styles.bottomRow}>
        {error ? (
          <Text style={styles.error}>❌ {error}</Text>
        ) : null}
        {showCharCount && maxLength && (
          <Text style={styles.charCount}>
            {value.length}/{maxLength}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[700],
    marginBottom: spacing.sm,
  },
  errorLabel: {
    color: colors.danger,
  },
  input: {
    borderWidth: 2,
    borderColor: colors.neutral[300],
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.fontSize.base,
    color: colors.neutral[900],
    backgroundColor: colors.neutral.white,
  } as any,
  inputFocused: {
    borderColor: colors.primary,
  },
  multilineInput: {
    textAlignVertical: 'top',
    minHeight: 100,
    paddingTop: spacing.md,
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  inputDisabled: {
    backgroundColor: colors.neutral[100],
    color: colors.neutral[500],
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  error: {
    color: colors.danger,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.medium,
    flex: 1,
  },
  charCount: {
    color: colors.neutral[500],
    fontSize: typography.fontSize.xs,
  },
});
