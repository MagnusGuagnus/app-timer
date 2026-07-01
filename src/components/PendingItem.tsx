import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PendingPhoto } from '@/lib/db';
import { formatRemaining } from '@/lib/expiry';

type Props = {
  photo: PendingPhoto;
  now: number;
  onDeleteNow: (photo: PendingPhoto) => void;
  onKeep: (photo: PendingPhoto) => void;
};

/** Riga della lista: miniatura + countdown + azioni (cancella ora / mantieni). */
export default function PendingItem({ photo, now, onDeleteNow, onKeep }: Props) {
  const remaining = photo.deleteAt - now;
  const expired = remaining <= 0;

  return (
    <View style={styles.row}>
      <Image source={{ uri: photo.uri }} style={styles.thumb} contentFit="cover" />
      <View style={styles.info}>
        <Text style={[styles.time, expired && styles.expired]}>
          {expired ? 'Scaduta' : formatRemaining(remaining)}
        </Text>
        <Text style={styles.sub}>
          {expired ? 'in attesa di conferma' : 'alla cancellazione'}
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable style={[styles.btn, styles.keep]} onPress={() => onKeep(photo)}>
          <Text style={styles.keepText}>Mantieni</Text>
        </Pressable>
        <Pressable style={[styles.btn, styles.del]} onPress={() => onDeleteNow(photo)}>
          <Text style={styles.delText}>Elimina</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#3a3a3c',
  },
  thumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: '#000' },
  info: { flex: 1 },
  time: { color: '#fff', fontSize: 16, fontWeight: '600' },
  expired: { color: '#ff453a' },
  sub: { color: '#8e8e93', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  btn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  keep: { backgroundColor: '#2c2c2e' },
  keepText: { color: '#0a84ff', fontWeight: '600' },
  del: { backgroundColor: '#3a1c1c' },
  delText: { color: '#ff453a', fontWeight: '600' },
});
