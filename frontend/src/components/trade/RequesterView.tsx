import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fontSize } from '../../constants/theme';
import { requestActions } from '../../store/requestStore';
import { DeliveryRequest } from '../../types/request';
import { formatClock, formatDayClock, formatWon } from '../../utils/format';
import { menuNoun } from '../../utils/menuText';
import ConfirmModal from '../common/ConfirmModal';
import PrimaryButton from '../common/PrimaryButton';
import TextButton from '../common/TextButton';
import DevSimulator from './DevSimulator';
import TradeDetails from './TradeDetails';
import TradeLayout from './TradeLayout';
import TradeSummaryCard from './TradeSummaryCard';

type ModalKind = 'cancel' | 'cancelRequest' | 'noCancel' | 'receive' | null;

// 요청자 화면: S-31a 수락 대기 / 수락 / S-31 가지고 오는 중 / S-31b 도착 / 완료 / 취소
export default function RequesterView({ request: r }: { request: DeliveryRequest }) {
  const router = useRouter();
  const [modal, setModal] = useState<ModalKind>(null);
  const now = Date.now();

  const courier = r.courierNickname ?? '배달자';
  const place = `${r.building} ${r.place}`;
  const price = r.actualFoodPrice ?? r.estimatedFoodPrice;
  const priceLabel = r.actualFoodPrice ? '실제 음식값' : '예상 음식값';
  const arrived = r.status === '픽업 중' && !!r.arrivedAt;

  // ── 상태별 문구 ──
  let title = '';
  let subtitle = '';
  if (r.status === '요청됨') {
    title = '수락해 줄 학우를\n기다리고 있어요';
    subtitle = `${formatClock(r.deadlineAt)}까지 수락이 없으면 자동으로 취소돼요`;
  } else if (r.status === '수락') {
    title = `${courier} 님이\n요청을 수락했어요`;
    subtitle = `${formatDayClock(r.arriveAt, now)}까지 ${place}`;
  } else if (r.status === '픽업 중' && !arrived) {
    title = `${courier} 님이\n${menuNoun(r.menuType)}를 가지고 오고 있어요`;
    subtitle = `${formatDayClock(r.arriveAt, now)}까지 ${place}`;
  } else if (arrived) {
    title = `${courier} 님이\n도착했어요`;
    subtitle = `${place}에서 받아 주세요`;
  } else if (r.status === '전달 완료') {
    // S-35b (디자인 나오기 전 임시)
    title = '거래가 끝났어요';
    subtitle = `${courier} 님께 ${r.reward}P가 지급됐어요`;
  } else {
    title = '취소된 요청이에요';
    subtitle = r.cancelReason ? `${r.cancelReason} · 맡겨둔 포인트는 돌아왔어요` : '맡겨둔 포인트는 돌아왔어요';
  }

  // ── 테스트 버튼 (상대방 = 배달자 행동) ──
  const devActions =
    r.status === '요청됨'
      ? [{ label: '누군가 수락', onPress: () => requestActions.simulateAccept(r.id) }]
      : r.status === '수락'
        ? r.cancelRequestedBy === 'me'
          ? [
              { label: '상대가 취소 동의', onPress: () => requestActions.simulateCancelAnswer(r.id, true) },
              { label: '상대가 거절', onPress: () => requestActions.simulateCancelAnswer(r.id, false) },
            ]
          : [
              { label: '픽업 (+100원)', onPress: () => requestActions.pickup(r.id, r.estimatedFoodPrice + 100) },
              { label: '상대가 취소 요청', onPress: () => requestActions.simulateCancelRequest(r.id) },
            ]
        : r.status === '픽업 중' && !arrived
          ? [{ label: '도착 알림', onPress: () => requestActions.arrive(r.id) }]
          : [];

  // ── 하단 버튼 ──
  let bottom = null;
  if (r.status === '요청됨') {
    bottom = <PrimaryButton label="요청 취소하기" variant="gray" onPress={() => setModal('cancel')} />;
  } else if (r.status === '수락' || r.status === '픽업 중') {
    bottom = (
      <>
        {!arrived && <Text style={styles.note}>{courier} 님이 도착하면 누를 수 있어요</Text>}
        <PrimaryButton label="받았어요" disabled={!arrived} onPress={() => setModal('receive')} />
        {/* 정책: 픽업 전에는 상대 동의 후 취소, 픽업 후에는 취소 불가 */}
        {r.cancelRequestedBy === 'me' ? (
          <Text style={styles.waiting}>취소 요청을 보냈어요. {courier} 님이 동의하면 취소돼요.</Text>
        ) : (
          <TextButton
            label="취소 요청하기"
            onPress={() => setModal(r.status === '수락' ? 'cancelRequest' : 'noCancel')}
          />
        )}
      </>
    );
  } else {
    bottom = <PrimaryButton label="홈으로" onPress={() => router.replace('/')} />;
  }

  return (
    <TradeLayout status={r.status} title={title} subtitle={subtitle} bottom={bottom}>
      <TradeSummaryCard
        menuType={r.menuType}
        title={r.menu}
        subtitle={r.status === '요청됨' ? '아직 배달자가 없어요' : `${courier} · 배달자`}
        priceLabel={priceLabel}
        price={price}
        rewardLabel={r.status === '요청됨' ? '맡겨둔 보상' : '보상'}
        reward={r.reward}
      />

      {/* S-31b 송금 안내 */}
      {(arrived || r.status === '전달 완료') && (
        <Text style={styles.info}>
          받은 뒤 음식값 {formatWon(price)}을 {courier} 님께 송금해 주세요.
        </Text>
      )}

      <TradeDetails
        request={r}
        showAccount={r.status === '수락' || r.status === '픽업 중' || r.status === '전달 완료'}
      />

      <DevSimulator actions={devActions} />

      {/* 수락 전 취소 */}
      <ConfirmModal
        visible={modal === 'cancel'}
        title="요청을 취소할까요?"
        message={`맡겨둔 ${r.reward}P는 바로 돌아와요.`}
        confirmLabel="취소하기"
        cancelLabel="닫기"
        onConfirm={() => {
          setModal(null);
          // TODO: API - 요청 취소 (REQ-04)
          requestActions.cancel(r.id, '요청자가 취소');
        }}
        onCancel={() => setModal(null)}
      />

      {/* 수락 후, 픽업 전 취소 요청 (S-33) */}
      <ConfirmModal
        visible={modal === 'cancelRequest'}
        title="취소를 요청할까요?"
        message={'상대가 동의하면 거래가 취소되고\n맡겨둔 포인트가 돌아와요.\n이미 음식을 샀다면 음식값은\n서로 이야기해 주세요.'}
        confirmLabel="취소 요청"
        cancelLabel="닫기"
        onConfirm={() => {
          setModal(null);
          // TODO: API 19 - POST /cancellation
          requestActions.requestCancel(r.id);
        }}
        onCancel={() => setModal(null)}
      />

      {/* 픽업 후에는 취소 불가 */}
      <ConfirmModal
        visible={modal === 'noCancel'}
        title="지금은 취소할 수 없어요"
        message={`${courier} 님이 이미 음식을 샀어요.\n문제가 있다면 신고해 주세요.`}
        confirmLabel="신고하기"
        cancelLabel="닫기"
        onConfirm={() => {
          setModal(null);
          router.push({ pathname: '/report/[id]', params: { id: r.id } });
        }}
        onCancel={() => setModal(null)}
      />

      {/* S-33b 상대(배달자)가 취소를 요청함 → 꼭 답해야 하는 팝업 */}
      <ConfirmModal
        visible={r.status === '수락' && r.cancelRequestedBy === 'other'}
        title={`${courier} 님이\n취소를 요청했어요`}
        message={'동의하면 거래가 취소되고\n맡겨둔 포인트가 돌아와요.\n이미 음식을 샀다면 음식값은\n서로 이야기해 주세요.'}
        confirmLabel="동의"
        cancelLabel="거절"
        dismissable={false}
        onConfirm={() => requestActions.answerCancel(r.id, true)} // TODO: API 20 agree=true
        onCancel={() => requestActions.answerCancel(r.id, false)} // TODO: API 20 agree=false
      />

      {/* 받았어요 → 송금 확인 */}
      <ConfirmModal
        visible={modal === 'receive'}
        title="음식을 받았나요?"
        message={`받았어요를 누르면 거래가 끝나고 ${courier} 님께 ${r.reward}P가 지급돼요.\n음식값 ${formatWon(price)}은 앱 밖에서 꼭 송금해 주세요.`}
        confirmLabel="받았어요"
        cancelLabel="아직이요"
        onConfirm={() => {
          setModal(null);
          // TODO: API - 수령 확인 (PROG-03)
          requestActions.receive(r.id);
        }}
        onCancel={() => setModal(null)}
      />
    </TradeLayout>
  );
}

const styles = StyleSheet.create({
  note: {
    textAlign: 'center',
    fontSize: fontSize.caption,
    color: colors.textMuted,
    marginBottom: 4,
  },
  waiting: {
    textAlign: 'center',
    fontSize: fontSize.sub,
    color: colors.primary,
    paddingVertical: 12,
  },
  info: {
    fontSize: fontSize.sub + 1,
    color: colors.textSub,
    marginTop: -8,
  },
});
