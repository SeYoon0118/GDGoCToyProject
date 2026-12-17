import { StyleSheet, Text, View } from 'react-native';
import { MENU_THUMB } from '../../constants/menuThumb';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { MenuType } from '../../types/request';
import { formatWon } from '../../utils/format';

type Props = {
  menuType: MenuType;
  title: string; // 메뉴
  subtitle: string; // "공강요정 · 배달자" / "아직 배달자가 없어요"
  priceLabel: string; // "예상 음식값" / "실제 음식값"
  price: number;
  rewardLabel: string; // "맡겨둔 보상" / "보상"
  reward: number;
};

// 진행 상황 회색 카드 (메뉴 + 상대방 + 음식값 + 보상)
export default function TradeSummaryCard({
  menuType,
  title,
  subtitle,
  priceLabel,
  price,
  rewardLabel,
  reward,
}: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.thumb}>
          <Text style={styles.emoji}>{MENU_THUMB[menuType]}</Text>
        </View>
        <View style={styles.titleBox}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>

      <View style={styles.bottom}>
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>{priceLabel}</Text>
          <Text style={styles.price}>{formatWon(price)}</Text>
        </View>
        <View style={[styles.cell, styles.right]}>
          <Text style={styles.cellLabel}>{rewardLabel}</Text>
          <Text style={styles.reward}>{reward}P</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgGray,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.xl,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 24,
  },
  titleBox: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cell: {
    gap: spacing.xs,
  },
  right: {
    alignItems: 'flex-end',
  },
  cellLabel: {
    fontSize: fontSize.caption,
    color: colors.textSub,
  },
  price: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.text,
  },
  reward: {
    fontSize: fontSize.h2,
    fontWeight: '800',
    color: colors.primary,
  },
});
