import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import PrimaryButton from '../../components/common/PrimaryButton';
import TextButton from '../../components/common/TextButton';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { authActions,useAuth } from '../../store/authStore';

// 온보딩 3장 (1장은 디자인 문구, 2·3장은 임시 문구 → 유나님 확인 필요)
// TODO: 피그마 일러스트로 바꾸기
const SLIDES = [
  {
    emoji: '🛍️',
    title: '오는 길에 부탁하고,\n가는 길에 도와주세요',
    desc: '연강이라 못 사러 가는 커피,\n공강인 학우가 강의실 앞까지 가져다 줘요.\n도와준 사람은 포인트를 받아요.',
  },
  {
    emoji: '🪙',
    title: '가는 길에 들러 주고\n포인트를 모아요',
    desc: '내 동선에 맞는 요청을 골라 수락하세요.\n모은 포인트로 나도 부탁할 수 있어요.',
  },
  {
    emoji: '🎓',
    title: '학교 이메일로 인증한\n학우끼리만 거래해요',
    desc: '음식값은 받은 뒤 앱 밖에서 송금하고,\n포인트는 전달이 끝나야 지급돼요.',
  },
];

// S-02 온보딩 (AUTH-01) — 처음 실행할 때만 보여요
export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList>(null);
  // 화면이 처음 열릴 때 이미 온보딩을 봤으면 로그인으로
  // (처음 값만 기억: 시작하기를 누른 순간 로그인으로 튀지 않게)
  const { onboarded } = useAuth();
  const [alreadySeen] = useState(onboarded);
  if (alreadySeen) return <Redirect href="/login" />;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  // 먼저 다음 화면으로 이동한 뒤, 온보딩을 '봤음'으로 표시
  const goTo = (href: '/signup/email' | '/login') => {
    router.replace(href);
    authActions.completeOnboarding();
  };
  const isLast = page === SLIDES.length - 1;

  // 다음 장으로 넘기기
  const next = () => {
    const nextPage = page + 1;
    listRef.current?.scrollToIndex({ index: nextPage, animated: true });
    setPage(nextPage);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.title}
        horizontal
        pagingEnabled // 한 장씩 넘기기
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.illust}>
              <Text style={styles.illustEmoji}>{item.emoji}</Text>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.desc}</Text>
          </View>
        )}
      />

      {/* 페이지 점 */}
      <View style={styles.dots}>
        {SLIDES.map((s, i) => (
          <View key={s.title} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>

      <View style={styles.bottom}>
      <PrimaryButton
          label={isLast ? '시작하기' : '다음'}
          onPress={isLast ? () => goTo('/signup/email') : next}
        />
        <TextButton label="이미 계정이 있어요" onPress={() => goTo('/login')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  slide: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.lg,
  },
  illust: {
    aspectRatio: 1.25,
    borderRadius: radius.xl,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  illustEmoji: {
    fontSize: 96,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 34,
  },
  desc: {
    fontSize: fontSize.body,
    color: colors.textSub,
    lineHeight: 23,
  },
  dots: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.primary,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
});
