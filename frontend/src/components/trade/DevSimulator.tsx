import { Pressable, StyleSheet, Text, View } from 'react-native';
import { USE_MOCK } from '../../api/config';
import { SHOW_DEV_SIMULATOR } from '../../constants/dev';
import { fontSize, radius, spacing } from '../../constants/theme';

type Action = { label: string; onPress: () => void };

// 테스트용: 백엔드 없이 상대방 행동을 흉내 내는 버튼 묶음
// constants/dev.ts 의 SHOW_DEV_SIMULATOR 가 false 면 아무것도 안 보여요.
export default function DevSimulator({ actions }: { actions: Action[] }) {
  // 서버 모드에서는 진짜 상대가 버튼을 누르니까 테스트 버튼을 숨겨요
  if (!SHOW_DEV_SIMULATOR || !USE_MOCK || actions.length === 0) return null;

  return (
    <View style={styles.box}>
      <Text style={styles.title}>🧪 테스트용 · 상대방 행동</Text>
      <View style={styles.row}>
        {actions.map((a) => (
          <Pressable key={a.label} onPress={a.onPress} style={styles.button}>
            <Text style={styles.buttonText}>{a.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#F2A900',
    backgroundColor: '#FFF9E6',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.caption,
    color: '#8A6100',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  button: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: '#F2C94C',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  buttonText: {
    fontSize: fontSize.sub,
    color: '#5C4100',
    fontWeight: '600',
  },
});
