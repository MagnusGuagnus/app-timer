import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Mostra le notifiche anche con app in foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let permissionAsked = false;

/** Richiede (una volta) il permesso notifiche e crea il canale Android. */
export async function ensureNotificationSetup(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('deletions', {
      name: 'Cancellazioni programmate',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted' && !permissionAsked) {
    permissionAsked = true;
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  return status === 'granted';
}

/** Programma un promemoria alla scadenza. Ritorna l'id (o null se non programmata). */
export async function scheduleDeletionReminder(
  deleteAt: number,
): Promise<string | null> {
  const secondsFromNow = Math.round((deleteAt - Date.now()) / 1000);
  if (secondsFromNow <= 0) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Foto in scadenza',
        body: 'Una foto sta per essere cancellata. Apri AutoDelete per confermare.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: secondsFromNow,
        channelId: 'deletions',
      },
    });
  } catch {
    return null;
  }
}

/** Annulla una notifica programmata (se esiste). */
export async function cancelReminder(id: string | null): Promise<void> {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // già annullata / non esistente
  }
}
