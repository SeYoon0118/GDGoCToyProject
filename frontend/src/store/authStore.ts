import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Campus } from '../types/request';

// 로그인 상태 저장소
// - 앱을 껐다 켜도 로그인·온보딩 여부가 남도록 폰에 저장해요 (AUTH-04 자동 로그인)
// - 화면에서 읽기: const { loggedIn, user } = useAuth();
// - 바꾸기: authActions.login(...) 등
// - 서버 모드: 로그인·가입 API가 준 토큰을 setSession 으로 저장 (api/client.ts 가 꺼내 씀)
// - 목데이터 모드: login / signup 이 토큰 없이 바로 로그인 처리

export const SCHOOL_DOMAIN = '@sungshin.ac.kr'; // TODO: 학교 이메일 도메인 최종 확정 (시트 확인)

export const isSchoolEmail = (email: string) => {
  const e = email.trim().toLowerCase();
  return e.endsWith(SCHOOL_DOMAIN) && e.length > SCHOOL_DOMAIN.length;
};

export type AuthUser = {
  email: string;
  nickname: string;
  campus: Campus;
};

type AuthState = {
  loaded: boolean; // 폰에서 저장값 불러오기 끝났는지
  loggedIn: boolean;
  onboarded: boolean; // 온보딩(S-02)을 본 적 있는지
  user: AuthUser | null;
  accessToken: string | null; // 서버 로그인 토큰 (JWT, 24시간)
};

const STORAGE_KEY = 'ogil-auth';

let state: AuthState = { loaded: false, loggedIn: false, onboarded: false, user: null, accessToken: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getSnapshot = () => state;

// 앱 시작 시 저장값 불러오기
async function load() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...state, ...JSON.parse(raw) };
  } catch {
    // 불러오기 실패하면 로그아웃 상태로 시작
  }
  state = { ...state, loaded: true };
  emit();
}
load();

function update(changes: Partial<AuthState>) {
  state = { ...state, ...changes };
  const { loaded, ...toSave } = state;
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave)).catch(() => {});
  emit();
}

export function useAuth() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

// 화면 밖(API 호출 함수)에서 토큰 꺼내기
export const getAccessToken = () => state.accessToken;

export const authActions = {
  completeOnboarding() {
    update({ onboarded: true });
  },

  // S-03 로그인 (지금은 학교 이메일이면 통과)
  login(email: string) {
    const e = email.trim().toLowerCase();
    const user =
      state.user && state.user.email === e
        ? state.user // 이 폰에서 가입했던 계정이면 그 정보 그대로
        : { email: e, nickname: e.split('@')[0], campus: '수정' as Campus };
    update({ loggedIn: true, onboarded: true, user });
  },

  // S-07 가입 완료 → 바로 로그인
  signup(user: AuthUser) {
    update({ loggedIn: true, onboarded: true, user: { ...user, email: user.email.trim().toLowerCase() } });
  },

  // 서버 로그인·가입 성공 후: 토큰 + 사용자 정보 저장
  setSession(accessToken: string, user: AuthUser) {
    update({ loggedIn: true, onboarded: true, accessToken, user });
  },

  // 서버에서 받은 내 정보로 갱신 (닉네임·캠퍼스 변경 후 등)
  updateUser(changes: Partial<AuthUser>) {
    if (!state.user) return;
    update({ user: { ...state.user, ...changes } });
  },

  // 명세: 로그아웃은 서버 호출 없이 토큰만 삭제
  logout() {
    update({ loggedIn: false, accessToken: null });
  },
};
