import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../../constants/theme';
import { ACCOUNT_MIN_LEN, BANKS, onlyDigits, PayoutAccount } from '../../store/accountStore';
import Chip from './Chip';
import TextField from './TextField';

type Props = {
  value: PayoutAccount;
  onChange: (next: PayoutAccount) => void;
};

// 은행 고르기 + 계좌번호 입력 (S-12 수락 팝업, 설정 > 정산 계좌 공통)
export default function AccountForm({ value, onChange }: Props) {
  const tooShort = value.number.length > 0 && value.number.length < ACCOUNT_MIN_LEN;

  return (
    <View style={styles.wrap}>
      <View style={styles.section}>
        <Text style={styles.label}>은행</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {BANKS.map((bank) => (
            <Chip
              key={bank}
              label={bank}
              active={value.bank === bank}
              onPress={() => onChange({ ...value, bank })}
            />
          ))}
        </ScrollView>
      </View>

      <TextField
        label="계좌번호"
        placeholder="숫자만 입력해 주세요"
        keyboardType="number-pad"
        value={value.number}
        onChangeText={(t) => onChange({ ...value, number: onlyDigits(t) })}
        error={tooShort ? `계좌번호를 끝까지 입력해 주세요 (${ACCOUNT_MIN_LEN}자리 이상)` : null}
        helper="요청자에게만 보이고, 음식값을 송금받을 때만 쓰여요."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  chips: {
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
});
