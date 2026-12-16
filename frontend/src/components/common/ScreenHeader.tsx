import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../../constants/theme';

type Props = {
  title: string;
  onBack?: () => void; // 안 넘기면 이전 화면으로
};

// 뒤로가기 + 가운데 제목 헤더 (요청 상세, 요청 작성 등 공통)
export default function ScreenHeader({ title, onBack }: Props) {
  const router = useRouter();

  return (
    <View style={styles.header}>
      <Pressable onPress={onBack ?? (() => router.back())} hitSlop={10} style={styles.side}>
        <Ionicons name="chevron-back" size={26} color={colors.text} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      {/* 제목이 정가운데 오도록 오른쪽에 같은 너비의 빈 칸 */}
      <View style={styles.side} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    height: 52,
  },
  side: {
    width: 32,
  },
  title: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.text,
  },
});
