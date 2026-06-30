import * as Notifications from 'expo-notifications';
import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const notificationService = {
  async notifyTurnStarted(storyTitle: string) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🚀 New Turn Started!',
        body: `A new turn has started in "${storyTitle}". It's time to contribute!`,
        data: { type: 'turn_started' },
      },
      trigger: null,
    });
  },

  async notifyVotingOpen(storyTitle: string) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🗳️ Voting Now Open',
        body: `Cast your vote for "${storyTitle}" now!`,
        data: { type: 'voting_open' },
      },
      trigger: null,
    });
  },

  async notifyStoryCompleted(storyTitle: string) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '✅ Story Completed!',
        body: `"${storyTitle}" has been completed. Check it out!`,
        data: { type: 'story_completed' },
      },
      trigger: null,
    });
  },

  async notifyContributionVoted(storyTitle: string, votes: number) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '👍 Your Contribution Got Votes!',
        body: `Your contribution to "${storyTitle}" received ${votes} vote${votes > 1 ? 's' : ''}!`,
        data: { type: 'contribution_voted' },
      },
      trigger: null,
    });
  },

  async notifyNewInvitation(inviterName: string, storyTitle: string) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '📬 New Story Invitation',
        body: `${inviterName} invited you to "${storyTitle}"`,
        data: { type: 'new_invitation' },
      },
      trigger: null,
    });
  },
};
