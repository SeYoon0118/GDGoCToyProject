import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSize, spacing } from '../../constants/theme';
import PrimaryButton from '../common/PrimaryButton';
import ScreenHeader from '../common/ScreenHeader';

type Props = {
  headerTitle?: string; // 없으면 헤더 없음 (로그인 화면)
  onBack?: () => void; // 헤더 뒤로가기 동작 (없으면 이전 화면)
  stepLabel?: string; // "1 / 3"
  title: string;
  description?: string;
  buttonLabel: string;
  buttonDisabled?: boolean;
  onPressButton: () => void;
  secondaryLabel?: string; // 회색 버튼 (회원가입 등)
  onPressSecondary?: () => void;
  children: ReactNode;
};

// 로그인·회원가입 화면 공통 틀
export default function AuthLayout({
  headerTitle,
  onBack,
  stepLabel,
  title,
  description,
  buttonLabel,
  buttonDisabled,
  onPressButton,
  secondaryLabel,
  onPressSecondary,
  children,
}: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {headerTitle ? <ScreenHeader title={headerTitle} onBack={onBack} /> : null}

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.titleBox}>
            {stepLabel ? <Text style={styles.step}>{stepLabel}</Text> : null}
            <Text style={styles.title}>{title}</Text>
            {description ? <Text style={styles.description}>{description}</Text> : null}
          </View>
          {children}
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
  titleBox: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  step: {
    fontSize: fontSize.sub,
    color: colors.primary,
    fontWeight: '600',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 36,
  },
  description: {
    fontSize: fontSize.body,
    color: colors.textSub,
    lineHeight: 22,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
});
