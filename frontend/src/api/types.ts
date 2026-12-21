// 서버가 주고받는 데이터 모양 (API 명세서 기준)
// 물음표(?)가 붙은 필드는 명세에 없지만 하늬님께 추가를 요청한 것이에요.
// 서버에서 이름이 확정되면 여기만 고치면 돼요.

import { Campus } from '../types/request';

export type ServerStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'PICKED_UP'
  | 'DELIVERY_REQUESTED'
  | 'COMPLETED'
  | 'CANCELED';

export type PaymentStatus = 'NOT_STARTED' | 'PENDING' | 'COMPLETED';
export type CancellationStatus = 'NONE' | 'REQUESTED' | 'AGREED';
export type Role = 'REQUESTER' | 'COURIER';

// 요청 추가: 메뉴 종류
export type MenuCategory = 'COFFEE' | 'MEAL' | 'SNACK' | 'ETC';

// ── 인증 ──
export type UserDto = {
  userId: number;
  email: string;
  nickname: string;
  defaultCampus: Campus;
  availablePoints: number;
  reservedPoints?: number; // /users/me 에만 있음
};

export type AuthResponse = {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: UserDto;
};

// 회원가입 응답은 user 로 감싸지 않고 풀어서 와요
export type SignupResponse = UserDto & {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
};

// ── 캠퍼스 건물 ──
export type BuildingDto = {
  buildingId: number;
  buildingName: string;
};

// ── 배달 요청 ──
// API 10 목록 / API 11 상세 / API 21 내 거래 공통으로 쓰는 모양
export type RequestDto = {
  requestId: number;
  requestTitle?: string;
  menuName?: string;
  storeName?: string;
  requestMemo?: string | null;
  foodPrice?: number; // 예상 음식값
  actualFoodPrice?: number | null;
  deliveryCampus?: Campus;
  deliveryBuilding?: string | null;
  deliveryCustomPlace?: string | null;
  deliveryDetail?: string | null;
  desiredArrivalAt: string;
  acceptDeadline?: string;
  rewardPoints: number;
  status: ServerStatus;
  paymentStatus?: PaymentStatus;
  cancellationStatus?: CancellationStatus | null;
  requesterNickname?: string;
  deliveryRequestedAt?: string | null;
  // ── 추가 요청한 필드 ──
  menuCategory?: MenuCategory;
  myRole?: Role; // 상세: 내가 요청자인지 배달자인지
  role?: Role; // 내 거래 목록 응답에 있는 이름
  courierNickname?: string | null;
  courierAccountNumber?: string | null; // 요청자에게, 거래 중에만
  cancellationRequestedBy?: Role | null;
  counterpartNickname?: string | null; // 내 거래 목록: 상대 닉네임
};

export type CreateRequestBody = {
  requestTitle: string;
  menuName: string;
  storeName: string;
  requestMemo?: string;
  foodPrice: number;
  deliveryCampus: Campus;
  deliveryBuildingId: number | null;
  deliveryCustomPlace: string | null;
  deliveryDetail?: string;
  desiredArrivalAt: string;
  rewardPoints: number;
  menuCategory?: MenuCategory; // 추가 요청
};

export type CreateRequestResponse = {
  requestId: number;
  status: ServerStatus;
  rewardPoints: number;
  acceptDeadline: string;
  availablePoints: number;
  reservedPoints: number;
};

export type StatusResponse = {
  requestId: number;
  status: ServerStatus;
  paymentStatus: PaymentStatus;
  cancellationStatus: CancellationStatus | null;
  completedAt: string | null;
  serverTime: string;
};

// ── 포인트 ──
export type PointType = 'SIGNUP_BONUS' | 'HOLD' | 'REWARD' | 'REFUND';

export type PointHistoryDto = {
  pointId: number;
  requestId: number | null;
  type: PointType;
  amount: number;
  createdAt: string;
  menuName?: string; // 추가 요청
};

export type BalanceResponse = {
  availablePoints: number;
  reservedPoints: number;
};

// ── 신고 ──
export type ReportReason =
  | 'NO_SHOW'
  | 'WRONG_OR_MISSING_FOOD'
  | 'FOOD_PAYMENT_NOT_SENT'
  | 'INAPPROPRIATE_REQUEST'
  | 'OTHER';

// ── AI 요청글 분석 ──
export type ParseRequestResponse = {
  status: 'ok' | 'fallback';
  category: string | null; // 예: "음료"
  items: { name: string; qty: number | null; options: string[] }[];
  store: string | null;
  place: { building: string | null; building_raw: string | null; room: string | null } | null;
  arrival_time: string | null;
  missing: string[];
  warnings: string[];
};
