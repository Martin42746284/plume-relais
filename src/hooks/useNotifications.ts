import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { initializeNotifications } from '../utils/notifications';

export const useNotifications = () => {
  useEffect(() => {
    // Initialize notifications
    initializeNotifications();

    // Listen for notifications
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        // Handle notification taps here if needed
        console.log('Notification tapped:', data);
      }
    );

    return () => subscription.remove();
  }, []);
};
