import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Schedules an immediate local notification.
 * Call this from business logic (e.g. bookmark milestones).
 */
export async function scheduleLocalNotification(title, body) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: null, // fire immediately
  });
}

/**
 * Registers a foreground notification listener.
 * Useful for debugging or showing an in-app banner.
 */
export function useNotificationListener(onNotification) {
  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener(onNotification);
    return () => sub.remove();
  }, [onNotification]);
}
