import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import PrimaryButton from '../../../components/common/PrimaryButton';
import { colors, fontSize, radius, spacing } from '../../../constants/theme';
import { useRequestDraft } from '../../../store/RequestDraftContext';
import { formatClock } from '../../../utils/format';
import { calcDeadline } from '../../../utils/requestTime';

// S-23 요청 완료
export default function RequestDoneScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>(); // 방금 등록한 요청 id
  const { draft } = useRequestDraft();
  const deadline = draft.arriveAt ? formatClock(calcDeadline(draft.arriveAt)) : null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        {/* TODO: 피그마 Illust/* 완료 일러스트로 바꾸기 (assets/images 에 넣고 <Image> 사용) */}
        <View style={styles.illust}>
          <Text style={styles.illustEmoji}>🛍️</Text>
        </View>
        <Text style={styles.title}>요청을 올렸어요</Text>
        <Text style={styles.sub}>
          수락되면 바로 알려드릴게요.
          {deadline ? `\n${deadline}까지 수락자가 없으면 자동으로 취소돼요.` : ''}
        </Text>
      </View>

      <View style={styles.bottom}>
        {/* S-31a 수락 대기 화면으로 */}
        <PrimaryButton
          label="진행 상황 보기"
          onPress={() => router.replace({ pathname: '/trade/[id]', params: { id } })}
        />
        <Pressable onPress={() => router.replace('/')} style={styles.homeButton} hitSlop={8}>
          <Text style={styles.homeText}>홈으로</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  illust: {
    width: 200,
    height: 200,
    borderRadius: radius.xl,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  illustEmoji: {
    fontSize: 80,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  sub: {
    fontSize: fontSize.body,
    color: colors.textSub,
    textAlign: 'center',
    lineHeight: 22,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  homeButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  homeText: {
    fontSize: fontSize.body + 1,
    color: colors.textSub,
    fontWeight: '600',
  },
});
