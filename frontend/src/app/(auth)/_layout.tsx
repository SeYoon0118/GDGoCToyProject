import { Stack } from 'expo-router';

// 로그인 전 화면 묶음의 첫 화면은 항상 온보딩(S-02)
// 온보딩을 이미 봤다면 온보딩 화면이 알아서 로그인(S-03)으로 보내요.
export const unstable_settings = {
  initialRouteName: 'onboarding',
};

export default function AuthGroupLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}