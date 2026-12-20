import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '../../api/auth';
import { requestApi } from '../../api/requests';

import TextField from '../../components/common/TextField';
import RequestStepLayout from '../../components/request/RequestStepLayout';
import { colors, fontSize, radius, spacing } from '../../constants/theme';

// API 명세의 신고 사유 Enum
const REASONS = [
  { value: 'NO_SHOW', label: '약속 장소에 오지 않았어요' },
  { value: 'WRONG_OR_MISSING_FOOD', label: '음식이 없어졌거나 잘못 왔어요' },
  { value: 'FOOD_PAYMENT_NOT_SENT', label: '음식값을 송금하지 않았어요' },
  { value: 'INAPPROPRIATE_REQUEST', label: '부적절한 요청이에요' },
  { value: 'OTHER', label: '기타' },
] as const;
type Reason = (typeof REASONS)[number]['value'];

// S-34 신고하기 (SAFE-01)
export default function ReportScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [reason, setReason] = useState<Reason | null>(null);
  const [detail, setDetail] = useState('');
  const [sending, setSending] = useState(false);

  // 명세: 기타는 자세한 내용 필수
  const needDetail = reason === 'OTHER';
  const canSubmit = !!reason && (!needDetail || detail.trim() !== '') && !sending;

  const submit = async () => {
    if (!reason || !id) return;
    setSending(true);
    try {
      // 같은 거래는 한 번만 신고할 수 있어요 (두 번째는 서버 메시지)
      await requestApi.report(id, reason, detail.trim() || undefined);
      router.replace({ pathname: '/report/done', params: { id } });
    } catch (e) {
      Alert.alert('신고하지 못했어요', errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <RequestStepLayout
      headerTitle="신고하기"
      title="어떤 문제가 있었나요?"
      buttonLabel="신고하기"
      buttonDisabled={!canSubmit}
      onPressButton={submit}
      footerNote={'신고 내용은 운영진이 확인해요.\n신고가 여러 번 쌓이면 이용이 제한될 수 있어요.'}
    >
      {/* 사유 하나 고르기 (라디오) */}
      <View style={styles.list}>
        {REASONS.map((opt) => {
          const active = reason === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => setReason(opt.value)}
              style={[styles.option, active && styles.optionActive]}
            >
              <View style={[styles.radio, active && styles.radioActive]}>
                {active && <View style={styles.radioDot} />}
              </View>
              <Text style={styles.optionText}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <TextField
        label={needDetail ? '자세한 내용 (필수)' : '자세한 내용 (선택)'}
        placeholder="예: 09:00에 강의실 앞에서 20분 기다렸어요"
        value={detail}
        onChangeText={setDetail}
        multiline
        style={styles.detailInput}
      />
    </RequestStepLayout>
  );
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginTop: -spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  optionActive: {
    backgroundColor: colors.primarySoft,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  optionText: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  detailInput: {
    height: undefined,
    minHeight: 52,
    paddingVertical: spacing.md,
  },
});
