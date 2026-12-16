import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSize, spacing } from '../../constants/theme';
import PrimaryButton from '../common/PrimaryButton';
import ScreenHeader from '../common/ScreenHeader';
import StepProgress from './StepProgress';

type Props = {
  headerTitle?: string; // 헤더 제목 (기본: 요청하기)
  step?: number; // 1~3 (없으면 진행 바 숨김: 등록 확인 화면 등)
  title: string;
  buttonLabel: string;
  buttonDisabled?: boolean;
  onPressButton: () => void;
  secondaryLabel?: string; // 아래 회색 버튼 (예: 수정하기)
  onPressSecondary?: () => void;
  footerNote?: string; // 버튼 위 내용 끝에 붙는 회색 안내 문구
  children: ReactNode;
};

// 요청 작성 화면 공통 틀: 헤더 + 진행 바 + 큰 제목 + 내용 + 하단 버튼
export default function RequestStepLayout({
  headerTitle = '요청하기',
  step,
  title,
  buttonLabel,
  buttonDisabled,
  onPressButton,
  secondaryLabel,
  onPressSecondary,
  footerNote,
  children,
}: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenHeader title={headerTitle} />
        {step ? <StepProgress step={step} /> : null}

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled" // 키보드 열린 상태에서도 칩·버튼이 한 번에 눌리게
        >
          <Text style={styles.title}>{title}</Text>
          {children}
          {footerNote ? <Text style={styles.note}>{footerNote}</Text> : null}
        </ScrollView>

        <View style={styles.bottom}>
          <PrimaryButton label={buttonLabel} disabled={buttonDisabled} onPress={onPressButton} />
          {secondaryLabel && onPressSecondary ? (
            <PrimaryButton label={secondaryLabel} variant="gray" onPress={onPressSecondary} />
          ) : null}
        </View>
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
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 36,
    marginTop: spacing.sm,
  },
  note: {
    fontSize: fontSize.sub,
    color: colors.textSub,
    marginTop: -spacing.sm,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
});
