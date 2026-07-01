import { getExpired, removePending } from './db';
import { deleteAssets } from './media';
import { cancelReminder } from './notifications';

export type SweepResult = {
  expired: number; // quante foto erano scadute
  deleted: number; // quante effettivamente cancellate (0 se dialog annullato)
};

/**
 * Cerca le foto scadute e le cancella dalla galleria in un unico batch
 * (un solo dialog di conferma su Android). Se l'utente conferma, ripulisce
 * il DB e annulla i promemoria. Funzione unica condivisa da:
 * - avvio app / ritorno in foreground (AppState)
 * - task in background (expo-background-fetch)
 */
export async function runSweep(): Promise<SweepResult> {
  const expired = await getExpired();
  if (expired.length === 0) return { expired: 0, deleted: 0 };

  const ids = expired.map((p) => p.assetId);
  const confirmed = await deleteAssets(ids);
  if (!confirmed) return { expired: expired.length, deleted: 0 };

  await removePending(ids);
  await Promise.all(expired.map((p) => cancelReminder(p.notificationId)));
  return { expired: expired.length, deleted: expired.length };
}
