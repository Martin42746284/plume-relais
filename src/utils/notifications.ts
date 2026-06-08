import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const initializeNotifications = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7F',
    });
  }

  // Get push token for this device
  try {
    const token = await Notifications.getExpoPushTokenAsync();
    console.log('Expo push token:', token.data);
    return token.data;
  } catch (error) {
    console.error('Error getting push token:', error);
    return null;
  }
};

export const sendLocalNotification = async (
  title: string,
  body: string,
  data?: Record<string, any>,
  delay: number = 0
) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data || {},
        sound: 'default',
      },
      trigger: delay > 0 ? { seconds: delay } : null,
    });
  } catch (error) {
    console.error('Error sending notification:', error);
  }
};

export const notifyTurnStarted = (storyTitle: string, turnNumber: number) => {
  sendLocalNotification(
    '🎬 Turn Started!',
    `New turn in "${storyTitle}" - Turn ${turnNumber}`,
    { type: 'turn_started', storyTitle }
  );
};

export const notifyVotingOpen = (storyTitle: string, contributionCount: number) => {
  sendLocalNotification(
    '🗳️ Voting Open!',
    `${contributionCount} proposals in "${storyTitle}" - Vote now!`,
    { type: 'voting_open', storyTitle }
  );
};

export const notifyStoryComplete = (storyTitle: string, paragraphCount: number) => {
  sendLocalNotification(
    '✅ Story Complete!',
    `"${storyTitle}" is now finished with ${paragraphCount} paragraphs!`,
    { type: 'story_complete', storyTitle }
  );
};

export const notifyNewVote = (storyTitle: string, newVoteCount: number) => {
  sendLocalNotification(
    '📊 New Vote!',
    `Your contribution in "${storyTitle}" got ${newVoteCount} votes!`,
    { type: 'new_vote', storyTitle },
    2 // Delay 2 seconds to batch multiple votes
  );
};
