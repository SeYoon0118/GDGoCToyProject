import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MENU_THUMB } from '../../constants/menuThumb';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { DeliveryRequest } from '../../types/request';
import { formatClock, formatDayClock } from '../../utils/format';
import StatusBadge from '../request/StatusBadge';

type Props = {
  request: DeliveryRequest;
  role: 'request' | 'delivery'; // 내 요청 / 내 배달
  now: number;
  onPress: () => void;
};

// 상태 옆 회색 한 줄 설명
function statusText(r: DeliveryRequest, role: Props['role']) {
  const courier = r.courierNickname ?? '배달자';
  const requester = r.requesterNickname;
  const arrived = r.status === '픽업 중' && !!r.arrivedAt;

  if (r.status === '취소됨') return r.cancelReason ?? '취소됐어요';
  if (r.status === '전달 완료') {
    if (r.foodSettled) return '거래 완료';
    return role === 'request' ? '음식값 송금 대기' : '음식값 입금 확인 대기';
  }

  if (role === 'request') {
    if (r.status === '요청됨') return `수락 마감 ${formatClock(r.deadlineAt)}`;
    if (r.status === '수락') return `${courier} 님이 수락했어요`;
    return arrived ? `${courier} 님이 도착했어요` : `${courier} 님이 가지고 오는 중`;
  }
  if (r.status === '수락') return '사서 픽업했어요를 눌러 주세요';
  return arrived ? `${requester} 님 수령 대기` : `${requester} 님께 가는 중`;
}

// S-30 내 거래 / S-36 지난 거래 카드
export default function TradeCard({ request: r, role, now, onPress }: Props) {
  const unsettled = r.status === '전달 완료' && !r.foodSettled;
  const finished = r.status === '취소됨' || (r.status === '전달 완료' && r.foodSettled);
  const when = finished ? formatDayClock(r.arriveAt, now) : `${formatClock(r.arriveAt)}까지`;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.thumb}>
        <Text style={styles.emoji}>{MENU_THUMB[r.menuType]}</Text>
      </View>

      <View style={styles.info}>
        <View style={styles.statusRow}>
          {unsettled ? (
            <View style={styles.settleBadge}>
              <Text style={styles.settleText}>정산 대기</Text>
            </View>
          ) : (
            <StatusBadge status={r.status} />
          )}
          <Text style={styles.statusText} numberOfLines={1}>
            {statusText(r, role)}
          </Text>
        </View>
        <Text style={styles.menu} numberOfLines={1}>
          {r.menu}
        </Text>
        <Text style={styles.place} numberOfLines={1}>
          {r.building} {r.place} · {when}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderRadius: radius.xl,
    padding: spacing.lg,
    paddingVertical: spacing.xl,
  },
  pressed: {
    opacity: 0.8,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.bgGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 24,
  },
  info: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusText: {
    flex: 1,
    fontSize: fontSize.caption,
    color: colors.textSub,
  },
  settleBadge: {
    backgroundColor: '#FFF1DD',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  settleText: {
    fontSize: fontSize.caption,
    color: '#E07B00',
    fontWeight: '700',
  },
  menu: {
    fontSize: fontSize.body + 1,
    fontWeight: '700',
    color: colors.text,
  },
  place: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
});
