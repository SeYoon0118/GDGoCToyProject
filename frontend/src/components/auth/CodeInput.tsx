import { useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';

type Props = {
  value: string;
  onChange: (code: string) => void;
  length?: number;
  error?: boolean;
};

// S-06 인증코드 6칸 입력
// 실제로는 보이지 않는 입력칸 하나에 입력받고, 그 글자를 6개 네모에 나눠 보여 줘요.
export default function CodeInput({ value, onChange, length = 6, error }: Props) {
  const inputRef = useRef<TextInput>(null);
  const focusIndex = Math.min(value.length, length - 1);

  return (
    <Pressable onPress={() => inputRef.current?.focus()}>
      <View style={styles.row}>
        {Array.from({ length }, (_, i) => {
          const active = i === focusIndex && value.length < length;
          return (
            <View
              key={i}
              style={[styles.box, active && styles.boxActive, error && styles.boxError]}
            >
              <Text style={styles.digit}>{value[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/[^0-9]/g, '').slice(0, length))}
        keyboardType="number-pad"
        maxLength={length}
        autoFocus
        textContentType="oneTimeCode" // 문자로 온 인증번호 자동 채우기 (지원 기기)
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  box: {
    flex: 1,
    aspectRatio: 0.85,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  boxError: {
    borderColor: '#F04452',
  },
  digit: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
  },
  hidden: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
});
