import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import RequestStepLayout from '../../../components/request/RequestStepLayout';
import { colors, fontSize, radius, spacing } from '../../../constants/theme';
import { MOCK_USER } from '../../../mocks/user';
import { requestActions } from '../../../store/requestStore';
import { useRequestDraft } from '../../../store/RequestDraftContext';
import { formatDayClock, formatWon } from '../../../utils/format';
import { calcDeadline } from '../../../utils/requestTime';

const withComma = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// 표 한 줄: 왼쪽 회색 이름 + 오른쪽 값
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

// S-22 요청 확인 (REQ-03)
export default function RequestConfirmScreen() {
  const router = useRouter();
  const { draft } = useRequestDraft();
  const now = Date.now();
  const available = MOCK_USER.points.available;

  // 앞 단계를 다 거치고 왔다면 항상 값이 있음 (혹시 모를 경우 대비)
  if (!draft.menuType || !draft.building || !draft.arriveAt || draft.estimatedFoodPrice === null) {
    return null;
  }

  const submit = () => {
    // TODO: 백엔드 연결 후 POST /requests 호출 (성공하면 보상 포인트가 예약(홀드)됨)
    //  - 실패 → "등록하지 못했어요. 다시 시도해 주세요" 토스트
    const id = requestActions.add({
      campus: MOCK_USER.campus,
      menuType: draft.menuType!,
      menu: draft.menu.trim(),
      store: draft.store.trim(),
      building: draft.building!,
      place: draft.placeDetail,
      memo: draft.memo,
      arriveAt: draft.arriveAt!,
      deadlineAt: calcDeadline(draft.arriveAt!),
      reward: draft.reward,
      estimatedFoodPrice: draft.estimatedFoodPrice!,
    });
    router.replace({ pathname: '/request/new/done', params: { id } });
  };

  return (
    <RequestStepLayout
      headerTitle="요청 확인"
      title="이대로 요청할까요?"
      buttonLabel={`${withComma(draft.reward)}P로 요청하기`}
      onPressButton={submit}
      secondaryLabel="수정하기"
      onPressSecondary={() => router.back()} // ③ 보상 단계로 (거기서 더 뒤로 가면 ①②)
      footerNote="수락 전에 취소하면 맡겨둔 포인트가 바로 돌아와요."
    >
      {/* 입력 내용 요약 */}
      <View style={styles.summary}>
        <SummaryRow label="메뉴" value={draft.menu} />
        <SummaryRow label="구매처" value={draft.store} />
        <SummaryRow label="전달 장소" value={`${draft.building} ${draft.placeDetail}`} />
        <SummaryRow label="희망 도착" value={formatDayClock(draft.arriveAt, now)} />
        <SummaryRow label="수락 마감" value={formatDayClock(calcDeadline(draft.arriveAt), now)} />
        <SummaryRow label="예상 음식값" value={formatWon(draft.estimatedFoodPrice)} />
        {draft.memo.trim() ? <SummaryRow label="메모" value={draft.memo.trim()} /> : null}
      </View>

      {/* 포인트 예약 */}
      <View style={styles.pointBox}>
        <View style={styles.pointRow}>
          <Text style={styles.pointLabel}>맡겨둘 보상</Text>
          <Text style={styles.reward}>{withComma(draft.reward)}P</Text>
        </View>
        <View style={styles.pointRow}>
          <Text style={styles.pointLabel}>요청 후 쓸 수 있는 포인트</Text>
          <Text style={styles.pointValue}>
            {withComma(available)}P → {withComma(available - draft.reward)}P
          </Text>
        </View>
      </View>
    </RequestStepLayout>
  );
}

const styles = StyleSheet.create({
  summary: {
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md + 2,
  },
  row: {
    flexDirection: 'row',
  },
  rowLabel: {
    width: 96,
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  rowValue: {
    flex: 1,
    fontSize: fontSize.body,
    color: colors.text,
    fontWeight: '500',
  },
  pointBox: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    marginTop: -spacing.sm,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pointLabel: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  reward: {
    fontSize: fontSize.h2 + 1,
    fontWeight: '800',
    color: colors.primary,
  },
  pointValue: {
    fontSize: fontSize.body,
    color: colors.text,
    fontWeight: '600',
  },
});
