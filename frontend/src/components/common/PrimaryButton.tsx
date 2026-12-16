import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, fontSize, radius } from '../../constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'gray'; // gray = 팝업의 '취소' 같은 회색 버튼
  style?: ViewStyle;
};

// 보라색 큰 버튼 (수락하기, 다음, 등록하기 등 공통)
export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  style,
}: Props) {
  const isGray = variant === 'gray';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        isGray && styles.gray,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text style={[styles.text, isGray && styles.grayText, disabled && styles.disabledText]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gray: {
    backgroundColor: colors.bgGray,
  },
  disabled: {
    backgroundColor: colors.chip,
  },
  pressed: {
    opacity: 0.85,
  },
  text: {
    color: '#FFFFFF',
    fontSize: fontSize.body + 1,
    fontWeight: '700',
  },
  grayText: {
    color: colors.text,
  },
  disabledText: {
    color: colors.textMuted,
  },
});
