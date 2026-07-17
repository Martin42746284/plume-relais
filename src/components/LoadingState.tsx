import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

interface LoadingStateProps {
  fullScreen?: boolean;
  label?: string;
}

export function LoadingState({ fullScreen = false, label = 'Chargement…' }: LoadingStateProps) {
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color="#3b82f6" />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 400,
  },
  fullScreen: {
    flex: 1,
    minHeight: 'auto' as any,
    backgroundColor: '#f8fafc',
  },
  label: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
});
