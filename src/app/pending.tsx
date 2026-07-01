import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import PendingItem from '@/components/PendingItem';
import { listPending, removePending, type PendingPhoto } from '@/lib/db';
import { deleteAssets } from '@/lib/media';
import { cancelReminder } from '@/lib/notifications';
import { runSweep } from '@/lib/sweep';

export default function PendingScreen() {
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [now, setNow] = useState(Date.now());

  const reload = useCallback(async () => {
    setPhotos(await listPending());
  }, []);

  // Ricarica quando la scheda torna in primo piano.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  // Countdown live: aggiorna "now" ogni secondo.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleDeleteNow = useCallback(
    async (photo: PendingPhoto) => {
      const ok = await deleteAssets([photo.assetId]);
      if (ok) {
        await cancelReminder(photo.notificationId);
        await removePending([photo.assetId]);
        reload();
      }
    },
    [reload],
  );

  const handleKeep = useCallback(
    async (photo: PendingPhoto) => {
      // Annulla il timer: la foto resta nella galleria, tolgo solo il record.
      await cancelReminder(photo.notificationId);
      await removePending([photo.assetId]);
      reload();
    },
    [reload],
  );

  const handleSweep = useCallback(async () => {
    await runSweep();
    reload();
  }, [reload]);

  const expiredCount = photos.filter((p) => p.deleteAt <= now).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>In scadenza</Text>
        {expiredCount > 0 ? (
          <Pressable style={styles.sweepBtn} onPress={handleSweep}>
            <Text style={styles.sweepText}>Elimina {expiredCount} scadute</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={photos}
        keyExtractor={(item) => item.assetId}
        renderItem={({ item }) => (
          <PendingItem
            photo={item}
            now={now}
            onDeleteNow={handleDeleteNow}
            onKeep={handleKeep}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Nessuna foto con timer.</Text>
            <Text style={styles.emptySub}>
              Scatta una foto e scegli quando cancellarla.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: { color: '#fff', fontSize: 24, fontWeight: '700' },
  sweepBtn: {
    backgroundColor: '#3a1c1c',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  sweepText: { color: '#ff453a', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  emptySub: { color: '#8e8e93', fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },
});
