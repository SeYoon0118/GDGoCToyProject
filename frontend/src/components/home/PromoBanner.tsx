import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';

type Props = {
  campusLabel: string;
  count: number; // 이 캠퍼스의 요청 수
};

// S-10 연보라 배너
export default function PromoBanner({ campusLabel, count }: Props) {
  return (
    <View style={styles.banner}>
      <View style={styles.textBox}>
        <Text style={styles.title}>가는 길에 들러 주고{'\n'}포인트 받아 가세요</Text>
        <Text style={styles.sub}>
          지금 {campusLabel} 요청 {count}개
        </Text>
      </View>
      {/* TODO: 피그마 Illust/* 코인 일러스트로 바꾸기 (assets/images 에 넣고 <Image> 사용) */}
      <Text style={styles.illust}>🪙</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  textBox: {
    flex: 1,
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.h2 + 1,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 26,
  },
  sub: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  illust: {
    fontSize: 48,
  },
});
