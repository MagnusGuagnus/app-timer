import * as SQLite from 'expo-sqlite';

/**
 * Record di una foto in attesa di cancellazione automatica.
 * `assetId` è l'id dell'asset nella media library di sistema.
 */
export type PendingPhoto = {
  assetId: string;
  uri: string;
  createdAt: number; // epoch ms
  deleteAt: number; // epoch ms — quando la foto va cancellata
  notificationId: string | null;
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** Apre (una sola volta) il database e crea la tabella se manca. */
function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('autodelete.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS pending (
          assetId TEXT PRIMARY KEY NOT NULL,
          uri TEXT NOT NULL,
          createdAt INTEGER NOT NULL,
          deleteAt INTEGER NOT NULL,
          notificationId TEXT
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

/** Inserisce/aggiorna una foto in attesa di cancellazione. */
export async function addPending(photo: PendingPhoto): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO pending (assetId, uri, createdAt, deleteAt, notificationId)
     VALUES (?, ?, ?, ?, ?);`,
    photo.assetId,
    photo.uri,
    photo.createdAt,
    photo.deleteAt,
    photo.notificationId,
  );
}

/** Tutte le foto in attesa, dalla scadenza più vicina alla più lontana. */
export async function listPending(): Promise<PendingPhoto[]> {
  const db = await getDb();
  return db.getAllAsync<PendingPhoto>(
    `SELECT * FROM pending ORDER BY deleteAt ASC;`,
  );
}

/** Foto già scadute (deleteAt <= now). */
export async function getExpired(now: number = Date.now()): Promise<PendingPhoto[]> {
  const db = await getDb();
  return db.getAllAsync<PendingPhoto>(
    `SELECT * FROM pending WHERE deleteAt <= ? ORDER BY deleteAt ASC;`,
    now,
  );
}

/** Rimuove dal DB i record dati (dopo che gli asset sono stati cancellati). */
export async function removePending(assetIds: string[]): Promise<void> {
  if (assetIds.length === 0) return;
  const db = await getDb();
  const placeholders = assetIds.map(() => '?').join(', ');
  await db.runAsync(
    `DELETE FROM pending WHERE assetId IN (${placeholders});`,
    ...assetIds,
  );
}

/** Aggiorna scadenza e notifica di una foto (usato per modificare il timer). */
export async function updatePending(
  assetId: string,
  deleteAt: number,
  notificationId: string | null,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE pending SET deleteAt = ?, notificationId = ? WHERE assetId = ?;`,
    deleteAt,
    notificationId,
    assetId,
  );
}
