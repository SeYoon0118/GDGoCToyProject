import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { DeliveryRequest, MenuType } from '../../types/request';
import { formatClock, formatRemaining, formatWon } from '../../utils/format';

// TODO: 피그마 Menu Thumb/* 이미지 4종으로 바꾸기
const THUMB: Record<MenuType, string> = {
  coffee: '☕',
  meal: '🥪',
  snack: '🍙',
  etc: '📦',
};

type Props = {
  item: DeliveryRequest;
  now: number; // 남은 시간 계산용 현재 시각
  onPress: () => void;
};

// HOME-01 요청 카드 한 장
export default function RequestCard({ item, now, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <View style={styles.thumb}>
          <Text style={styles.thumbEmoji}>{THUMB[item.menuType]}</Text>
        </View>

        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={styles.menu} numberOfLines={1}>
              {item.menu}
            </Text>
            {item.isMine && <Text style={styles.mine}>내 요청</Text>}
          </View>
          <Text style={styles.route} numberOfLines={1}>
            {item.store} → {item.building} {item.place}
          </Text>
          <Text style={styles.price}>음식값 {formatWon(item.estimatedFoodPrice)}</Text>
        </View>
      </View>

      <View style={styles.bottom}>
        <View style={styles.timeRow}>
          <View style={styles.timeChip}>
            <Text style={styles.timeChipText}>{formatClock(item.arriveAt)} 도착</Text>
          </View>
          <Text style={styles.deadline}>{formatRemaining(item.deadlineAt, now)}</Text>
        </View>
        <Text style={styles.reward}>{item.reward}P</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  pressed: {
    opacity: 0.8,
  },
  top: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    backgroundColor: colors.bgGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: {
    fontSize: 30,
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  menu: {
    flexShrink: 1,
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.text,
  },
  mine: {
    fontSize: fontSize.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  route: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  price: {
    fontSize: fontSize.sub,
    color: colors.textMuted,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  timeChip: {
    backgroundColor: colors.bgGray,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  timeChipText: {
    fontSize: fontSize.sub,
    color: colors.textSub,
    fontWeight: '600',
  },
  deadline: {
    fontSize: fontSize.sub,
    color: colors.textMuted,
  },
  reward: {
    fontSize: fontSize.title,
    fontWeight: '800',
    color: colors.primary,
  },
});
