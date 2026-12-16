import { StyleSheet, Text, View } from 'react-native';
import { fontSize, radius, spacing } from '../../constants/theme';
import { RequestStatus } from '../../types/request';

// 상태별 뱃지 색 (TODO: 피그마 색상값으로 맞추기)
const BADGE: Record<RequestStatus, { bg: string; fg: string }> = {
  '요청됨': { bg: '#E4EEFF', fg: '#2F6BFF' },
  '수락': { bg: '#F4E3FC', fg: '#B000FF' },
  '픽업 중': { bg: '#FFF1DD', fg: '#E07B00' },
  '전달 완료': { bg: '#E3F6EA', fg: '#1E9E57' },
  '취소됨': { bg: '#EEF0F3', fg: '#8B9099' },
};

// 거래 상태 뱃지 (요청 상세, 내 거래 목록 등 공통)
export default function StatusBadge({ status }: { status: RequestStatus }) {
  const { bg, fg } = BADGE[status];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: fg }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  text: {
    fontSize: fontSize.caption,
    fontWeight: '700',
  },
});
