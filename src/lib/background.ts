import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

import { getExpired } from './db';

export const SWEEP_TASK = 'autodelete-sweep';

/**
 * Task in background (best-effort). NOTA: su Android `deleteAssetsAsync` richiede
 * un dialog di conferma, che non può comparire senza UI. Perciò il background NON
 * cancella direttamente: si limita a rilevare foto scadute e a segnalarle, così
 * l'OS sveglia l'app; la cancellazione effettiva avviene con `runSweep()` all'apertura.
 */
TaskManager.defineTask(SWEEP_TASK, async () => {
  try {
    const expired = await getExpired();
    return expired.length > 0
      ? BackgroundFetch.BackgroundFetchResult.NewData
      : BackgroundFetch.BackgroundFetchResult.NoData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/** Registra il task di background (intervallo minimo ~15 min, regolato dall'OS). */
export async function registerBackgroundSweep(): Promise<void> {
  const already = await TaskManager.isTaskRegisteredAsync(SWEEP_TASK);
  if (already) return;
  try {
    await BackgroundFetch.registerTaskAsync(SWEEP_TASK, {
      minimumInterval: 15 * 60, // secondi
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch {
    // background fetch non disponibile su questo device: si continua senza.
  }
}
