import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows } from '../../../styles/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.neutral[500],
        tabBarStyle: {
          backgroundColor: colors.neutral.white,
          borderTopWidth: 1,
          borderTopColor: colors.neutral[200],
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.lg,
          height: 80,
          ...shadows.md,
        },
        tabBarLabelStyle: {
          fontSize: typography.fontSize.sm,
          fontWeight: typography.fontWeight.bold,
          marginTop: spacing.xs,
          letterSpacing: 0.3,
        },
        tabBarItemStyle: {
          paddingVertical: spacing.sm,
          borderRadius: borderRadius.lg,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarLabel: 'Accueil',
        }}
      />
      <Tabs.Screen
        name="stories"
        options={{
          title: 'Stories',
          tabBarLabel: 'Stories',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarLabel: 'Profil',
        }}
      />
    </Tabs>
  );
}
