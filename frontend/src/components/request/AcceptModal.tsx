import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import {
  accountActions,
  isValidAccount,
  maskAccount,
  PayoutAccount,
  useAccount,
} from '../../store/accountStore';
import AccountForm from '../common/AccountForm';
import PrimaryButton from '../common/PrimaryButton';

type Props = {
  visible: boolean;
  message: string;
  onConfirm: (account: PayoutAccount) => void;
  onCancel: () => void;
};

// S-12 수락 확인 팝업 + 음식값 받을 계좌 (API 13: 계좌번호 필수)
// - 저장된 계좌가 없으면(첫 수락) 입력칸이 열려 있어요
// - 저장된 계좌가 있으면 한 줄로 보여 주고, '변경'을 누르면 입력칸이 열려요
// - 수락하면 입력한 계좌를 폰에 저장해서 다음부터 자동으로 써요
export default function AcceptModal({ visible, message, onConfirm, onCancel }: Props) {
  const saved = useAccount();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<PayoutAccount>({ bank: '', number: '' });

  // 팝업이 열릴 때마다 저장값으로 초기화
  useEffect(() => {
    if (!visible) return;
    setEditing(!saved);
    setForm(saved ?? { bank: '', number: '' });
  }, [visible, saved]);

  const account = editing ? form : saved;
  const canConfirm = isValidAccount(account);

  const handleConfirm = () => {
    if (!account || !canConfirm) return;
    if (editing) accountActions.save(account);
    onConfirm(account);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={styles.backdrop} onPress={onCancel}>
          <Pressable style={styles.box} onPress={() => {}}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
              <Text style={styles.title}>이 요청을 수락할까요?</Text>
              <Text style={styles.message}>{message}</Text>

              <View style={styles.accountBox}>
                <Text style={styles.accountTitle}>음식값 받을 계좌</Text>
                {editing ? (
                  <>
                    {!saved && (
                      <Text style={styles.accountDesc}>
                        첫 배달이라 계좌가 필요해요. 한 번만 입력하면 다음부터 자동으로 채워져요.
                      </Text>
                    )}
                    <AccountForm value={form} onChange={setForm} />
                  </>
                ) : saved ? (
                  <View style={styles.savedRow}>
                    <Text style={styles.savedText}>{maskAccount(saved)} 로 받을게요</Text>
                    <Pressable onPress={() => setEditing(true)} hitSlop={8}>
                      <Text style={styles.change}>변경</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </ScrollView>

            <View style={styles.buttons}>
              <PrimaryButton label="취소" variant="gray" onPress={onCancel} style={styles.button} />
              <PrimaryButton
                label="수락하기"
                disabled={!canConfirm}
                onPress={handleConfirm}
                style={styles.button}
              />
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
    maxHeight: '90%',
  },
  scroll: {
    paddingBottom: spacing.xl,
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
  accountBox: {
    gap: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  accountTitle: {
    fontSize: fontSize.body,
    fontWeight: '700',
    color: colors.text,
  },
  accountDesc: {
    fontSize: fontSize.caption + 1,
    color: colors.textSub,
    lineHeight: 19,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  savedText: {
    fontSize: fontSize.body,
    color: colors.text,
    flexShrink: 1,
  },
  change: {
    fontSize: fontSize.sub,
    color: colors.primary,
    fontWeight: '700',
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
