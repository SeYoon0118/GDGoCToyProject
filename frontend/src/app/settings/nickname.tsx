import { useRouter } from 'expo-router';
import { useState } from 'react';

import { authApi, errorMessage } from '../../api/auth';
import TextField from '../../components/common/TextField';
import RequestStepLayout from '../../components/request/RequestStepLayout';
import { MOCK_USER } from '../../mocks/user';
import { useAuth } from '../../store/authStore';
import { isValidNickname, NICKNAME_RULE } from '../../utils/validation';

// S-43a 닉네임 변경 (MY-03) — 디자인 나오기 전 임시 레이아웃
export default function NicknameScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const current = user?.nickname ?? MOCK_USER.nickname;
  const [nickname, setNickname] = useState(current);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const nick = nickname.trim();
  const error = nick !== '' && !isValidNickname(nick) ? `${NICKNAME_RULE}만 쓸 수 있어요` : serverError;
  const canSave = isValidNickname(nick) && nick !== current && !loading;

  return (
    <RequestStepLayout
      headerTitle="닉네임 변경"
      title="새 닉네임을 정해 주세요"
      buttonLabel="변경하기"
      buttonDisabled={!canSave}
      onPressButton={async () => {
        setLoading(true);
        try {
          await authApi.changeNickname(nick); // 중복이면 서버 메시지가 오류로 보여요
          router.back();
        } catch (e) {
          setServerError(errorMessage(e));
        } finally {
          setLoading(false);
        }
      }}
    >
      <TextField
        label="닉네임"
        value={nickname}
        onChangeText={(t) => {
          setNickname(t);
          setServerError(null);
        }}
        maxLength={10}
        autoFocus
        helper={NICKNAME_RULE}
        error={error}
      />
    </RequestStepLayout>
  );
}
