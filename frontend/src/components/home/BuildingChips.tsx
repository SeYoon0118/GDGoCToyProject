import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';

type Props = {
  buildings: string[];
  selected: string; // '전체' 또는 건물 이름
  onSelect: (building: string) => void;
};

// HOME-02 건물 필터: 가로로 스크롤되는 칩 목록
export default function BuildingChips({ buildings, selected, onSelect }: Props) {
  const items = ['전체', ...buildings];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {items.map((name) => {
        const active = name === selected;
        return (
          <Pressable
            key={name}
            onPress={() => onSelect(name)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.chip,
  },
  chipActive: {
    backgroundColor: colors.chipActive,
  },
  text: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  textActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
