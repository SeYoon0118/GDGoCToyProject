import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { requestApi } from '../api/requests';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Chip from '../components/common/Chip';
import ScreenHeader from '../components/common/ScreenHeader';
import TradeCard from '../components/trade/TradeCard';
import { colors, fontSize, spacing } from '../constants/theme';
import { useRequests } from '../store/requestStore';
import { DeliveryRequest } from '../types/request';
import { isInProgress } from '../utils/tradeStatus';

type Tab = 'request' | 'delivery';

// 최근 거래가 위로
const byArriveDesc = (a: DeliveryRequest, b: DeliveryRequest) =>
  new Date(b.arriveAt).getTime() - new Date(a.arriveAt).getTime();

// S-36 지난 거래 (완료 + 취소) — 디자인 나오기 전 임시 레이아웃
export default function HistoryScreen() {
  const router = useRouter();
  const all = useRequests();
  // 서버 모드: 화면에 들어올 때마다 내 거래 새로 받기
  useFocusEffect(
    useCallback(() => {
      requestApi.loadMyTrades('HISTORY').catch(() => {});
    }, []),
  );
  const [tab, setTab] = useState<Tab>('request');
  const now = Date.now();

  const past = useMemo(() => all.filter((r) => !isInProgress(r)), [all]);
  const list = (tab === 'request'
    ? past.filter((r) => r.isMine)
    : past.filter((r) => r.isMyDelivery)
  ).sort(byArriveDesc);

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="지난 거래" />

      <View style={styles.tabs}>
        <Chip label="내 요청" active={tab === 'request'} onPress={() => setTab('request')} />
        <Chip label="내 배달" active={tab === 'delivery'} onPress={() => setTab('delivery')} />
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={list}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TradeCard
            request={item}
            role={tab}
            now={now}
            onPress={() => router.push({ pathname: '/trade/[id]', params: { id: item.id } })}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListEmptyComponent={<Text style={styles.empty}>지난 거래가 없어요</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  list: {
    flex: 1,
    backgroundColor: colors.bgGray,
  },
  listContent: {
    padding: spacing.xl,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
});
