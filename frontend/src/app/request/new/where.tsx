import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Chip from '../../../components/common/Chip';
import PlaceSheet from '../../../components/request/PlaceSheet';
import RequestStepLayout from '../../../components/request/RequestStepLayout';
import { colors, fontSize, radius, spacing } from '../../../constants/theme';
import { campusLabel } from '../../../data/campus';
import { MOCK_USER } from '../../../mocks/user';
import { useAuth } from '../../../store/authStore';
import { TimeOption, useRequestDraft } from '../../../store/RequestDraftContext';
import { formatClock, formatDayClock } from '../../../utils/format';
import { arriveAfter, calcDeadline, checkArriveTime } from '../../../utils/requestTime';

const TIME_CHIPS: { value: TimeOption; label: string; minutes?: number }[] = [
  { value: '20', label: '20분 뒤', minutes: 20 },
  { value: '30', label: '30분 뒤', minutes: 30 },
  { value: '60', label: '1시간 뒤', minutes: 60 },
  { value: 'custom', label: '직접 선택' },
];

// S-20b 요청 작성 ② 어디로·언제 (REQ-01, REQ-02, REQ-07) + S-21 장소 시트 + S-20b-1 시간 직접 선택
export default function RequestWhereScreen() {
  const router = useRouter();
  const { draft, update } = useRequestDraft();
  const { user } = useAuth();
  const campus = user?.campus ?? MOCK_USER.campus; // 가입 때 고른 캠퍼스

  const [placeOpen, setPlaceOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const place = draft.building ? `${draft.building} ${draft.placeDetail}` : null;
  // 20분 뒤·30분 뒤·1시간 뒤 칩은 항상 '지금 기준'이라 검사하지 않고,
  // 직접 선택한 시간만 너무 이르거나 지났는지 검사해요.
  const timeError =
    draft.timeOption === 'custom' && draft.arriveAt ? checkArriveTime(draft.arriveAt) : null;
  const canNext = !!draft.building && !!draft.arriveAt && !timeError;

  const selectTime = (opt: (typeof TIME_CHIPS)[number]) => {
    if (opt.minutes) {
      update({ timeOption: opt.value, arriveAt: arriveAfter(opt.minutes) });
    } else {
      setPickerOpen(true); // 직접 선택 → 시간 선택창
    }
  };

  // S-20b-1 시간 직접 선택 결과
  const onPickTime = (event: DateTimePickerEvent, date?: Date) => {
    setPickerOpen(false);
    if (event.type !== 'set' || !date) return; // 취소
    const picked = new Date();
    picked.setHours(date.getHours(), date.getMinutes(), 0, 0); // 오늘 날짜 + 고른 시각
    update({ timeOption: 'custom', arriveAt: picked.toISOString() });
  };

  return (
    <RequestStepLayout
      step={2}
      title={'어디로, 언제까지\n가져다줄까요?'}
      buttonLabel="다음"
      buttonDisabled={!canNext}
      onPressButton={() => router.push('/request/new/reward')}
    >
      <View style={styles.campusRow}>
        <View style={styles.campusTag}>
          <Text style={styles.campusTagText}>{campusLabel(campus)}</Text>
        </View>
        <Text style={styles.muted}>안에서만 지정할 수 있어요</Text>
      </View>

      {/* 전달 장소: 누르면 S-21 시트 */}
      <View style={styles.section}>
        <Text style={styles.label}>전달 장소</Text>
        <Pressable
          style={[styles.field, draft.aiFilled.includes('building') && styles.fieldAi]}
          onPress={() => setPlaceOpen(true)}
        >
          <Text style={place ? styles.fieldText : styles.placeholder}>
            {place ?? '건물과 강의실을 골라 주세요'}
          </Text>
        </Pressable>
      </View>

      {/* 도착 시간 칩 */}
      <View style={styles.section}>
        <Text style={styles.label}>도착 시간</Text>
        <View style={styles.chips}>
          {TIME_CHIPS.map((opt) => (
            <Chip
              key={opt.value}
              label={opt.label}
              active={draft.timeOption === opt.value}
              onPress={() => selectTime(opt)}
            />
          ))}
        </View>
      </View>

      {/* 도착·마감 안내 박스 */}
      {draft.arriveAt && (
        <View
          style={[
            styles.infoBox,
            draft.aiFilled.includes('arriveAt') && styles.fieldAi,
            timeError ? styles.infoBoxError : null,
          ]}
        >
          <Text style={styles.infoTitle}>{formatDayClock(draft.arriveAt, Date.now())} 도착</Text>
          <Text style={[styles.infoText, timeError ? styles.errorText : null]}>
            {timeError ??
              `${formatClock(calcDeadline(draft.arriveAt))}까지 수락하는 사람이 없으면\n자동으로 취소돼요.`}
          </Text>
        </View>
      )}

      {pickerOpen && (
        <DateTimePicker
          value={draft.arriveAt ? new Date(draft.arriveAt) : new Date()}
          mode="time"
          is24Hour
          onChange={onPickTime}
        />
      )}

      <PlaceSheet
        visible={placeOpen}
        campus={campus}
        initialBuilding={draft.building}
        initialDetail={draft.placeDetail}
        onDone={(building, placeDetail) => {
          update({ building, placeDetail });
          setPlaceOpen(false);
        }}
        onClose={() => setPlaceOpen(false)}
      />
    </RequestStepLayout>
  );
}

const styles = StyleSheet.create({
  campusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: -spacing.sm,
  },
  campusTag: {
    backgroundColor: colors.bgGray,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  campusTagText: {
    fontSize: fontSize.caption,
    color: colors.textSub,
    fontWeight: '600',
  },
  muted: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
  },
  section: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  field: {
    height: 52,
    justifyContent: 'center',
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
  },
  fieldAi: {
    borderWidth: 1,
    borderColor: colors.primary,
  },
  fieldText: {
    fontSize: fontSize.body + 1,
    color: colors.text,
  },
  placeholder: {
    fontSize: fontSize.body + 1,
    color: colors.textMuted,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  infoBox: {
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  infoBoxError: {
    backgroundColor: '#FFF0F1',
  },
  infoTitle: {
    fontSize: fontSize.body + 1,
    fontWeight: '700',
    color: colors.text,
  },
  infoText: {
    fontSize: fontSize.sub,
    color: colors.textSub,
    lineHeight: 20,
  },
  errorText: {
    color: '#F04452',
  },
});
