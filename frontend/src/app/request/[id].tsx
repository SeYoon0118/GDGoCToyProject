import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '../../api/auth';
import { requestApi } from '../../api/requests';
import ConfirmModal from '../../components/common/ConfirmModal';
import { SafeAreaView } from 'react-native-safe-area-context';

import PrimaryButton from '../../components/common/PrimaryButton';
import ScreenHeader from '../../components/common/ScreenHeader';
import AcceptModal from '../../components/request/AcceptModal';
import InfoRow from '../../components/request/InfoRow';
import StatusBadge from '../../components/request/StatusBadge';
import MenuThumb from '../../components/common/MenuThumb';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { PayoutAccount, toAccountString } from '../../store/accountStore';
import { useRequest } from '../../store/requestStore';
import { formatDayClock, formatDuration, formatWon } from '../../utils/format';

// S-11 요청 상세 (HOME-03) + S-12 수락 확인 팝업 (MATCH-01)
export default function RequestDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = useRequest(id);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);

  // 서버 모드: 들어올 때 최신 상세 받기 (목데이터 모드는 바로 끝)
  useEffect(() => {
    if (!id) return;
    requestApi
      .loadDetail(id)
      .then(() => setLoadError(null))
      .catch((e) => setLoadError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [id]);

  // 1분마다 "수락 마감까지 N분" 갱신
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // 없는 요청 (삭제됐거나 잘못된 id)
  if (!request) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="요청 상세" />
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            {loading ? '불러오는 중…' : (loadError ?? '요청을 찾을 수 없어요')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const remaining = formatDuration(request.deadlineAt, now);
  const closed = remaining === null; // 수락 마감 지남
  const canAccept = !request.isMine && request.status === '요청됨' && !closed && !accepting;

  // 버튼 문구: 수락 못 하는 이유를 버튼에 바로 보여 줌
  const buttonLabel = request.isMine
    ? '내 요청은 수락할 수 없어요'
    : request.status !== '요청됨'
      ? '이미 수락된 요청이에요'
      : closed
        ? '수락 마감된 요청이에요'
        : accepting
          ? '수락하는 중…'
          : '수락하기';

  const handleAccept = async (account: PayoutAccount) => {
    setConfirmOpen(false);
    setAccepting(true);
    try {
      await requestApi.accept(request.id, toAccountString(account));
      router.replace({ pathname: '/trade/[id]', params: { id: request.id } });
    } catch (e) {
      // E-04 이미 다른 사람이 수락함, 마감 지남 등 → 서버 메시지 그대로
      setAcceptError(errorMessage(e));
    } finally {
      setAccepting(false);
    }
  };

  const place = `${request.building} ${request.place}`;

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="요청 상세" />

      <ScrollView contentContainerStyle={styles.content}>
        {/* 상태 + 마감 */}
        <View style={styles.statusRow}>
          <StatusBadge status={request.status} />
          <Text style={styles.deadline}>
            {closed ? '수락 마감됨' : `수락 마감까지 ${remaining}`}
          </Text>
        </View>

        {/* 메뉴 + 요청자 */}
        <View style={styles.titleRow}>
          <View style={styles.thumb}>
            <MenuThumb type={request.menuType} size={42} />
          </View>
          <View style={styles.titleText}>
            <Text style={styles.menu}>{request.menu}</Text>
            <Text style={styles.requester}>{request.requesterNickname} 님의 요청</Text>
          </View>
        </View>

        {/* 보상 포인트 */}
        <View style={styles.rewardBox}>
          <Text style={styles.rewardLabel}>배달하면 받는 포인트</Text>
          <Text style={styles.reward}>{request.reward}P</Text>
        </View>

        {/* 상세 정보 */}
        <View style={styles.infoList}>
          <InfoRow icon="storefront-outline" text={`${request.store}에서 사서`} />
          <InfoRow icon="location-outline" text={`${place} 앞으로`} />
          <InfoRow icon="time-outline" text={`${formatDayClock(request.arriveAt, now)}까지`} />
          <InfoRow
            icon="receipt-outline"
            text={`음식값 약 ${formatWon(request.estimatedFoodPrice)} · 전달 후 송금받아요`}
          />
        </View>

        {/* 메모 (있을 때만) */}
        {request.memo ? (
          <View style={styles.memo}>
            <Text style={styles.memoText}>"{request.memo}"</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* 하단 고정 버튼 */}
      <View style={styles.bottom}>
        <PrimaryButton
          label={buttonLabel}
          disabled={!canAccept}
          onPress={() => setConfirmOpen(true)}
        />
      </View>

      {/* S-12 수락 확인 팝업 + 계좌 입력 */}
      <AcceptModal
        visible={confirmOpen}
        message={`수락하면 다른 사람은 수락할 수 없어요.\n${formatDayClock(request.arriveAt, now)}까지 ${place} 앞으로 전달해 주세요.`}
        onConfirm={handleAccept}
        onCancel={() => setConfirmOpen(false)}
      />
      {/* 수락 실패 (E-04 등) */}
      <ConfirmModal
        visible={!!acceptError}
        title="수락하지 못했어요"
        message={acceptError ?? ''}
        confirmLabel="홈으로"
        cancelLabel="닫기"
        onConfirm={() => {
          setAcceptError(null);
          router.back();
        }}
        onCancel={() => setAcceptError(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  deadline: {
    fontSize: fontSize.caption,
    color: colors.textSub,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.bgGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: {
    fontSize: 28,
  },
  titleText: {
    flex: 1,
    gap: spacing.xs,
  },
  menu: {
    fontSize: fontSize.title + 2,
    fontWeight: '800',
    color: colors.text,
  },
  requester: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  rewardBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  rewardLabel: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  reward: {
    fontSize: fontSize.title + 4,
    fontWeight: '800',
    color: colors.primary,
  },
  infoList: {
    gap: spacing.md,
  },
  memo: {
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  memoText: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
});
