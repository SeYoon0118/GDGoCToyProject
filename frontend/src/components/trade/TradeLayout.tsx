import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSize, spacing } from '../../constants/theme';
import { RequestStatus } from '../../types/request';
import ScreenHeader from '../common/ScreenHeader';
import TradeProgress from './TradeProgress';

type Props = {
  status: RequestStatus;
  title: string; // 큰 제목 (줄바꿈은 \n)
  subtitle?: string;
  children: ReactNode;
  bottom?: ReactNode; // 하단 고정 영역 (안내 문구 + 버튼들)
};

// 진행 상황 화면 공통 틀: 헤더 + 4단계 바 + 큰 제목 + 내용 + 하단 버튼
export default function TradeLayout({ status, title, subtitle, children, bottom }: Props) {
  const router = useRouter();

  // 수락 직후처럼 돌아갈 화면이 없으면 홈으로
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenHeader title="진행 상황" onBack={goBack} />
        {status !== '취소됨' && <TradeProgress status={status} />}

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.titleBox}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {children}
        </ScrollView>

        {bottom ? <View style={styles.bottom}>{bottom}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  titleBox: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
});
