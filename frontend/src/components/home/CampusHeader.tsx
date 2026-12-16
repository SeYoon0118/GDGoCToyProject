import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../../constants/theme';

type Props = {
  label: string; // 예: 수정캠퍼스
  onPressCampus: () => void; // 캠퍼스 이름 누르면 S-10b 시트 열기
};

// S-10 상단: 캠퍼스 이름 ▾ + 알림 아이콘
export default function CampusHeader({ label, onPressCampus }: Props) {
  return (
    <View style={styles.header}>
      <Pressable onPress={onPressCampus} style={styles.campusButton} hitSlop={8}>
        <Text style={styles.campus}>{label}</Text>
        <Ionicons name="chevron-down" size={20} color={colors.text} />
      </Pressable>
      {/* 알림 목록(S-50)은 추가 기능이라 아직 동작 없음 */}
      <Ionicons name="notifications-outline" size={24} color={colors.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  campusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  campus: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
  },
});
