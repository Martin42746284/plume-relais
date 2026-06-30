import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { useTurnSync } from '../hooks/useTurnSync';

function RootLayoutNav() {
  const router = useRouter();
  const segments = useSegments();
  const { user, loading, checkSession } = useAuthStore();

  // Auto-close turns when durations expire
  useTurnSync(true, 60000); // Check every 60 seconds

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(app)/(tabs)');
    }
  }, [user, loading, segments]);

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default RootLayoutNav;
