import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontSize, spacing } from '../../constants/theme';

// 글자만 있는 회색 버튼 (취소 요청하기, 홈으로 등)
export default function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.button} hitSlop={8}>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  text: {
    fontSize: fontSize.body + 1,
    color: colors.textSub,
    fontWeight: '600',
  },
});
