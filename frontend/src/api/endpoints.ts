// API 명세서의 25개 API를 함수로 하나씩 (번호 = 명세서 번호)
// 화면이나 스토어에서는 이 함수만 부르면 돼요. 예: await api.login(email, pw)

import { Campus } from '../types/request';
import { request } from './client';
import { AI_TIMEOUT_MS } from './config';
import {
  AuthResponse,
  BalanceResponse,
  BuildingDto,
  CancellationStatus,
  CreateRequestBody,
  CreateRequestResponse,
  ParseRequestResponse,
  PointHistoryDto,
  PointType,
  ReportReason,
  RequestDto,
  Role,
  ServerStatus,
  SignupResponse,
  StatusResponse,
  UserDto,
} from './types';

export const api = {
  // ── 2. 인증 ──
  /** 1. 이메일 인증번호 발송 */
  sendEmailCode: (email: string) =>
    request<null>('POST', '/api/auth/email/send', { body: { email }, auth: false }),

  /** 2. 이메일 인증번호 확인 (성공하면 회원가입에 쓸 verificationToken) */
  verifyEmailCode: (email: string, verificationCode: string) =>
    request<{ verified: boolean; verificationToken: string }>('POST', '/api/auth/email/verify', {
      body: { email, verificationCode },
      auth: false,
    }),

  /** 3. 회원가입 (성공하면 토큰까지 받아요) */
  signup: (body: {
    email: string;
    password: string;
    nickname: string;
    defaultCampus: Campus;
    verificationToken: string;
  }) =>
    request<SignupResponse>('POST', '/api/auth/signup', { body, auth: false }),

  /** 4. 로그인 */
  login: (email: string, password: string) =>
    request<AuthResponse>('POST', '/api/auth/login', { body: { email, password }, auth: false }),

  // ── 3. 사용자·캠퍼스 ──
  /** 5. 내 정보 */
  me: () => request<UserDto>('GET', '/api/users/me'),

  /** 6. 닉네임 변경 */
  changeNickname: (nickname: string) =>
    request<{ nickname: string }>('PATCH', '/api/users/me/nickname', { body: { nickname } }),

  /** 7. 캠퍼스 변경 (요청 필드: defaultCampus 확정) */
  changeCampus: (campus: Campus) =>
    request<{ campus: Campus }>('PATCH', '/api/users/me/campus', { body: { defaultCampus: campus } }),

  /** 8. 비밀번호 변경 */
  changePassword: (currentPassword: string, newPassword: string) =>
    request<null>('PATCH', '/api/users/me/password', { body: { currentPassword, newPassword } }),

  /** 9. 캠퍼스 건물 목록 */
  buildings: (campus: Campus) =>
    request<{ buildings: BuildingDto[] }>('GET', `/api/campuses/${encodeURIComponent(campus)}/buildings`, {
      auth: false,
    }),

  // ── 4. 요청 조회·등록 ──
  /** 10. 요청 목록 (홈) — 내 요청은 서버가 빼고 줘요 */
  requests: (campus: Campus, buildingId?: number) =>
    request<{ requests: RequestDto[] }>('GET', '/api/requests', { query: { campus, buildingId } }),

  /** 11. 요청 상세 */
  requestDetail: (requestId: string | number) =>
    request<RequestDto>('GET', `/api/requests/${requestId}`),

  /** 12. 요청 등록 */
  createRequest: (body: CreateRequestBody) =>
    request<CreateRequestResponse>('POST', '/api/requests', { body }),

  // ── 5. 거래 진행 ──
  /** 13. 수락 (계좌번호 필수) */
  accept: (requestId: string | number, courierAccountNumber: string) =>
    request<{ requestId: number; status: ServerStatus }>('POST', `/api/requests/${requestId}/accept`, {
      body: { courierAccountNumber },
    }),

  /** 14. 픽업 완료 + 실제 음식값 */
  pickup: (requestId: string | number, actualFoodPrice: number) =>
    request<{ requestId: number; actualFoodPrice: number; status: ServerStatus }>(
      'PATCH',
      `/api/requests/${requestId}/pickup`,
      { body: { actualFoodPrice } },
    ),

  /** 15. 도착 알림 */
  arrive: (requestId: string | number) =>
    request<{ requestId: number; status: ServerStatus; deliveryRequestedAt: string; autoCompleteAt: string }>(
      'PATCH',
      `/api/requests/${requestId}/arrival`,
    ),

  /** 16. 거래 상태 (진행 화면 5초 폴링) */
  status: (requestId: string | number) =>
    request<StatusResponse>('GET', `/api/requests/${requestId}/status`),

  /** 17. 수령 확인 → 거래 완료 + 보상 지급 */
  receive: (requestId: string | number) =>
    request<{ requestId: number; status: ServerStatus; completedAt: string; rewardPointsPaid: number }>(
      'PATCH',
      `/api/requests/${requestId}/receipt`,
    ),

  /** 18. 음식값 입금 확인 (배달원) */
  confirmPayment: (requestId: string | number) =>
    request<{ requestId: number; paymentStatus: string }>(
      'PATCH',
      `/api/requests/${requestId}/food-payment/confirm`,
    ),

  // ── 6. 취소 ──
  /** 19. 취소 (수락 전: 바로 취소 / 수락 후: 상대 동의 요청) */
  cancel: (requestId: string | number, reason?: string) =>
    request<{ requestId: number; status: ServerStatus; cancellationStatus: CancellationStatus }>(
      'POST',
      `/api/requests/${requestId}/cancellation`,
      { body: { reason } },
    ),

  /** 20. 취소 동의/거절 */
  answerCancel: (requestId: string | number, agree: boolean) =>
    request<{ requestId: number; status: ServerStatus; cancellationStatus: CancellationStatus }>(
      'PATCH',
      `/api/requests/${requestId}/cancellation`,
      { body: { agree } },
    ),

  // ── 7. 내 거래·포인트 ──
  /** 21. 내 거래 목록 */
  myRequests: (role: Role, view: 'ACTIVE' | 'HISTORY') =>
    request<{ requests: RequestDto[] }>('GET', '/api/requests/my', { query: { role, view } }),

  /** 22. 포인트 잔액 */
  balance: () => request<BalanceResponse>('GET', '/api/points/balance'),

  /** 23. 포인트 내역 */
  pointHistory: (page = 0, size = 50, type?: PointType) =>
    request<{ histories: PointHistoryDto[] }>('GET', '/api/points/history', { query: { page, size, type } }),

  // ── 8. 신고 ──
  /** 24. 신고 */
  report: (requestId: string | number, reason: ReportReason, detail?: string) =>
    request<{ reportId: number; status: string }>('POST', '/api/reports', {
      body: { requestId: Number(requestId), reason, detail },
    }),

  // ── 9. AI ──
  /** 25. AI 요청글 분석 (최대 30초 걸릴 수 있어서 시간 제한 40초) */
  parseRequest: (text: string, campus: Campus) =>
    request<ParseRequestResponse>('POST', '/api/ai/parse-request', {
      body: { text, campus },
      timeoutMs: AI_TIMEOUT_MS,
    }),
};
