import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { requestApi } from '../../api/requests';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Chip from '../../components/common/Chip';
import TradeCard from '../../components/trade/TradeCard';
import { colors, fontSize, spacing } from '../../constants/theme';
import { useRequests } from '../../store/requestStore';
import { DeliveryRequest } from '../../types/request';
import { isInProgress } from '../../utils/tradeStatus';

type Tab = 'request' | 'delivery';

const byArrive = (a: DeliveryRequest, b: DeliveryRequest) =>
  new Date(a.arriveAt).getTime() - new Date(b.arriveAt).getTime();

// S-30 내 거래 · 진행 중 (MY-01, MY-02)
export default function TradesScreen() {
  const router = useRouter();
  const all = useRequests();
  // 서버 모드: 화면에 들어올 때마다 내 거래 새로 받기
  useFocusEffect(
    useCallback(() => {
      requestApi.loadMyTrades('ACTIVE').catch(() => {});
    }, []),
  );
  const [tab, setTab] = useState<Tab>('request');
  const now = Date.now();

  const myRequests = useMemo(
    () => all.filter((r) => r.isMine && isInProgress(r)).sort(byArrive),
    [all],
  );
  const myDeliveries = useMemo(
    () => all.filter((r) => r.isMyDelivery && isInProgress(r)).sort(byArrive),
    [all],
  );
  const list = tab === 'request' ? myRequests : myDeliveries;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>내 거래</Text>
        <Ionicons name="notifications-outline" size={24} color={colors.text} />
      </View>

      <View style={styles.tabs}>
        <Chip
          label={`내 요청 ${myRequests.length}`}
          active={tab === 'request'}
          onPress={() => setTab('request')}
        />
        <Chip
          label={`내 배달 ${myDeliveries.length}`}
          active={tab === 'delivery'}
          onPress={() => setTab('delivery')}
        />
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={list}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<Text style={styles.section}>진행 중</Text>}
        renderItem={({ item }) => (
          <TradeCard
            request={item}
            role={tab}
            now={now}
            onPress={() => router.push({ pathname: '/trade/[id]', params: { id: item.id } })}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {tab === 'request' ? '진행 중인 요청이 없어요' : '진행 중인 배달이 없어요'}
          </Text>
        }
        ListFooterComponent={
          <Pressable style={styles.historyButton} onPress={() => router.push('/history')}>
            <Text style={styles.historyText}>지난 거래 보기</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textSub} />
          </Pressable>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: fontSize.title + 2,
    fontWeight: '800',
    color: colors.text,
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
    paddingBottom: 40,
  },
  section: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: spacing.xl,
  },
  historyText: {
    fontSize: fontSize.sub + 1,
    color: colors.textSub,
  },
});
