import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Chip from '../../../components/common/Chip';
import TextField from '../../../components/common/TextField';
import RequestStepLayout from '../../../components/request/RequestStepLayout';
import { colors, fontSize, spacing } from '../../../constants/theme';
import { MOCK_USER } from '../../../mocks/user';
import { useRequestDraft } from '../../../store/RequestDraftContext';

// 정책: 보상 최소 300P, 100P 단위 / 예상 음식값 필수, 최대 20,000원
const MIN_REWARD = 300;
const REWARD_UNIT = 100;
const MAX_FOOD_PRICE = 20000;
const REWARD_CHIPS = [300, 500, 700];

// 숫자만 남기기 ("2,000원" → 2000)
const onlyNumber = (text: string) => {
  const n = parseInt(text.replace(/[^0-9]/g, ''), 10);
  return Number.isNaN(n) ? null : n;
};
const withComma = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// S-20c 요청 작성 ③ 보상 (REQ-07) + S-20c-1 포인트 부족 + S-20c-2 직접 입력
export default function RequestRewardScreen() {
  const router = useRouter();
  const { draft, update } = useRequestDraft();
  const available = MOCK_USER.points.available;

  // 지금 값이 추천 칩 중 하나가 아니면 '직접 입력' 상태로 시작
  const [custom, setCustom] = useState(!REWARD_CHIPS.includes(draft.reward));
  const [customText, setCustomText] = useState(custom ? String(draft.reward) : '');

  // 보상 오류 (S-20c-1 포함)
  const rewardError =
    draft.reward < MIN_REWARD
      ? `보상은 ${MIN_REWARD}P부터 정할 수 있어요`
      : draft.reward % REWARD_UNIT !== 0
        ? `보상은 ${REWARD_UNIT}P 단위로 정할 수 있어요`
        : draft.reward > available
          ? '쓸 수 있는 포인트보다 많아요'
          : null;

  // 음식값 오류
  const price = draft.estimatedFoodPrice;
  const priceError =
    price !== null && price > MAX_FOOD_PRICE
      ? `음식값은 최대 ${withComma(MAX_FOOD_PRICE)}원까지 요청할 수 있어요`
      : null;

  const canNext = !rewardError && price !== null && price > 0 && !priceError;

  const selectChip = (amount: number) => {
    setCustom(false);
    update({ reward: amount });
  };

  const changeCustom = (text: string) => {
    setCustomText(text);
    update({ reward: onlyNumber(text) ?? 0 });
  };

  return (
    <RequestStepLayout
      step={3}
      title="보상을 정해 주세요"
      buttonLabel="다음"
      buttonDisabled={!canNext}
      onPressButton={() => router.push('/request/new/confirm')}
    >
      {/* 큰 보상 금액 */}
      <View style={styles.amountBox}>
        <Text style={styles.amount}>{withComma(draft.reward)}P</Text>
        <Text style={[styles.hint, rewardError ? styles.error : null]}>
          {rewardError ?? '비슷한 거리·시간대 요청은 보통 400~600P예요'}
        </Text>
      </View>

      <View style={styles.chips}>
        {REWARD_CHIPS.map((amount) => (
          <Chip
            key={amount}
            label={`${amount}P`}
            active={!custom && draft.reward === amount}
            onPress={() => selectChip(amount)}
          />
        ))}
        <Chip label="직접 입력" active={custom} onPress={() => setCustom(true)} />
      </View>

      {custom && (
        <TextField
          placeholder={`${MIN_REWARD} 이상, ${REWARD_UNIT}P 단위`}
          keyboardType="number-pad"
          value={customText}
          onChangeText={changeCustom}
          suffix="P"
          autoFocus
        />
      )}

      <TextField
        label="예상 음식값"
        placeholder="예: 2,000"
        keyboardType="number-pad"
        value={price !== null ? withComma(price) : ''}
        onChangeText={(text) => update({ estimatedFoodPrice: onlyNumber(text) })}
        suffix="원"
        helper="전달받은 뒤 앱 밖에서 직접 송금해요"
        error={priceError}
      />

      <View style={styles.pointRow}>
        <Text style={styles.pointLabel}>쓸 수 있는 포인트</Text>
        <Text style={styles.pointValue}>{withComma(available)}P</Text>
      </View>
    </RequestStepLayout>
  );
}

const styles = StyleSheet.create({
  amountBox: {
    gap: spacing.xs,
  },
  amount: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
  },
  hint: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  error: {
    color: '#F04452',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: -spacing.sm,
  },
  pointRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pointLabel: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  pointValue: {
    fontSize: fontSize.body,
    color: colors.text,
    fontWeight: '600',
  },
});
