import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';

type Props = {
  label: string;
  active: boolean;
  onPress: () => void;
};

// 둥근 선택 칩 (도착 시간, 보상, 건물 선택 등 공통)
export default function Chip({ label, active, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.active]}>
      <Text style={[styles.text, active && styles.activeText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.chip,
  },
  active: {
    backgroundColor: colors.chipActive,
  },
  text: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  activeText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
