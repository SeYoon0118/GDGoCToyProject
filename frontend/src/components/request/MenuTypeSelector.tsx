import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MENU_THUMB } from '../../constants/menuThumb';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { MenuType } from '../../types/request';

// REQ-06 메뉴 종류 4개
const OPTIONS: { value: MenuType; label: string }[] = [
  { value: 'coffee', label: '커피·음료' },
  { value: 'meal', label: '식사' },
  { value: 'snack', label: '편의점·간식' },
  { value: 'etc', label: '기타' },
];

type Props = {
  selected: MenuType | null;
  onSelect: (type: MenuType) => void;
};

// S-20a 종류 선택 카드 4개
export default function MenuTypeSelector({ selected, onSelect }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map((opt) => {
        const active = opt.value === selected;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            style={[styles.card, active && styles.cardActive]}
          >
            <View style={[styles.iconBox, active && styles.iconBoxActive]}>
              <Text style={styles.emoji}>{MENU_THUMB[opt.value]}</Text>
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.bgGray,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  cardActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxActive: {
    backgroundColor: '#FFFFFF',
  },
  emoji: {
    fontSize: 24,
  },
  label: {
    fontSize: fontSize.caption,
    color: colors.textSub,
  },
  labelActive: {
    color: colors.text,
    fontWeight: '700',
  },
});
