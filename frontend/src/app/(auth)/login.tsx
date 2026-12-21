import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import AuthLayout from '../../components/auth/AuthLayout';
import TextField from '../../components/common/TextField';
import { colors, fontSize } from '../../constants/theme';
import { authApi, errorMessage } from '../../api/auth';
import { isSchoolEmail, SCHOOL_DOMAIN } from '../../store/authStore';

// S-03 로그인 (AUTH-04)
export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false); // 로그인을 한 번 눌러야 오류 표시
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const emailError =
    submitted && !isSchoolEmail(email) ? `학교 이메일(${SCHOOL_DOMAIN})로 로그인해 주세요` : null;
  const canSubmit = email.trim() !== '' && password !== '' && !loading;

  const submit = async () => {
    setSubmitted(true);
    setServerError(null);
    if (!isSchoolEmail(email)) return;
    setLoading(true);
    try {
      await authApi.login(email, password); // 성공하면 자동으로 홈으로 이동해요
    } catch (e) {
      setServerError(errorMessage(e)); // 예: 이메일 또는 비밀번호가 일치하지 않습니다
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={'학교 이메일로\n로그인해 주세요'}
      buttonLabel={loading ? '로그인 중…' : '로그인'}
      buttonDisabled={!canSubmit}
      onPressButton={submit}
      secondaryLabel="회원가입"
      onPressSecondary={() => router.push('/signup/email')}
    >
      <TextField
        label="학교 이메일"
        placeholder={`예: student${SCHOOL_DOMAIN}`}
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setServerError(null);
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={emailError}
      />
      <TextField
        label="비밀번호"
        placeholder="비밀번호"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          setServerError(null);
        }}
        secureTextEntry
        autoCapitalize="none"
        error={serverError}
      />
      <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8}>
        <Text style={styles.link}>비밀번호를 잊었어요</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  link: {
    fontSize: fontSize.sub + 1,
    color: colors.textSub,
    marginTop: -8,
  },
});
