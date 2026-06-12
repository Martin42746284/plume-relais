import { Stack } from 'expo-router';

export default function StoryLayout() {
  return (
    <Stack
      screenOptions={{
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Story',
        }}
      />
      <Stack.Screen
        name="[id]/contribute"
        options={{
          title: 'Write Contribution',
        }}
      />
      <Stack.Screen
        name="[id]/vote"
        options={{
          title: 'Vote',
        }}
      />
    </Stack>
  );
}
