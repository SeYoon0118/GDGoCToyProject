import { useRouter } from 'expo-router';
import { useState } from 'react';

import ConfirmModal from '../../components/common/ConfirmModal';
import TextField from '../../components/common/TextField';
import RequestStepLayout from '../../components/request/RequestStepLayout';
import { isValidPassword, PASSWORD_RULE } from '../../utils/validation';

// S-43b 비밀번호 변경 — 디자인 나오기 전 임시 레이아웃
export default function PasswordScreen() {
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [doneOpen, setDoneOpen] = useState(false);

  const nextError = next !== '' && !isValidPassword(next) ? `${PASSWORD_RULE}으로 정해 주세요` : null;
  const confirmError = confirm !== '' && confirm !== next ? '새 비밀번호가 서로 달라요' : null;
  const canSave = current !== '' && isValidPassword(next) && confirm === next && next !== current;

  return (
    <RequestStepLayout
      headerTitle="비밀번호 변경"
      title={'새 비밀번호를\n정해 주세요'}
      buttonLabel="변경하기"
      buttonDisabled={!canSave}
      onPressButton={() => {
        // TODO: API 8 - api.changePassword(current, next) (현재 비밀번호 틀리면 서버 메시지 표시)
        setDoneOpen(true);
      }}
    >
      <TextField
        label="현재 비밀번호"
        value={current}
        onChangeText={setCurrent}
        secureTextEntry
        autoCapitalize="none"
      />
      <TextField
        label="새 비밀번호"
        value={next}
        onChangeText={setNext}
        secureTextEntry
        autoCapitalize="none"
        helper={PASSWORD_RULE}
        error={nextError}
      />
      <TextField
        label="새 비밀번호 확인"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoCapitalize="none"
        error={confirmError}
      />

      <ConfirmModal
        visible={doneOpen}
        title="비밀번호를 바꿨어요"
        message="다음 로그인부터 새 비밀번호를 써 주세요."
        confirmLabel="확인"
        hideCancel
        onConfirm={() => {
          setDoneOpen(false);
          router.back();
        }}
        onCancel={() => setDoneOpen(false)}
      />
    </RequestStepLayout>
  );
}
