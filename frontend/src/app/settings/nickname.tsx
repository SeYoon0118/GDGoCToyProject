import { useRouter } from 'expo-router';
import { useState } from 'react';

import TextField from '../../components/common/TextField';
import RequestStepLayout from '../../components/request/RequestStepLayout';
import { MOCK_USER } from '../../mocks/user';
import { authActions, useAuth } from '../../store/authStore';
import { isValidNickname, NICKNAME_RULE } from '../../utils/validation';

// S-43a 닉네임 변경 (MY-03) — 디자인 나오기 전 임시 레이아웃
export default function NicknameScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const current = user?.nickname ?? MOCK_USER.nickname;
  const [nickname, setNickname] = useState(current);

  const nick = nickname.trim();
  const error = nick !== '' && !isValidNickname(nick) ? `${NICKNAME_RULE}만 쓸 수 있어요` : null;
  const canSave = isValidNickname(nick) && nick !== current;

  return (
    <RequestStepLayout
      headerTitle="닉네임 변경"
      title="새 닉네임을 정해 주세요"
      buttonLabel="변경하기"
      buttonDisabled={!canSave}
      onPressButton={() => {
        // TODO: API 6 - api.changeNickname(nick) (중복이면 서버 오류 메시지 표시)
        authActions.updateUser({ nickname: nick });
        router.back();
      }}
    >
      <TextField
        label="닉네임"
        value={nickname}
        onChangeText={setNickname}
        maxLength={10}
        autoFocus
        helper={NICKNAME_RULE}
        error={error}
      />
    </RequestStepLayout>
  );
}
