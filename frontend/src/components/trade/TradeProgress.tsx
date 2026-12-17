import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../../constants/theme';
import { RequestStatus } from '../../types/request';

const STEPS: RequestStatus[] = ['요청됨', '수락', '픽업 중', '전달 완료'];

// 진행 상황 상단 4단계 바 (요청됨 → 수락 → 픽업 중 → 전달 완료)
export default function TradeProgress({ status }: { status: RequestStatus }) {
  const current = STEPS.indexOf(status); // 취소됨이면 -1 → 전부 회색

  return (
    <View style={styles.wrap}>
      <View style={styles.bars}>
        {STEPS.map((step, i) => (
          <View key={step} style={[styles.bar, i <= current && styles.barDone]} />
        ))}
      </View>
      <View style={styles.labels}>
        {STEPS.map((step, i) => (
          <Text key={step} style={[styles.label, i === current && styles.labelCurrent]}>
            {step}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  bars: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.chip,
  },
  barDone: {
    backgroundColor: colors.primary,
  },
  labels: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  label: {
    flex: 1,
    fontSize: fontSize.caption,
    color: colors.textMuted,
  },
  labelCurrent: {
    color: colors.text,
    fontWeight: '700',
  },
});
