import { useState } from 'react';

import { authApi, errorMessage } from '../../api/auth';
import ConfirmModal from '../../components/common/ConfirmModal';
import TextField from '../../components/common/TextField';
import RequestStepLayout from '../../components/request/RequestStepLayout';
import { authActions } from '../../store/authStore';
import { isValidPassword, PASSWORD_RULE } from '../../utils/validation';

// S-43b 비밀번호 변경 — 디자인 나오기 전 임시 레이아웃
export default function PasswordScreen() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [doneOpen, setDoneOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const nextError = next !== '' && !isValidPassword(next) ? `${PASSWORD_RULE}으로 정해 주세요` : null;
  const confirmError = confirm !== '' && confirm !== next ? '새 비밀번호가 서로 달라요' : null;
  const canSave =
    current !== '' && isValidPassword(next) && confirm === next && next !== current && !loading;

  return (
    <RequestStepLayout
      headerTitle="비밀번호 변경"
      title={'새 비밀번호를\n정해 주세요'}
      buttonLabel="변경하기"
      buttonDisabled={!canSave}
      onPressButton={async () => {
        setLoading(true);
        try {
          await authApi.changePassword(current, next);
          setDoneOpen(true);
        } catch (e) {
          setServerError(errorMessage(e)); // 예: 현재 비밀번호가 틀림
        } finally {
          setLoading(false);
        }
      }}
    >
      <TextField
        label="현재 비밀번호"
        value={current}
        onChangeText={(t) => {
          setCurrent(t);
          setServerError(null);
        }}
        secureTextEntry
        autoCapitalize="none"
        error={serverError}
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
        message="새 비밀번호로 다시 로그인해 주세요."
        confirmLabel="확인"
        hideCancel
        dismissable={false}
        onConfirm={() => {
          setDoneOpen(false);
          authActions.logout(); // 백엔드 요청: 비밀번호 변경 후 다시 로그인 (자동으로 로그인 화면으로)
        }}
        onCancel={() => {}}
      />
    </RequestStepLayout>
  );
}
