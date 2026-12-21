import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '../../../api/auth';
import { requestApi } from '../../../api/requests';
import ConfirmModal from '../../../components/common/ConfirmModal';
import RequestStepLayout from '../../../components/request/RequestStepLayout';
import { colors, fontSize, radius, spacing } from '../../../constants/theme';
import { MOCK_USER } from '../../../mocks/user';
import { useAuth } from '../../../store/authStore';
import { usePoints } from '../../../store/requestStore';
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
  const { available } = usePoints();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // 앞 단계를 다 거치고 왔다면 항상 값이 있음 (혹시 모를 경우 대비)
  if (!draft.menuType || !draft.building || !draft.arriveAt || draft.estimatedFoodPrice === null) {
    return null;
  }

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      // 성공하면 서버가 보상 포인트를 예약(홀드)해요
      const id = await requestApi.create({
      campus: user?.campus ?? MOCK_USER.campus,
      requesterNickname: user?.nickname ?? MOCK_USER.nickname,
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
    } catch (e) {
      setSubmitError(errorMessage(e)); // 예: 포인트 부족, 정산 안 끝난 거래, 지난 시간
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RequestStepLayout
      headerTitle="요청 확인"
      title="이대로 요청할까요?"
      buttonLabel={submitting ? '등록하는 중…' : `${withComma(draft.reward)}P로 요청하기`}
      buttonDisabled={submitting}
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
      <ConfirmModal
        visible={!!submitError}
        title="등록하지 못했어요"
        message={submitError ?? ''}
        confirmLabel="확인"
        hideCancel
        onConfirm={() => setSubmitError(null)}
        onCancel={() => setSubmitError(null)}
      />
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
