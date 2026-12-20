import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';

type Props = TextInputProps & {
  label?: string;
  suffix?: string; // 입력칸 오른쪽 단위 (예: 원, P)
  helper?: string; // 아래 회색 안내 문구
  error?: string | null; // 아래 빨간 오류 문구 (helper 대신 표시)
  highlight?: boolean; // 보라 테두리 (AI가 채운 칸 등 확인이 필요한 칸)
};

// 라벨 + 회색 입력칸 (메뉴, 구매처, 메모, 음식값 등 공통)
export default function TextField({ label, suffix, helper, error, highlight, style, ...inputProps }: Props) {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, highlight ? styles.boxHighlight : null, error ? styles.boxError : null]}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={[styles.input, style]}
          {...inputProps}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  boxHighlight: {
    borderColor: colors.primary,
  },
  boxError: {
    borderColor: '#F04452',
  },
  input: {
    flex: 1,
    height: 52,
    fontSize: fontSize.body + 1,
    color: colors.text,
  },
  suffix: {
    fontSize: fontSize.body + 1,
    color: colors.text,
  },
  helper: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
  },
  error: {
    fontSize: fontSize.caption,
    color: '#F04452',
  },
});
