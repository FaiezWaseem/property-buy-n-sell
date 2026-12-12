import * as Notifications from 'expo-notifications';
import { formatVisitDate } from '../lib/format';
import { getSettings } from './settings';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function cancelReminder(notificationId: string | null | undefined) {
  if (notificationId) await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {});
}

export const cancelAllReminders = () => Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});

/** Returns the scheduled id, or null when reminders are off, denied, or already past. */
export async function scheduleReminder(title: string, visitAt: number, minutesBefore: number | null): Promise<string | null> {
  if (minutesBefore == null || !getSettings().notifications) return null;
  const fireAt = visitAt - minutesBefore * 60_000;
  if (fireAt <= Date.now()) return null;
  try {
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return null;
    await Notifications.setNotificationChannelAsync('visits', { name: 'Property visits', importance: Notifications.AndroidImportance.HIGH });
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Property visit', body: `${title} • ${formatVisitDate(visitAt)}` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireAt, channelId: 'visits' },
    });
  } catch {
    return null;
  }
}
