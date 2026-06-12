import { useEffect } from 'react';
import { Animated, View, StyleSheet } from 'react-native';

interface AnimatedFadeProps {
  children: React.ReactNode;
  duration?: number;
  delay?: number;
}

export const AnimatedFade = ({ 
  children, 
  duration = 500,
  delay = 0 
}: AnimatedFadeProps) => {
  const fadeAnim = new Animated.Value(0);

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, duration, delay]);

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      {children}
    </Animated.View>
  );
};

interface AnimatedSlideProps {
  children: React.ReactNode;
  from?: 'top' | 'bottom' | 'left' | 'right';
  duration?: number;
  delay?: number;
}

export const AnimatedSlide = ({ 
  children, 
  from = 'bottom',
  duration = 400,
  delay = 0 
}: AnimatedSlideProps) => {
  const translateValue = new Animated.Value(
    from === 'top' || from === 'bottom' ? 100 : 100
  );

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.timing(translateValue, {
        toValue: 0,
        duration,
        useNativeDriver: true,
      }),
    ]).start();
  }, [translateValue, duration, delay]);

  const getTransform = () => {
    switch (from) {
      case 'top':
        return { transform: [{ translateY: Animated.subtract(translateValue, 100) }] };
      case 'bottom':
        return { transform: [{ translateY: translateValue }] };
      case 'left':
        return { transform: [{ translateX: Animated.subtract(translateValue, 100) }] };
      case 'right':
        return { transform: [{ translateX: translateValue }] };
      default:
        return {};
    }
  };

  return (
    <Animated.View style={getTransform()}>
      {children}
    </Animated.View>
  );
};

interface AnimatedScaleProps {
  children: React.ReactNode;
  duration?: number;
  delay?: number;
}

export const AnimatedScale = ({ 
  children, 
  duration = 400,
  delay = 0 
}: AnimatedScaleProps) => {
  const scaleAnim = new Animated.Value(0.8);

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, duration, delay]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      {children}
    </Animated.View>
  );
};
