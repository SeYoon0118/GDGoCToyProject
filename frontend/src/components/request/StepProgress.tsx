import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../constants/theme';

// 요청 작성 상단 3칸 진행 바 (step: 1~3)
export default function StepProgress({ step, total = 3 }: { step: number; total?: number }) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.bar, i < step && styles.done]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.chip,
  },
  done: {
    backgroundColor: colors.primary,
  },
});
