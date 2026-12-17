import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
        <Text style={styles.text}>거래를 찾을 수 없어요</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: fontSize.body, color: colors.textMuted },
});
