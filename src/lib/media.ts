import { Album, Asset, getPermissionsAsync, requestPermissionsAsync } from 'expo-media-library';

export const ALBUM_NAME = 'AutoDelete';

/** Dati minimi dell'asset salvati nel DB. */
export type SavedAsset = { id: string; uri: string };

/** Richiede il permesso alla media library (lettura + scrittura). */
export async function ensureMediaPermission(): Promise<boolean> {
  const current = await getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const res = await requestPermissionsAsync();
  return res.granted;
}

/**
 * Salva una foto (uri temporaneo della camera) nell'album "AutoDelete".
 * Ritorna id + uri dell'asset creato, da salvare nel DB.
 */
export async function savePhotoToAlbum(uri: string): Promise<SavedAsset> {
  const asset = await Asset.create(uri);
  let album = await Album.get(ALBUM_NAME);
  if (album == null) {
    // moveAssets=false → copia nell'album senza spostare il file originale.
    album = await Album.create(ALBUM_NAME, [asset], false);
  } else {
    await album.add(asset);
  }
  return { id: asset.id, uri: await asset.getUri() };
}

/** Salva una foto nella galleria normale (usata per l'opzione "Keep"). */
export async function saveToGallery(uri: string): Promise<SavedAsset> {
  const asset = await Asset.create(uri);
  return { id: asset.id, uri: await asset.getUri() };
}

/**
 * Cancella in un colpo solo tutti gli asset dati (batch → un solo dialog di
 * sistema su Android). Ritorna true se la cancellazione è andata a buon fine.
 */
export async function deleteAssets(assetIds: string[]): Promise<boolean> {
  if (assetIds.length === 0) return true;
  try {
    await Asset.delete(assetIds.map((id) => new Asset(id)));
    return true;
  } catch {
    // dialog annullato dall'utente o asset non più esistente
    return false;
  }
}
