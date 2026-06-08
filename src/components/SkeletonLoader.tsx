import { useEffect } from 'react';
import { View, StyleSheet, Animated } from 'react-native';

interface SkeletonLoaderProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: any;
}

export const SkeletonLoader = ({
  width = '100%',
  height = 20,
  borderRadius = 4,
  style,
}: SkeletonLoaderProps) => {
  const shimmer = new Animated.Value(0);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [shimmer]);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
};

interface SkeletonCardProps {
  count?: number;
  gap?: number;
}

export const SkeletonCard = ({ count = 3, gap = 8 }: SkeletonCardProps) => {
  return (
    <View style={styles.card}>
      <SkeletonLoader height={24} width="60%" style={{ marginBottom: gap }} />
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonLoader
          key={i}
          height={16}
          width={i === count - 1 ? '80%' : '100%'}
          style={{ marginBottom: gap }}
        />
      ))}
    </View>
  );
};

interface SkeletonListProps {
  itemCount?: number;
  gap?: number;
}

export const SkeletonList = ({ itemCount = 5, gap = 12 }: SkeletonListProps) => {
  return (
    <View style={{ gap }}>
      {Array.from({ length: itemCount }).map((_, i) => (
        <SkeletonCard key={i} count={2} gap={gap} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#e5e7eb',
  },
  card: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
});
