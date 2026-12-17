import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize } from '../../constants/theme';

// 꽃잎 4장 로고 (TODO: 피그마 Logo Mark 이미지로 바꾸기)
export function LogoMark({ size = 64 }: { size?: number }) {
  const petal = size * 0.46;
  const gap = size - petal * 2;
  const base = { width: petal, height: petal };
  // ↖↘ 방향 잎 (왼쪽 위, 오른쪽 아래)
  const leafA = { borderTopRightRadius: petal, borderBottomLeftRadius: petal };
  // ↗↙ 방향 잎 (오른쪽 위, 왼쪽 아래)
  const leafB = { borderTopLeftRadius: petal, borderBottomRightRadius: petal };

  return (
    <View style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap', gap }}>
      <View style={[base, leafA, { backgroundColor: colors.primary }]} />
      <View style={[base, leafB, { backgroundColor: '#EDEDED' }]} />
      <View style={[base, leafB, { backgroundColor: '#EDEDED' }]} />
      <View style={[base, leafA, { backgroundColor: '#EDEDED' }]} />
    </View>
  );
}

// S-01 스플래시
export default function SplashView() {
  return (
    <View style={styles.wrap}>
      <LogoMark size={64} />
      <Text style={styles.title}>오는길에</Text>
      <Text style={styles.sub}>오는 길에, 내 것도</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#2A2A2C',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  title: {
    marginTop: 12,
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sub: {
    fontSize: fontSize.sub,
    color: 'rgba(255,255,255,0.6)',
  },
});
