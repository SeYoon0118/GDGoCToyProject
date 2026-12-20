import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { requestApi } from '../api/requests';
import ConfirmModal from '../components/common/ConfirmModal';
import ScreenHeader from '../components/common/ScreenHeader';
import { colors, fontSize, radius, spacing } from '../constants/theme';
import { PointLog } from '../mocks/pointLogs';
import { usePointLogs, usePoints } from '../store/requestStore';

const withComma = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// "12월 13일"
const dayLabel = (iso: string) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
};

// 금액 표시: +500P / -700P (잔액에 반영 안 되는 기록은 부호 없이 회색)
const amountText = (log: PointLog) => {
  if (!log.counted) return `${withComma(Math.abs(log.amount))}P`;
  return `${log.amount > 0 ? '+' : '-'}${withComma(Math.abs(log.amount))}P`;
};

// S-41 포인트 내역 (POINT-02)
export default function PointsScreen() {
  const { available, held } = usePoints();
  const logs = usePointLogs();
  useFocusEffect(
    useCallback(() => {
      requestApi.loadPointHistory().catch(() => {});
    }, []),
  );
  const [chargeOpen, setChargeOpen] = useState(false);

  // 날짜별로 묶기 (logs는 이미 최신순)
  const sections = useMemo(() => {
    const groups: { title: string; data: PointLog[] }[] = [];
    for (const log of logs) {
      const title = dayLabel(log.at);
      const last = groups[groups.length - 1];
      if (last && last.title === title) last.data.push(log);
      else groups.push({ title, data: [log] });
    }
    return groups;
  }, [logs]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="포인트" />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={styles.summary}>
            <Text style={styles.label}>쓸 수 있는 포인트</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balance}>{withComma(available)}P</Text>
              {/* 정책: 충전은 향후 확장. 버튼만 두고 준비 중 안내 (디자인에 없어 추가) */}
              <Pressable style={styles.chargeButton} onPress={() => setChargeOpen(true)}>
                <Text style={styles.chargeText}>충전하기</Text>
              </Pressable>
            </View>
            <Text style={styles.held}>
              {held > 0 ? `요청에 맡겨둔 포인트 ${withComma(held)}P` : '맡겨둔 포인트가 없어요'}
            </Text>
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={styles.date}>{section.title}</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.desc} numberOfLines={1}>
                {item.desc}
              </Text>
            </View>
            <Text
              style={[
                styles.amount,
                item.counted && item.amount > 0 && styles.plus,
                !item.counted && styles.muted,
              ]}
            >
              {amountText(item)}
            </Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>포인트 내역이 없어요</Text>}
      />

      <ConfirmModal
        visible={chargeOpen}
        title="충전은 준비 중이에요"
        message={'지금은 배달을 하면 포인트를 모을 수 있어요.\n가입 선물 포인트로 먼저 요청해 보세요!'}
        confirmLabel="확인"
        hideCancel
        onConfirm={() => setChargeOpen(false)}
        onCancel={() => setChargeOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 40,
  },
  summary: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balance: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
  },
  chargeButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  chargeText: {
    fontSize: fontSize.sub,
    color: colors.textSub,
    fontWeight: '600',
  },
  held: {
    fontSize: fontSize.caption,
    color: colors.textSub,
  },
  date: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: fontSize.body + 1,
    color: colors.text,
  },
  desc: {
    fontSize: fontSize.caption,
    color: colors.textSub,
  },
  amount: {
    fontSize: fontSize.body + 1,
    fontWeight: '700',
    color: colors.text,
  },
  plus: {
    color: colors.primary,
  },
  muted: {
    color: colors.textMuted,
    fontWeight: '500',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
});
