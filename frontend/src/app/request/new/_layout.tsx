import { Stack } from 'expo-router';
import { RequestDraftProvider } from '../../../store/RequestDraftContext';

// 요청 작성 흐름(①→②→③→확인→완료) 전체를 RequestDraftProvider로 감싸서
// 이 안의 화면들이 같은 입력값을 공유하게 해요.
// 이 흐름을 빠져나가면 입력값도 자동으로 사라져요.
export default function NewRequestLayout() {
  return (
    <RequestDraftProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </RequestDraftProvider>
  );
}
