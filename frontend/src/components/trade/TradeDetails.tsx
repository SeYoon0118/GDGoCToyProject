import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { DeliveryRequest } from '../../types/request';
import { formatDayClock, formatWon } from '../../utils/format';

type Props = {
  request: DeliveryRequest;
  showAccount: boolean; // 요청자 화면 + 수락 이후에만 배달자 계좌 표시
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

// "거래 정보 자세히 보기" 펼치기 (S-31c)
export default function TradeDetails({ request, showAccount }: Props) {
  const [open, setOpen] = useState(true); // 처음부터 펼친 상태
  const [copied, setCopied] = useState(false);
  const now = Date.now();

  const copyAccount = async () => {
    if (!request.courierAccount) return;
    await Clipboard.setStringAsync(request.courierAccount);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => setOpen((v) => !v)} style={styles.toggle} hitSlop={8}>
        <Text style={styles.toggleText}>{open ? '거래 정보 접기' : '거래 정보 자세히 보기'}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSub} />
      </Pressable>

      {open && (
        <View style={styles.box}>
          <Row label="구매처" value={request.store} />
          <Row label="전달 장소" value={`${request.building} ${request.place}`} />
          <Row label="희망 도착" value={formatDayClock(request.arriveAt, now)} />
          <Row label="수락 마감" value={formatDayClock(request.deadlineAt, now)} />
          <Row label="예상 음식값" value={formatWon(request.estimatedFoodPrice)} />
          {request.memo ? <Row label="메모" value={request.memo} /> : null}

          {/* 배달자 계좌: 수락된 요청자에게만, 거래 중에만 */}
          {showAccount && request.courierAccount ? (
            <View style={styles.accountRow}>
              <Row label="송금 계좌" value={request.courierAccount} />
              <Pressable onPress={copyAccount} style={styles.copyButton} hitSlop={6}>
                <Text style={styles.copyText}>{copied ? '복사했어요' : '복사'}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  toggleText: {
    fontSize: fontSize.sub + 1,
    color: colors.textSub,
  },
  box: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    flex: 1,
  },
  rowLabel: {
    width: 84,
    fontSize: fontSize.sub + 1,
    color: colors.textSub,
  },
  rowValue: {
    flex: 1,
    fontSize: fontSize.sub + 1,
    color: colors.text,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  copyButton: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  copyText: {
    fontSize: fontSize.caption,
    color: colors.primary,
    fontWeight: '700',
  },
});
