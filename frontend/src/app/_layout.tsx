import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import SplashView from '../components/auth/SplashView';
import { useAuth } from '../store/authStore';

// 앱 전체 틀
// - 처음 1.2초는 S-01 스플래시
// - 앱을 켤 때 첫 화면은 app/index.tsx 가 정해요
// - 로그인·가입·로그아웃으로 상태가 바뀌면 여기서 바로 홈/로그인으로 이동해요
export default function RootLayout() {
  const router = useRouter();
  const { loaded, loggedIn } = useAuth();
  const [splashDone, setSplashDone] = useState(false);
  const ready = loaded && splashDone;
  const prevLoggedIn = useRef<boolean | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  // 로그인 상태가 바뀌면 이동 (앱을 처음 켤 때는 index.tsx 가 처리하니 건너뜀)
  useEffect(() => {
    if (!ready) return;
    if (prevLoggedIn.current === null) {
      prevLoggedIn.current = loggedIn;
      return;
    }
    if (prevLoggedIn.current === loggedIn) return;
    prevLoggedIn.current = loggedIn;
    router.replace(loggedIn ? '/home' : '/login');
  }, [ready, loggedIn, router]);

  if (!ready) return <SplashView />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />

      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="request/[id]" />
        <Stack.Screen name="request/new" />
        <Stack.Screen name="trade/[id]" />
        <Stack.Screen name="history" />
        <Stack.Screen name="points" />
        <Stack.Screen name="report/[id]" />
        <Stack.Screen name="report/done" />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="settings/nickname" />
        <Stack.Screen name="settings/password" />
        <Stack.Screen name="settings/account" />
      </Stack.Protected>
    </Stack>
  );
}
