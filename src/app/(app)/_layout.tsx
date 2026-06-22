import { Stack } from 'expo-router';
import { ToastContainer } from '../../components/ToastContainer';

export default function AppLayout() {
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="(tabs)" />
      </Stack>
      <ToastContainer />
    </>
  );
}
