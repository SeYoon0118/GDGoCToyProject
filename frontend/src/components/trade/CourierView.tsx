import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fontSize } from '../../constants/theme';
import { requestActions } from '../../store/requestStore';
import { DeliveryRequest } from '../../types/request';
import { formatDayClock, formatWon } from '../../utils/format';
import { menuNoun } from '../../utils/menuText';
import ConfirmModal from '../common/ConfirmModal';
import PrimaryButton from '../common/PrimaryButton';
import TextButton from '../common/TextButton';
import TextField from '../common/TextField';
import DevSimulator from './DevSimulator';
import TradeDetails from './TradeDetails';
import TradeLayout from './TradeLayout';
import TradeSummaryCard from './TradeSummaryCard';

const MAX_FOOD_PRICE = 20000;
const onlyNumber = (text: string) => {
  const n = parseInt(text.replace(/[^0-9]/g, ''), 10);
  return Number.isNaN(n) ? null : n;
};
const withComma = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

type ModalKind = 'cancelRequest' | 'noCancel' | null;

// 배달자 화면: S-32 픽업 전 / S-32b 픽업 중 / 도착 알림 후 / S-35 완료 / 취소
export default function CourierView({ request: r }: { request: DeliveryRequest }) {
  const router = useRouter();
  const [modal, setModal] = useState<ModalKind>(null);
  const [priceInput, setPriceInput] = useState<number | null>(null);
  const now = Date.now();

  const requester = r.requesterNickname;
  const place = `${r.building} ${r.place}`;
  const arrived = r.status === '픽업 중' && !!r.arrivedAt;
  const menuTitle = r.memo ? `${r.menu}, ${r.memo}` : r.menu; // 디자인처럼 메모를 메뉴 뒤에

  const priceError =
    priceInput !== null && priceInput > MAX_FOOD_PRICE
      ? `음식값은 최대 ${withComma(MAX_FOOD_PRICE)}원까지예요`
      : null;
  const canPickup = priceInput !== null && priceInput > 0 && !priceError;

  // ── 상태별 문구 ──
  let title = '';
  let subtitle = '';
  if (r.status === '수락') {
    title = `${menuNoun(r.menuType)}를 사고\n'픽업했어요'를 눌러 주세요`;
    subtitle = `${formatDayClock(r.arriveAt, now)}까지 ${place}`;
  } else if (r.status === '픽업 중' && !arrived) {
    title = `${place} 앞으로\n가고 있어요`;
    subtitle = "도착하면 '도착했어요'를 눌러 주세요";
  } else if (arrived) {
    // 디자인 나오기 전 임시
    title = `${requester} 님께\n도착을 알렸어요`;
    subtitle = '받았어요를 누르면 거래가 끝나요 · 30분이 지나면 자동으로 완료돼요';
  } else if (r.status === '전달 완료') {
    // S-35 (디자인 나오기 전 임시)
    title = `${r.reward}P 지급이\n완료되었어요!`;
    subtitle = r.foodSettled
      ? '음식값 정산까지 모두 끝났어요'
      : `음식값 ${formatWon(r.actualFoodPrice ?? r.estimatedFoodPrice)}이 들어오면 '입금 받았어요'를 눌러 주세요`;
  } else {
    title = '취소된 배달이에요';
    subtitle = r.cancelReason ?? '';
  }

  // ── 테스트 버튼 (상대방 = 요청자 행동) ──
  const devActions = arrived
    ? [{ label: '요청자가 받았어요', onPress: () => requestActions.receive(r.id) }]
    : r.status === '수락'
      ? r.cancelRequestedBy === 'me'
        ? [
            { label: '상대가 취소 동의', onPress: () => requestActions.simulateCancelAnswer(r.id, true) },
            { label: '상대가 거절', onPress: () => requestActions.simulateCancelAnswer(r.id, false) },
          ]
        : [{ label: '상대가 취소 요청', onPress: () => requestActions.simulateCancelRequest(r.id) }]
      : [];

  // ── 하단 버튼 ──
  let bottom = null;
  if (r.status === '수락') {
    bottom = (
      <>
        <PrimaryButton
          label="픽업했어요"
          disabled={!canPickup}
          onPress={() => priceInput !== null && requestActions.pickup(r.id, priceInput)} // TODO: API
        />
        {r.cancelRequestedBy === 'me' ? (
          <Text style={styles.waiting}>취소 요청을 보냈어요. {requester} 님이 동의하면 취소돼요.</Text>
        ) : (
          <TextButton label="취소 요청하기" onPress={() => setModal('cancelRequest')} />
        )}
      </>
    );
  } else if (r.status === '픽업 중' && !arrived) {
    bottom = (
      <>
        <PrimaryButton label="도착했어요" onPress={() => requestActions.arrive(r.id)} /* TODO: API */ />
        <TextButton label="취소 요청하기" onPress={() => setModal('noCancel')} />
      </>
    );
  } else if (arrived) {
    bottom = <PrimaryButton label="요청자가 받기를 기다리는 중" disabled onPress={() => {}} />;
  } else if (r.status === '전달 완료' && !r.foodSettled) {
    bottom = (
      <>
        <PrimaryButton label="입금 받았어요" onPress={() => requestActions.confirmPayment(r.id)} /* TODO: API */ />
        <TextButton label="홈으로" onPress={() => router.replace('/')} />
      </>
    );
  } else {
    bottom = <PrimaryButton label="홈으로" onPress={() => router.replace('/')} />;
  }

  return (
    <TradeLayout status={r.status} title={title} subtitle={subtitle} bottom={bottom}>
      <TradeSummaryCard
        menuType={r.menuType}
        title={menuTitle}
        subtitle={`${requester} · 요청자`}
        priceLabel={r.actualFoodPrice ? '실제 음식값' : '예상 음식값'}
        price={r.actualFoodPrice ?? r.estimatedFoodPrice}
        rewardLabel="보상"
        reward={r.reward}
      />

      {/* S-32 실제 음식값 입력 (픽업 전에만) */}
      {r.status === '수락' && (
        <TextField
          label="실제 음식값 (영수증 금액)"
          placeholder={`예: ${withComma(r.estimatedFoodPrice)}`}
          keyboardType="number-pad"
          value={priceInput !== null ? withComma(priceInput) : ''}
          onChangeText={(text) => setPriceInput(onlyNumber(text))}
          suffix="원"
          helper="영수증은 음식과 함께 전달해 주세요"
          error={priceError}
        />
      )}

      {r.status === '전달 완료' && !r.foodSettled && (
        <Text style={styles.info}>{requester} 님이 앱 밖에서 직접 송금해요.</Text>
      )}

      <TradeDetails request={r} showAccount={false} />

      <DevSimulator actions={devActions} />

      {/* 픽업 전 취소 요청 (S-33) */}
      <ConfirmModal
        visible={modal === 'cancelRequest'}
        title="취소를 요청할까요?"
        message={'상대가 동의하면 거래가 취소돼요.\n이미 음식을 샀다면 음식값은\n서로 이야기해 주세요.'}
        confirmLabel="취소 요청"
        cancelLabel="닫기"
        onConfirm={() => {
          setModal(null);
          // TODO: API 19 - POST /cancellation
          requestActions.requestCancel(r.id);
        }}
        onCancel={() => setModal(null)}
      />

      {/* 픽업 후 취소 불가 */}
      <ConfirmModal
        visible={modal === 'noCancel'}
        title="지금은 취소할 수 없어요"
        message={'음식을 산 뒤에는 취소할 수 없어요.\n문제가 있다면 신고해 주세요.'}
        confirmLabel="신고하기"
        cancelLabel="닫기"
        onConfirm={() => {
          setModal(null);
          router.push({ pathname: '/report/[id]', params: { id: r.id } });
        }}
        onCancel={() => setModal(null)}
      />

      {/* S-33b 상대(요청자)가 취소를 요청함 → 꼭 답해야 하는 팝업 */}
      <ConfirmModal
        visible={r.status === '수락' && r.cancelRequestedBy === 'other'}
        title={`${requester} 님이\n취소를 요청했어요`}
        message={'동의하면 거래가 취소되고\n보상은 지급되지 않아요.\n이미 음식을 샀다면 음식값은\n서로 이야기해 주세요.'}
        confirmLabel="동의"
        cancelLabel="거절"
        dismissable={false}
        onConfirm={() => requestActions.answerCancel(r.id, true)} // TODO: API 20 agree=true
        onCancel={() => requestActions.answerCancel(r.id, false)} // TODO: API 20 agree=false
      />
    </TradeLayout>
  );
}

const styles = StyleSheet.create({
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
