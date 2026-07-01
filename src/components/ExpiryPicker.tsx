import { Image } from 'expo-image';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { EXPIRY_OPTIONS, type ExpiryOption } from '@/lib/expiry';

type Props = {
  visible: boolean;
  photoUri: string | null;
  onSelect: (option: ExpiryOption) => void;
  onCancel: () => void;
  busy?: boolean;
};

/** Modale mostrata dopo lo scatto: anteprima foto + scelta del timer. */
export default function ExpiryPicker({
  visible,
  photoUri,
  onSelect,
  onCancel,
  busy,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.preview} contentFit="cover" />
          ) : null}
          <Text style={styles.title}>Tra quanto cancellarla?</Text>

          <View style={styles.options}>
            {EXPIRY_OPTIONS.map((opt) => (
              <Pressable
                key={opt.key}
                disabled={busy}
                onPress={() => onSelect(opt)}
                style={({ pressed }) => [
                  styles.option,
                  opt.ms === null && styles.keepOption,
                  pressed && styles.optionPressed,
                  busy && styles.disabled,
                ]}>
                <Text
                  style={[styles.optionText, opt.ms === null && styles.keepText]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable onPress={onCancel} disabled={busy} style={styles.cancel}>
            <Text style={styles.cancelText}>Scarta foto</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#1c1c1e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    gap: 16,
  },
  preview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#000',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#2c2c2e',
    minWidth: 90,
    alignItems: 'center',
  },
  keepOption: { backgroundColor: '#0a84ff' },
  optionPressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
  optionText: { color: '#fff', fontSize: 16, fontWeight: '500' },
  keepText: { fontWeight: '700' },
  cancel: { alignSelf: 'center', paddingVertical: 8 },
  cancelText: { color: '#ff453a', fontSize: 15 },
});
