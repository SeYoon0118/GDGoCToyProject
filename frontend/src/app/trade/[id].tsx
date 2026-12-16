import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../../components/common/ScreenHeader';
import { colors } from '../../constants/theme';

// S-32 진행 상세 · 배달자 픽업 전 (임시 화면) — 수락 후 이동 확인용
export default function TradeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <SafeAreaView style={styles.safe}>
      {/* 수락 후에는 요청 상세로 돌아가지 않고 홈으로 */}
      <ScreenHeader title="진행 상세" onBack={() => router.replace('/')} />
      <View style={styles.center}>
        <Text>S-32 픽업 전 (id: {id})</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
