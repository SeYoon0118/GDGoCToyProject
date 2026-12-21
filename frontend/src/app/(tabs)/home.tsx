import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '../../api/auth';
import { requestApi } from '../../api/requests';
import { SafeAreaView } from 'react-native-safe-area-context';

import ConfirmModal from '../../components/common/ConfirmModal';
import FloatingButton from '../../components/common/FloatingButton';
import BuildingChips from '../../components/home/BuildingChips';
import CampusHeader from '../../components/home/CampusHeader';
import CampusSheet from '../../components/home/CampusSheet';
import PromoBanner from '../../components/home/PromoBanner';
import RequestCard from '../../components/home/RequestCard';
import { colors, fontSize, spacing } from '../../constants/theme';
import { campusLabel } from '../../data/campus';
import { useBuildingNames } from '../../store/buildingStore';
import { useAuth } from '../../store/authStore';
import { useRequests } from '../../store/requestStore';
import { Campus } from '../../types/request';
import { hasUnpaidRequest } from '../../utils/tradeStatus';

// HOME-05 정렬 옵션 (누를 때마다 다음 옵션으로 바뀜)
const SORTS = ['희망 시간순', '마감 임박순', '보상 높은순'] as const;
type SortKey = (typeof SORTS)[number];

const toTime = (iso: string) => new Date(iso).getTime();

// S-10 홈 · 요청 목록
export default function HomeScreen() {
  const router = useRouter();

  // 화면 상태
  const { user } = useAuth();
  const [campus, setCampus] = useState<Campus>(user?.campus ?? '수정'); // 가입 때 고른 캠퍼스로 시작
  const [building, setBuilding] = useState('전체');
  const [sortKey, setSortKey] = useState<SortKey>('희망 시간순');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [unpaidOpen, setUnpaidOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const buildingNames = useBuildingNames(campus);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // 1분마다 현재 시각 갱신 → "마감 12분 전"이 저절로 줄어듦
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // 서버 모드: 홈에 들어올 때마다, 캠퍼스를 바꿀 때마다, 아래로 당기면 목록 새로 받기
  const load = useCallback(async () => {
    try {
      await Promise.all([
        requestApi.loadHome(campus),
        requestApi.loadPoints(),
        requestApi.loadMyTrades('ACTIVE'), // 정산 안 끝난 내 요청 확인용
      ]);
      setLoadError(null);
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }, [campus]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setNow(Date.now());
    setRefreshing(false);
  };

  // 선택한 캠퍼스의 '요청됨' 요청만 (수락·취소되면 자동으로 빠짐)
  const allRequests = useRequests();
  const campusRequests = useMemo(
    () => allRequests.filter((r) => r.campus === campus && r.status === '요청됨'),
    [allRequests, campus],
  );

  // 건물 필터 + 정렬
  const list = useMemo(() => {
    const filtered =
      building === '전체' ? campusRequests : campusRequests.filter((r) => r.building === building);
    const sorted = [...filtered];
    if (sortKey === '희망 시간순') sorted.sort((a, b) => toTime(a.arriveAt) - toTime(b.arriveAt));
    if (sortKey === '마감 임박순') sorted.sort((a, b) => toTime(a.deadlineAt) - toTime(b.deadlineAt));
    if (sortKey === '보상 높은순') sorted.sort((a, b) => b.reward - a.reward);
    return sorted;
  }, [campusRequests, building, sortKey]);

  // 내 요청은 수락할 수 없으니 개수에서 뺌
  const acceptableCount = list.filter((r) => !r.isMine).length;

  const changeCampus = (next: Campus) => {
    setCampus(next);
    setBuilding('전체'); // 캠퍼스가 바뀌면 건물 필터 초기화
  };

  const nextSort = () => {
    const i = SORTS.indexOf(sortKey);
    setSortKey(SORTS[(i + 1) % SORTS.length]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* 흰 배경 상단 영역 */}
      <CampusHeader label={campusLabel(campus)} onPressCampus={() => setSheetOpen(true)} />
      <View>
        <BuildingChips buildings={buildingNames} selected={building} onSelect={setBuilding} />
      </View>

      {/* 회색 배경 목록 영역 */}
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={list}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <>
            <PromoBanner campusLabel={campusLabel(campus)} count={campusRequests.length} />
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>
                지금 수락할 수 있는 요청 <Text style={styles.count}>{acceptableCount}</Text>
              </Text>
              <Pressable style={styles.sortButton} onPress={nextSort} hitSlop={8}>
                <Text style={styles.sortText}>{sortKey}</Text>
                <Ionicons name="chevron-down" size={16} color={colors.textSub} />
              </Pressable>
            </View>
          </>
        }
        renderItem={({ item }) => (
          <RequestCard
            item={item}
            now={now}
            onPress={() => router.push({ pathname: '/request/[id]', params: { id: item.id } })}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          // E-01 요청 없음 (임시 문구, 디자인 나오면 교체)
          <Text style={styles.empty}>
            {loadError ? `${loadError}\n아래로 당겨서 다시 불러올 수 있어요.` : '지금 수락할 수 있는 요청이 없어요'}
          </Text>
        }
      />

      <FloatingButton
        label="요청하기"
        onPress={() =>
          // 정책: 음식값 정산이 안 끝난 내 요청이 있으면 새 요청 불가
          hasUnpaidRequest(allRequests) ? setUnpaidOpen(true) : router.push('/request/new')
        }
      />

      <ConfirmModal
        visible={unpaidOpen}
        title="음식값 송금을 먼저 완료해 주세요"
        message="정산이 끝나지 않은 거래가 있어요. 배달자가 입금을 확인하면 다시 요청할 수 있어요."
        confirmLabel="내 거래 보기"
        cancelLabel="닫기"
        onConfirm={() => {
          setUnpaidOpen(false);
          router.push('/trades');
        }}
        onCancel={() => setUnpaidOpen(false)}
      />

      <CampusSheet
        visible={sheetOpen}
        selected={campus}
        onSelect={changeCampus}
        onClose={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  list: {
    flex: 1,
    backgroundColor: colors.bgGray,
  },
  listContent: {
    padding: spacing.xl,
    paddingBottom: 100, // 플로팅 버튼에 마지막 카드가 가리지 않게
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  listTitle: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.text,
  },
  count: {
    color: colors.primary,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sortText: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  separator: {
    height: spacing.md,
  },
  empty: {
    textAlign: 'center',
    marginTop: 60,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
});
