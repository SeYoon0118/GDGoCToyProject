// 서버 데이터 ⇄ 앱 데이터 변환
// 화면들은 지금처럼 DeliveryRequest 모양만 알면 되고,
// 서버 필드 이름이 바뀌어도 이 파일만 고치면 돼요.

import { PointLog } from '../mocks/pointLogs';
import { DeliveryRequest, MenuType, RequestStatus } from '../types/request';
import {
  MenuCategory,
  ParseRequestResponse,
  PointHistoryDto,
  RequestDto,
  Role,
  ServerStatus,
} from './types';

// ── 상태 ──
// 서버는 '도착 알림'도 상태(DELIVERY_REQUESTED)로 두지만,
// 앱은 '픽업 중' + arrivedAt 으로 표현해요.
const STATUS_MAP: Record<ServerStatus, RequestStatus> = {
  REQUESTED: '요청됨',
  ACCEPTED: '수락',
  PICKED_UP: '픽업 중',
  DELIVERY_REQUESTED: '픽업 중',
  COMPLETED: '전달 완료',
  CANCELED: '취소됨',
};

// ── 메뉴 종류 ──
const CATEGORY_TO_MENU: Record<MenuCategory, MenuType> = {
  COFFEE: 'coffee',
  MEAL: 'meal',
  SNACK: 'snack',
  ETC: 'etc',
};
export const MENU_TO_CATEGORY: Record<MenuType, MenuCategory> = {
  coffee: 'COFFEE',
  meal: 'MEAL',
  snack: 'SNACK',
  etc: 'ETC',
};

// 서버 요청 1건 → 앱 요청 1건
// role: 목록 응답에 역할이 없을 때 밖에서 알려 줄 수 있어요 (예: 홈 목록은 항상 남의 요청)
export function toDeliveryRequest(dto: RequestDto, roleHint?: Role): DeliveryRequest {
  const role = dto.myRole ?? dto.role ?? roleHint;
  const arrived = dto.status === 'DELIVERY_REQUESTED';

  return {
    id: String(dto.requestId),
    campus: dto.deliveryCampus ?? '수정',
    menuType: dto.menuCategory ? CATEGORY_TO_MENU[dto.menuCategory] : 'etc',
    menu: dto.menuName ?? dto.requestTitle ?? '',
    store: dto.storeName ?? '',
    building: dto.deliveryBuilding ?? dto.deliveryCustomPlace ?? '',
    place: dto.deliveryDetail ?? '',
    arriveAt: dto.desiredArrivalAt,
    // 마감이 안 오면 명세대로 도착 15분 전으로 계산
    deadlineAt:
      dto.acceptDeadline ??
      new Date(new Date(dto.desiredArrivalAt).getTime() - 15 * 60_000).toISOString(),
    reward: dto.rewardPoints,
    estimatedFoodPrice: dto.foodPrice ?? 0,
    status: STATUS_MAP[dto.status],
    isMine: role === 'REQUESTER',
    isMyDelivery: role === 'COURIER',
    // 내 거래 목록은 상대 닉네임(counterpartNickname)만 줘요 → 내 역할 반대편 칸에 넣기
    requesterNickname:
      dto.requesterNickname ?? (role === 'COURIER' ? (dto.counterpartNickname ?? '') : ''),
    memo: dto.requestMemo ?? undefined,
    courierNickname:
      dto.courierNickname ?? (role === 'REQUESTER' ? (dto.counterpartNickname ?? undefined) : undefined),
    courierAccount: dto.courierAccountNumber ?? undefined,
    actualFoodPrice: dto.actualFoodPrice ?? undefined,
    arrivedAt: arrived ? (dto.deliveryRequestedAt ?? new Date().toISOString()) : undefined,
    foodSettled: dto.paymentStatus === 'COMPLETED',
    cancelRequestedBy:
      dto.cancellationStatus === 'REQUESTED' && dto.cancellationRequestedBy && role
        ? dto.cancellationRequestedBy === role
          ? 'me'
          : 'other'
        : undefined,
  };
}

// 거래 상태 조회(API 16) 결과만으로 기존 요청을 갱신
export function applyStatus(
  r: DeliveryRequest,
  s: { status: ServerStatus; paymentStatus?: string },
): DeliveryRequest {
  const arrived = s.status === 'DELIVERY_REQUESTED';
  return {
    ...r,
    status: STATUS_MAP[s.status],
    arrivedAt: arrived ? (r.arrivedAt ?? new Date().toISOString()) : r.arrivedAt,
    foodSettled: s.paymentStatus === 'COMPLETED',
  };
}

