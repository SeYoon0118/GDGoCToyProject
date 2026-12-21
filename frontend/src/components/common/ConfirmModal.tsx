import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import PrimaryButton from './PrimaryButton';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  hideCancel?: boolean; // 안내만 하는 팝업이면 '확인' 버튼 하나만
  dismissable?: boolean; // false면 바깥을 눌러도 안 닫힘 (꼭 답해야 하는 팝업)
  onConfirm: () => void;
  onCancel: () => void;
};

// 가운데 확인 팝업 (S-12 수락 확인, 나중에 취소 요청 S-33 등에도 재사용)
export default function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = '취소',
  hideCancel = false,
  dismissable = true,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={dismissable ? onCancel : () => {}}
    >
      <Pressable style={styles.backdrop} onPress={dismissable ? onCancel : undefined}>
        <Pressable style={styles.box} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.buttons}>
            {!hideCancel && (
              <PrimaryButton label={cancelLabel} variant="gray" onPress={onCancel} style={styles.button} />
            )}
            <PrimaryButton label={confirmLabel} onPress={onConfirm} style={styles.button} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  box: {
    backgroundColor: colors.bg,
    borderRadius: radius.xl,
    padding: spacing.xxl,
  },
  title: {
    fontSize: fontSize.h2 + 1,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  message: {
    fontSize: fontSize.sub + 1,
    color: colors.textSub,
    lineHeight: 21,
    marginBottom: spacing.xl,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
    height: 48,
  },
});
