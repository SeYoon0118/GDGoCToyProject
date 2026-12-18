import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import PrimaryButton from '../../components/common/PrimaryButton';
import { colors, fontSize, spacing } from '../../constants/theme';

// S-34b 신고 완료
export default function ReportDoneScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <View style={styles.icon}>
          <Ionicons name="checkmark" size={36} color={colors.textSub} />
        </View>
        <Text style={styles.title}>신고가 접수됐어요</Text>
        <Text style={styles.sub}>{'운영진이 확인한 뒤\n결과를 알림으로 알려드릴게요.'}</Text>
      </View>
      <View style={styles.bottom}>
        {/* 신고한 거래 화면으로 돌아가기 */}
        <PrimaryButton label="확인" onPress={() => router.back()} />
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
  },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.bgGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 24,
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
  },
});
