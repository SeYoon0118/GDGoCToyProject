import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ConfirmModal from '../../components/common/ConfirmModal';
import ScreenHeader from '../../components/common/ScreenHeader';
import { colors, fontSize, spacing } from '../../constants/theme';
import { MOCK_USER } from '../../mocks/user';
import { maskAccount, useAccount } from '../../store/accountStore';
import { authActions, useAuth } from '../../store/authStore';
import { useRequests } from '../../store/requestStore';
import { isInProgress } from '../../utils/tradeStatus';

function Section({ title }: { title: string }) {
  return <Text style={styles.section}>{title}</Text>;
}

function Row({
  label,
  value,
  onPress,
  danger,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
      <View style={styles.right}>
        {value ? <Text style={styles.value}>{value}</Text> : null}
        {onPress && !danger ? (
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        ) : null}
      </View>
    </Pressable>
  );
}

type ModalKind = 'logout' | 'withdraw' | 'cannotWithdraw' | null;

// S-43 설정 (MY-03)
export default function SettingsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const all = useRequests();
  const account = useAccount();
  const [modal, setModal] = useState<ModalKind>(null);
  // TODO: 푸시 알림(추가 기능)이 생기면 저장·연동
  const [notifyOn, setNotifyOn] = useState(true);

  const nickname = user?.nickname ?? MOCK_USER.nickname;
  const email = user?.email ?? MOCK_USER.email;
  const hasActiveTrade = all.some((r) => (r.isMine || r.isMyDelivery) && isInProgress(r));

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="설정" />

      <ScrollView style={styles.body}>
        <Section title="계정" />
        <View style={styles.group}>
          <Row label="닉네임" value={nickname} onPress={() => router.push('/settings/nickname')} />
          <Row label="학교 이메일" value={email} />
          <Row label="비밀번호 변경" onPress={() => router.push('/settings/password')} />
        </View>

        <Section title="배달" />
        <View style={styles.group}>
          <Row
            label="정산 계좌"
            value={account ? maskAccount(account) : '등록 안 함'}
            onPress={() => router.push('/settings/account')}
          />
        </View>

        <Section title="알림" />
        <View style={styles.group}>
          <Row label="알림 설정" value={notifyOn ? '켜짐' : '꺼짐'} onPress={() => setNotifyOn((v) => !v)} />
        </View>

        <Section title="기타" />
        <View style={styles.group}>
          <Row label="로그아웃" onPress={() => setModal('logout')} />
          <Row
            label="탈퇴하기"
            danger
            onPress={() => setModal(hasActiveTrade ? 'cannotWithdraw' : 'withdraw')}
          />
        </View>

        <Text style={styles.footer}>진행 중인 거래가 있으면 탈퇴할 수 없어요.</Text>
      </ScrollView>

      <ConfirmModal
        visible={modal === 'logout'}
        title="로그아웃할까요?"
        message="다시 로그인하면 이어서 쓸 수 있어요."
        confirmLabel="로그아웃"
        cancelLabel="닫기"
        onConfirm={() => {
          setModal(null);
          authActions.logout(); // 자동으로 로그인 화면으로
        }}
        onCancel={() => setModal(null)}
      />

      {/* S-43c 탈퇴 확인 */}
      <ConfirmModal
        visible={modal === 'withdraw'}
        title="정말 탈퇴할까요?"
        message={'남은 포인트와 거래 기록이 모두 사라지고\n되돌릴 수 없어요.'}
        confirmLabel="탈퇴하기"
        cancelLabel="닫기"
        onConfirm={() => {
          setModal(null);
          // TODO: 탈퇴 API (명세에 아직 없음)
          authActions.logout();
        }}
        onCancel={() => setModal(null)}
      />

      <ConfirmModal
        visible={modal === 'cannotWithdraw'}
        title="지금은 탈퇴할 수 없어요"
        message={'진행 중인 거래가 있어요.\n거래가 끝난 뒤에 다시 시도해 주세요.'}
        confirmLabel="확인"
        hideCancel
        onConfirm={() => setModal(null)}
        onCancel={() => setModal(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  body: {
    flex: 1,
    backgroundColor: colors.bgGray,
  },
  section: {
    fontSize: fontSize.caption,
    color: colors.textSub,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  group: {
    backgroundColor: colors.bg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg + 2,
    backgroundColor: colors.bg,
  },
  pressed: {
    backgroundColor: colors.bgGray,
  },
  label: {
    fontSize: fontSize.body + 1,
    color: colors.text,
  },
  danger: {
    color: '#F04452',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  value: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  footer: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
});
