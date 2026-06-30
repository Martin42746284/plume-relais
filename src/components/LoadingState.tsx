import { View, ActivityIndicator, StyleSheet } from 'react-native';

interface LoadingStateProps {
  fullScreen?: boolean;
}

export function LoadingState({ fullScreen = false }: LoadingStateProps) {
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color="#3b82f6" />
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
  },
});
