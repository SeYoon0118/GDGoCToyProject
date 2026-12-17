import { Redirect } from 'expo-router';
import { useAuth } from '../store/authStore';

// 앱 주소 '/' = 길 안내만 하는 화면 (화면에 보이는 건 없어요)
// - 로그인됨 → 홈
// - 온보딩을 본 적 있음 → 로그인 (S-03)
// - 처음 실행 → 온보딩 (S-02)
// 로그인·로그아웃·홈으로 가기(router.replace('/'))도 모두 여기를 거쳐요.
export default function Index() {
  const { loggedIn, onboarded } = useAuth();

  if (loggedIn) return <Redirect href="/home" />;
  return <Redirect href={onboarded ? '/login' : '/onboarding'} />;
}
