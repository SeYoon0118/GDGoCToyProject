import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ConfirmModal from '../../components/common/ConfirmModal';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import TextButton from '../../components/common/TextButton';
import { MOCK_USER } from '../../mocks/user';
import { authActions, useAuth } from '../../store/authStore';
import { usePoints, useRequests } from '../../store/requestStore';

const withComma = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// 메뉴 한 줄
function MenuRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
      <Text style={styles.menuText}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

// S-40 마이 (MY-03, POINT-02)
export default function MyScreen() {
  const router = useRouter();
  const { available, held } = usePoints();
  const all = useRequests();
  const [soonOpen, setSoonOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { user } = useAuth();
  const nickname = user?.nickname ?? MOCK_USER.nickname;
  const email = user?.email ?? MOCK_USER.email;

  // 완료된 거래 횟수
  const requestCount = all.filter((r) => r.isMine && r.status === '전달 완료').length;
  const deliveryCount = all.filter((r) => r.isMyDelivery && r.status === '전달 완료').length;

  const go = (href: Href) => router.push(href);
  const soon = () => setSoonOpen(true); // 아직 없는 화면

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>마이</Text>
        <Ionicons name="notifications-outline" size={24} color={colors.text} />
      </View>

      <ScrollView>
        <View style={styles.top}>
          {/* 프로필 (S-43a 닉네임 변경은 설정 화면 만들 때 연결) */}
          <Pressable style={styles.profile} onPress={soon}>
            <View style={styles.avatar}>
              <Ionicons name="person-outline" size={26} color={colors.primary} />
            </View>
            <View style={styles.profileText}>
              <Text style={styles.nickname}>{nickname}</Text>
              <Text style={styles.email}>{email}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          {/* 포인트 카드 */}
          <Pressable style={styles.pointCard} onPress={() => go('/points')}>
            <View style={styles.pointHeader}>
              <Text style={styles.pointLabel}>쓸 수 있는 포인트</Text>
              <View style={styles.historyLink}>
                <Text style={styles.historyText}>내역</Text>
                <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
              </View>
            </View>
            <Text style={styles.pointValue}>{withComma(available)}P</Text>
            <Text style={styles.pointNote}>
              {held > 0
                ? `요청에 맡겨둔 ${withComma(held)}P는 따로 보관 중이에요`
                : '맡겨둔 포인트가 없어요'}
            </Text>
          </Pressable>

          {/* 완료 횟수 */}
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{requestCount}회</Text>
              <Text style={styles.statLabel}>요청</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{deliveryCount}회</Text>
              <Text style={styles.statLabel}>배달</Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <MenuRow label="포인트 내역" onPress={() => go('/points')} />
        <MenuRow label="지난 거래" onPress={() => go('/history')} />
        <MenuRow label="설정" onPress={soon} />
        <MenuRow label="공지 · 도움말" onPress={soon} />

        {/* TODO: S-43 설정 화면이 생기면 그 안으로 옮기기 (지금은 테스트용) */}
        <View style={styles.logout}>
          <TextButton label="로그아웃" onPress={() => setLogoutOpen(true)} />
        </View>
      </ScrollView>

      <ConfirmModal
        visible={logoutOpen}
        title="로그아웃할까요?"
        message="다시 로그인하면 이어서 쓸 수 있어요."
        confirmLabel="로그아웃"
        cancelLabel="닫기"
        onConfirm={() => {
          setLogoutOpen(false);
          authActions.logout(); // 자동으로 로그인 화면으로 이동
        }}
        onCancel={() => setLogoutOpen(false)}
      />

      <ConfirmModal
        visible={soonOpen}
        title="준비 중이에요"
        message="곧 만나볼 수 있어요!"
        confirmLabel="확인"
        hideCancel
        onConfirm={() => setSoonOpen(false)}
        onCancel={() => setSoonOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: fontSize.title + 2,
    fontWeight: '800',
    color: colors.text,
  },
  top: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  nickname: {
    fontSize: fontSize.h2 + 1,
    fontWeight: '700',
    color: colors.text,
  },
  email: {
    fontSize: fontSize.sub,
    color: colors.textMuted,
  },
  pointCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  pointHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pointLabel: {
    fontSize: fontSize.sub + 1,
    color: 'rgba(255,255,255,0.85)',
  },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  historyText: {
    fontSize: fontSize.sub,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  pointValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pointNote: {
    fontSize: fontSize.caption,
    color: 'rgba(255,255,255,0.85)',
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
  },
  statValue: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: fontSize.caption,
    color: colors.textSub,
  },
  divider: {
    height: 8,
    backgroundColor: colors.bgGray,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg + 2,
  },
  pressed: {
    backgroundColor: colors.bgGray,
  },
  logout: {
    paddingVertical: spacing.xl,
  },
  menuText: {
    fontSize: fontSize.body + 1,
    color: colors.text,
  },
});
