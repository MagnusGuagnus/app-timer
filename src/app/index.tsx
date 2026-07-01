import { CameraView, useCameraPermissions } from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ExpiryPicker from '@/components/ExpiryPicker';
import { registerBackgroundSweep } from '@/lib/background';
import { addPending } from '@/lib/db';
import type { ExpiryOption } from '@/lib/expiry';
import { ensureMediaPermission, savePhotoToAlbum, saveToGallery } from '@/lib/media';
import {
  cancelReminder,
  ensureNotificationSetup,
  scheduleDeletionReminder,
} from '@/lib/notifications';
import { runSweep } from '@/lib/sweep';

export default function CameraScreen() {
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  // Sweep all'avvio + ad ogni ritorno in foreground; registra il task background.
  useEffect(() => {
    ensureNotificationSetup();
    registerBackgroundSweep();
    runSweep();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') runSweep();
    });
    return () => sub.remove();
  }, []);

  const takePicture = useCallback(async () => {
    if (!cameraRef.current || busy) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (photo?.uri) {
        setCapturedUri(photo.uri);
        setPickerVisible(true);
      }
    } catch {
      // scatto fallito: si resta sulla camera
    }
  }, [busy]);

  const handleSelect = useCallback(
    async (option: ExpiryOption) => {
      if (!capturedUri) return;
      setBusy(true);
      try {
        const hasMedia = await ensureMediaPermission();
        if (!hasMedia) {
          setBusy(false);
          return;
        }

        if (option.ms === null) {
          // Keep: salva in galleria, nessun timer.
          await saveToGallery(capturedUri);
        } else {
          const asset = await savePhotoToAlbum(capturedUri);
          const deleteAt = Date.now() + option.ms;
          await ensureNotificationSetup();
          const notificationId = await scheduleDeletionReminder(deleteAt);
          try {
            await addPending({
              assetId: asset.id,
              uri: asset.uri,
              createdAt: Date.now(),
              deleteAt,
              notificationId,
            });
          } catch (e) {
            await cancelReminder(notificationId);
            throw e;
          }
        }
      } finally {
        setBusy(false);
        setPickerVisible(false);
        setCapturedUri(null);
      }
    },
    [capturedUri],
  );

  const handleCancel = useCallback(() => {
    setPickerVisible(false);
    setCapturedUri(null);
  }, []);

  // --- Permesso camera ---
  if (!camPermission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }
  if (!camPermission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.info}>Serve il permesso della fotocamera per scattare foto.</Text>
        <Pressable style={styles.permBtn} onPress={requestCamPermission}>
          <Text style={styles.permBtnText}>Concedi permesso</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />

      <SafeAreaView style={styles.controls} pointerEvents="box-none">
        <Pressable
          style={({ pressed }) => [styles.shutter, pressed && styles.shutterPressed]}
          onPress={takePicture}
          disabled={busy}>
          <View style={styles.shutterInner} />
        </Pressable>
      </SafeAreaView>

      <ExpiryPicker
        visible={pickerVisible}
        photoUri={capturedUri}
        onSelect={handleSelect}
        onCancel={handleCancel}
        busy={busy}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
    backgroundColor: '#000',
  },
  info: { color: '#fff', fontSize: 16, textAlign: 'center' },
  permBtn: {
    backgroundColor: '#0a84ff',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  permBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  controls: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 32,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterPressed: { opacity: 0.7 },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
  },
});
