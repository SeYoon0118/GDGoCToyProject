// 로그인·회원가입·계정 설정 (서버 모드 / 목데이터 모드 한곳에서)
// 화면에서는 이 함수만 부르고, 실패하면 catch 해서 e.message 를 보여 주면 돼요.
//   try { await authApi.login(email, pw) } catch (e) { setError(errorMessage(e)) }

import { authActions } from '../store/authStore';
import { serverSync } from '../store/requestStore';
import { Campus } from '../types/request';
import { ApiError } from './client';
import { USE_MOCK } from './config';
import { api } from './endpoints';
import { UserDto } from './types';

const toAuthUser = (u: Pick<UserDto, 'email' | 'nickname' | 'defaultCampus'>) => ({
  email: u.email,
  nickname: u.nickname,
  campus: u.defaultCampus,
});

// 오류 → 화면에 보여 줄 한국어 문구 (서버 메시지가 있으면 그대로)
export const errorMessage = (e: unknown, fallback = '잠시 후 다시 시도해 주세요.') =>
  e instanceof ApiError || e instanceof Error ? e.message || fallback : fallback;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const authApi = {
  // S-05 인증코드 메일 보내기 (API 1)
  async sendCode(email: string) {
    if (USE_MOCK) return wait(300);
    await api.sendEmailCode(email);
  },

  // S-06 인증코드 확인 (API 2) → 회원가입에 쓸 토큰
  async verifyCode(email: string, code: string): Promise<string> {
    if (USE_MOCK) {
      await wait(300);
      if (code === '000000') throw new Error('인증코드가 맞지 않아요'); // 테스트용 '틀림'
      return 'mock-token';
    }
    const res = await api.verifyEmailCode(email, code);
    if (!res.verified || !res.verificationToken) throw new Error('인증코드가 맞지 않아요');
    return res.verificationToken;
  },

  // S-07 회원가입 (API 3) → 바로 로그인
  async signup(p: {
    email: string;
    password: string;
    nickname: string;
    campus: Campus;
    verificationToken: string;
  }) {
    if (USE_MOCK) {
      authActions.signup({ email: p.email, nickname: p.nickname, campus: p.campus });
      return;
    }
    const res = await api.signup({
      email: p.email,
      password: p.password,
      nickname: p.nickname,
      defaultCampus: p.campus,
      verificationToken: p.verificationToken,
    });
    serverSync.clear();
    authActions.setSession(res.accessToken, toAuthUser(res));
  },

  // S-03 로그인 (API 4)
  async login(email: string, password: string) {
    const e = email.trim().toLowerCase();
    if (USE_MOCK) {
      authActions.login(e);
      return;
    }
    const res = await api.login(e, password);
    serverSync.clear(); // 다른 계정 데이터가 남지 않게
    authActions.setSession(res.accessToken, toAuthUser(res.user));
  },

  // S-43a 닉네임 변경 (API 6)
  async changeNickname(nickname: string) {
    if (!USE_MOCK) await api.changeNickname(nickname);
    authActions.updateUser({ nickname });
  },

  // 캠퍼스 변경 (API 7)
  async changeCampus(campus: Campus) {
    if (!USE_MOCK) await api.changeCampus(campus);
    authActions.updateUser({ campus });
  },

  // S-43b 비밀번호 변경 (API 8) — 성공하면 다시 로그인해야 해요 (백엔드 요청)
  async changePassword(current: string, next: string) {
    if (!USE_MOCK) await api.changePassword(current, next);
  },
};