// 화면을 다시 그려야 할 만큼 바뀌었는지 (상세를 다시 불러올지 판단용)
export const statusKey = (s: { status: ServerStatus; paymentStatus?: string; cancellationStatus?: string | null }) =>
  `${s.status}/${s.paymentStatus ?? ''}/${s.cancellationStatus ?? ''}`;

// ── 요청 등록 제목 ──
// 작성 화면에 제목 칸이 없어서 메뉴로 자동 생성
export const makeRequestTitle = (menu: string) => `${menu.trim()} 부탁해요`.slice(0, 50);

// ── 포인트 내역 ──
// 부호 규칙: HOLD -, 나머지 +
const POINT_TITLE: Record<PointHistoryDto['type'], string> = {
  SIGNUP_BONUS: '가입 축하 포인트',
  HOLD: '요청 포인트 맡김',
  REWARD: '배달 보상',
  REFUND: '맡긴 포인트 돌려받음',
};

export function toPointLog(dto: PointHistoryDto): PointLog {
  const sign = dto.type === 'HOLD' ? -1 : 1;
  return {
    id: String(dto.pointId),
    at: dto.createdAt,
    title: POINT_TITLE[dto.type],
    desc: dto.menuName ?? (dto.type === 'SIGNUP_BONUS' ? '오는길에에 오신 걸 환영해요' : ''),
    amount: sign * Math.abs(dto.amount),
    counted: true,
  };
}

// ── AI 요청글 분석 → 요청 작성 칸 채우기 ──
function categoryToMenuType(category: string | null): MenuType | null {
  if (!category) return null;
  if (/커피|음료|카페|coffee|drink/i.test(category)) return 'coffee';
  if (/식사|밥|음식|도시락|meal/i.test(category)) return 'meal';
  if (/간식|편의점|과자|snack/i.test(category)) return 'snack';
  return 'etc';
}

export type ParsedDraft = {
  ok: boolean; // false 면 '직접 입력해 주세요' 안내
  reason?: string; // 실패 원인 (터미널 로그·확인용)
  menuType?: MenuType;
  menu?: string;
  memo?: string; // 옵션 (휘핑 많이 등)
  store?: string;
  building?: string; // 건물 목록에 있는 이름일 때만
  placeDetail?: string;
  arriveAt?: string;
  buildingRaw?: string; // AI가 문장에서 읽은 건물 이름 (목록에 없을 때 안내용)
  missing: string[];
  warnings: string[];
};

export function toParsedDraft(res: ParseRequestResponse, knownBuildings: string[]): ParsedDraft {
  if (res.status !== 'ok')
    return { ok: false, reason: `AI가 fallback 응답 (${res.status})`, missing: res.missing ?? [], warnings: res.warnings ?? [] };

  const isDrink = categoryToMenuType(res.category) === 'coffee';
  const menu = res.items
    .map((it) => {
      // 옵션(휘핑 많이, 샷 추가 등)은 메뉴가 아니라 메모 칸으로 보내요 (아래 memo)
      const qty = it.qty ? ` ${it.qty}${isDrink ? '잔' : '개'}` : '';
      return `${it.name}${qty}`;
    })
    .join(', ');

  const building = res.place?.building ?? undefined;

  return {
    ok: true,
    menuType: categoryToMenuType(res.category) ?? undefined,
    menu: menu || undefined,
    // 여러 메뉴면 "아메리카노: 샷 추가 / 라떼: 시럽 빼고", 하나면 옵션만
    memo:
      res.items
        .filter((it) => it.options?.length)
        .map((it) => (res.items.length > 1 ? `${it.name}: ${it.options.join(', ')}` : it.options.join(', ')))
        .join(' / ') || undefined,
    store: res.store ?? undefined,
    // AI가 찾은 건물이 목록에 있을 때만 채우고, 아니면 사용자가 고르게 둠 (명세 134번)
    building: building && knownBuildings.includes(building) ? building : undefined,
    placeDetail: res.place?.room ?? undefined,
    arriveAt: res.arrival_time ?? undefined,
    buildingRaw: res.place?.building_raw ?? building ?? undefined,
    missing: res.missing ?? [],
    warnings: res.warnings ?? [],
  };
}
