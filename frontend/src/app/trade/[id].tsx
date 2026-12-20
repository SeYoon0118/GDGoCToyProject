import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { requestApi } from '../../api/requests';
import { STATUS_POLL_MS } from '../../api/config';
import ScreenHeader from '../../components/common/ScreenHeader';
import CompleteView from '../../components/trade/CompleteView';
import CourierView from '../../components/trade/CourierView';
import RequesterView from '../../components/trade/RequesterView';
import { colors, fontSize } from '../../constants/theme';
import { useRequest } from '../../store/requestStore';

// 진행 상세: 내가 요청자면 S-31 계열, 배달자면 S-32 계열 화면을 보여 줘요.
export default function TradeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = useRequest(id);
  const [loading, setLoading] = useState(true);

  // 서버 모드: 들어오자마자 한 번, 그다음 5초마다 상태 확인 (상대가 누른 버튼 반영)
  // 거래가 끝나면(취소, 또는 완료+정산) 멈춰요
  useEffect(() => {
    if (!id) return;
    let stopped = false;
    let lastKey: string | null = '';
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        lastKey = await requestApi.poll(id, lastKey);
      } catch {
        // 잠깐 끊겨도 다음 차례에 다시 시도
      }
      setLoading(false);
      if (!stopped && lastKey !== null) timer = setTimeout(tick, STATUS_POLL_MS);
    };
    requestApi
      .loadDetail(id)
      .catch(() => {})
      .finally(tick);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [id]);

  // 전달 완료 → S-35 / S-35b 거래 완료 화면
  if (request?.status === '전달 완료' && (request.isMine || request.isMyDelivery)) {
    return <CompleteView request={request} role={request.isMine ? 'request' : 'delivery'} />;
  }
  if (request?.isMine) return <RequesterView request={request} />;
  if (request?.isMyDelivery) return <CourierView request={request} />;

  // 없는 거래이거나, 내가 참여하지 않은 거래
  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="진행 상황" />
      <View style={styles.center}>
        <Text style={styles.text}>{loading ? '불러오는 중…' : '거래를 찾을 수 없어요'}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: fontSize.body, color: colors.textMuted },
});
