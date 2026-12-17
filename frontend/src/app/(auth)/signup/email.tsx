import { useRouter } from 'expo-router';
import { useState } from 'react';

import AuthLayout from '../../../components/auth/AuthLayout';
import TextField from '../../../components/common/TextField';
import { isSchoolEmail, SCHOOL_DOMAIN } from '../../../store/authStore';

// S-05 회원가입 · 학교 이메일 (AUTH-02) + S-05e 학교 메일 아님
// TODO: S-05a 약관 동의 화면 (디자인 나오면 이 화면 앞에 추가)
export default function SignupEmailScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');

  const valid = isSchoolEmail(email);
  // '@'까지 입력했는데 학교 도메인이 아니면 오류
  const error = email.includes('@') && !valid ? '학교 메일이 아니에요. 학교 이메일로 입력해 주세요' : null;

  return (
    <AuthLayout
      headerTitle="회원가입"
      stepLabel="1 / 3"
      title="학교 이메일을 입력해 주세요"
      description={'재학생만 가입할 수 있어요.\n학교 메일로 인증코드를 보내드려요.'}
      buttonLabel="인증코드 받기"
      buttonDisabled={!valid}
      onPressButton={() => {
        // TODO: API - 인증코드 메일 발송 (이미 가입한 이메일이면 안내)
        router.push({ pathname: '/signup/code', params: { email: email.trim().toLowerCase() } });
      }}
    >
      <TextField
        label="학교 이메일"
        placeholder={`예: student${SCHOOL_DOMAIN}`}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoFocus
        helper="학교 도메인 메일만 사용할 수 있어요"
        error={error}
      />
    </AuthLayout>
  );
}
