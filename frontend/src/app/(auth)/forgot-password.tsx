import { useRouter } from 'expo-router';
import { useState } from 'react';

import AuthLayout from '../../components/auth/AuthLayout';
import ConfirmModal from '../../components/common/ConfirmModal';
import TextField from '../../components/common/TextField';
import { isSchoolEmail, SCHOOL_DOMAIN } from '../../store/authStore';

// S-04 비밀번호 찾기 (AUTH-04)
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sentOpen, setSentOpen] = useState(false);

  const valid = isSchoolEmail(email);
  const error = email.includes('@') && !valid ? `학교 이메일(${SCHOOL_DOMAIN})만 사용할 수 있어요` : null;

  return (
    <AuthLayout
      headerTitle="비밀번호 찾기"
      title={'가입한 학교 이메일로\n재설정 링크를 보내드려요'}
      buttonLabel="재설정 메일 보내기"
      buttonDisabled={!valid}
      onPressButton={() => {
        // TODO: API - 비밀번호 재설정 메일 발송
        setSentOpen(true);
      }}
    >
      <TextField
        label="학교 이메일"
        placeholder={`예: student${SCHOOL_DOMAIN}`}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        helper="메일이 안 오면 스팸함도 확인해 주세요"
        error={error}
      />

      <ConfirmModal
        visible={sentOpen}
        title="메일을 보냈어요"
        message={`${email.trim()}\n메일함에서 링크를 눌러 새 비밀번호를 설정해 주세요.`}
        confirmLabel="로그인으로"
        hideCancel
        onConfirm={() => {
          setSentOpen(false);
          router.back();
        }}
        onCancel={() => setSentOpen(false)}
      />
    </AuthLayout>
  );
}
