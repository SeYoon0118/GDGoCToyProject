import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { authApi, errorMessage } from '../../../api/auth';
import AuthLayout from '../../../components/auth/AuthLayout';
import CodeInput from '../../../components/auth/CodeInput';
import { colors, fontSize } from '../../../constants/theme';

const LIMIT_SEC = 5 * 60; // 인증코드 유효시간 5분

const mmss = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

// S-06 회원가입 · 인증코드 (AUTH-02) + S-06e 코드 틀림
export default function SignupCodeScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(LIMIT_SEC);
  const [wrong, setWrong] = useState<string | null>(null); // 오류 문구
  const [loading, setLoading] = useState(false);

  // 1초마다 남은 시간 줄이기
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const expired = left <= 0;

  const resend = async () => {
    setCode('');
    setWrong(null);
    try {
      await authApi.sendCode(email ?? '');
      setLeft(LIMIT_SEC);
    } catch (e) {
      setWrong(errorMessage(e));
    }
  };

  // 목데이터 모드에서는 000000만 '틀림'으로 처리
  const verify = async () => {
    setLoading(true);
    try {
      const verificationToken = await authApi.verifyCode(email ?? '', code);
      router.push({ pathname: '/signup/profile', params: { email, verificationToken } });
    } catch (e) {
      setWrong(errorMessage(e, '인증코드가 맞지 않아요'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      headerTitle="회원가입"
      stepLabel="2 / 3"
      title={'메일로 받은 인증코드\n6자리를 입력해 주세요'}
      description={email}
      buttonLabel="확인"
      buttonDisabled={code.length < 6 || expired || loading}
      onPressButton={verify}
    >
      <CodeInput
        value={code}
        onChange={(c) => {
          setCode(c);
          setWrong(null);
        }}
        error={!!wrong}
      />

      <View style={styles.row}>
        <Text style={[styles.timer, (expired || wrong) && styles.error]}>
          {wrong
            ? wrong
            : expired
              ? '시간이 지났어요. 코드를 다시 받아 주세요'
              : `남은 시간 ${mmss(left)}`}
        </Text>
        <Pressable onPress={resend} hitSlop={8}>
          <Text style={styles.resend}>코드 다시 받기</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -8,
  },
  timer: {
    fontSize: fontSize.sub,
    color: colors.primary,
    fontWeight: '600',
  },
  error: {
    color: '#F04452',
  },
  resend: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
});
