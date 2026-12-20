import { useSyncExternalStore } from 'react';
import { MOCK_POINT_LOGS, PointLog } from '../mocks/pointLogs';
import { MOCK_REQUESTS } from '../mocks/requests';
import { MOCK_USER } from '../mocks/user';
import { Campus, DeliveryRequest, MenuType } from '../types/request';

// 백엔드 연결 전까지 요청 목록을 앱 안에서 들고 있는 "가짜 서버"
// - 화면에서 읽을 때: useRequests() / useRequest(id)
// - 상태를 바꿀 때: requestActions.accept(id) 처럼 호출
// 값이 바뀌면 이 값을 쓰는 모든 화면(홈, 상세, 진행 상황)이 자동으로 다시 그려져요.
// TODO: 백엔드 연결 시 각 action 안을 API 호출로 바꾸고, 읽기는 API 응답으로 교체

let requests: DeliveryRequest[] = [...MOCK_REQUESTS];
// 내 포인트 (사용 가능 / 예약 중)
let points = { ...MOCK_USER.points };
// 포인트 내역 (최신순)
let pointLogs: PointLog[] = [...MOCK_POINT_LOGS];
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => requests;
const getPoints = () => points;
const getPointLogs = () => pointLogs;

// 전체 요청 목록
export function useRequests() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

// 요청 하나
export function useRequest(id: string | undefined) {
  const all = useRequests();
  return all.find((r) => r.id === id);
}

// 내 포인트 { available: 쓸 수 있는 포인트, held: 예약 중 }
export function usePoints() {
  return useSyncExternalStore(subscribe, getPoints);
}

// 포인트 내역 (최신순)
export function usePointLogs() {
  return useSyncExternalStore(subscribe, getPointLogs);
}

// 포인트 내역 한 줄 추가 (emit은 부르는 쪽에서)
let logSeq = 0;
function addLog(entry: Omit<PointLog, 'id' | 'at'>) {
  logSeq += 1;
  pointLogs = [{ id: `log-${Date.now()}-${logSeq}`, at: new Date().toISOString(), ...entry }, ...pointLogs];
}

// 요청 하나의 일부 값만 바꾸기
function patch(id: string, changes: Partial<DeliveryRequest>) {
  requests = requests.map((r) => (r.id === id ? { ...r, ...changes } : r));
  emit();
}

export type NewRequestInput = {
  campus: Campus;
  menuType: MenuType;
  menu: string;
  store: string;
  building: string;
  place: string;
  memo: string;
  arriveAt: string;
  deadlineAt: string;
  reward: number;
  estimatedFoodPrice: number;
};

export const requestActions = {
  // S-22 요청 등록 → 새 요청 id 반환
  add(input: NewRequestInput) {
    const id = `my-${Date.now()}`;
    const item: DeliveryRequest = {
      ...input,
      memo: input.memo.trim() || undefined,
      id,
      status: '요청됨',
      isMine: true,
      requesterNickname: MOCK_USER.nickname,
    };
    requests = [item, ...requests];
    // 보상 포인트 예약(홀드)
    points = { available: points.available - input.reward, held: points.held + input.reward };
    addLog({ title: '요청 포인트 맡김', desc: input.menu, amount: -input.reward, counted: true });
    emit();
    return id;
  },

  // S-12 내가 배달자로 수락
  accept(id: string, courierAccount: string) {
    patch(id, { status: '수락', isMyDelivery: true, courierNickname: MOCK_USER.nickname, courierAccount });
  },

  // S-32 배달자 '픽업했어요' (실제 음식값 입력)
  pickup(id: string, actualFoodPrice: number) {
    patch(id, { status: '픽업 중', actualFoodPrice });
  },

  // S-32b 배달자 '도착했어요' (상태는 그대로, 도착 알림만)
  arrive(id: string) {
    patch(id, { arrivedAt: new Date().toISOString() });
  },

  // S-31b 요청자 '받았어요' → 전달 완료 + 배달자에게 포인트 지급
  receive(id: string) {
    const r = requests.find((x) => x.id === id);
    if (!r) return;
    if (r.isMine) {
      // 내 요청: 예약해 둔 포인트가 배달자에게 넘어감
      points = { ...points, held: points.held - r.reward };
      addLog({
        title: '요청 보상 지급',
        desc: `${r.menu} · ${r.courierNickname ?? '배달자'}`,
        amount: -r.reward,
        counted: false, // 맡길 때 이미 빠진 포인트라 잔액 변화 없음
      });
    } else if (r.isMyDelivery) {
      // 내 배달: 보상 포인트 받음
      points = { ...points, available: points.available + r.reward };
      addLog({
        title: '배달 보상',
        desc: `${r.menu} · ${r.building} ${r.place}`,
        amount: r.reward,
        counted: true,
      });
    }
    patch(id, { status: '전달 완료' });
  },

  // S-35 배달자 '입금 받았어요' → 음식값 정산 완료
  confirmPayment(id: string) {
    patch(id, { foodSettled: true });
  },

  // 취소 (수락 전 요청자 취소, 동의된 취소 요청 등)
  cancel(id: string, reason: string) {
    const r = requests.find((x) => x.id === id);
    if (r?.isMine && (r.status === '요청됨' || r.status === '수락')) {
      // 내 요청 취소: 예약해 둔 포인트 돌려받기
      points = { available: points.available + r.reward, held: points.held - r.reward };
      addLog({ title: '맡긴 포인트 돌려받음', desc: r.menu, amount: r.reward, counted: true });
    }
    patch(id, { status: '취소됨', cancelReason: reason });
  },

  // S-33 수락 후·픽업 전 취소 요청 보내기 (상대가 동의해야 취소)
  requestCancel(id: string) {
    patch(id, { cancelRequestedBy: 'me' });
  },

  // S-33b 상대가 보낸 취소 요청에 응답
  answerCancel(id: string, agree: boolean) {
    if (agree) {
      requestActions.cancel(id, '취소 요청에 동의');
      patch(id, { cancelRequestedBy: undefined });
    } else {
      patch(id, { cancelRequestedBy: undefined }); // 거절 → 거래 계속
    }
  },

  // ── 테스트용: 백엔드 없이 상대방 행동 흉내 내기 ──
  // 상대가 취소를 요청한 것처럼
  simulateCancelRequest(id: string) {
    patch(id, { cancelRequestedBy: 'other' });
  },

  // 내가 보낸 취소 요청에 상대가 동의/거절한 것처럼
  simulateCancelAnswer(id: string, agree: boolean) {
    if (agree) requestActions.cancel(id, '취소 요청에 상대가 동의');
    patch(id, { cancelRequestedBy: undefined });
  },

  // 다른 학우가 내 요청을 수락한 것처럼
  simulateAccept(id: string) {
    patch(id, {
      status: '수락',
      courierNickname: '공강요정',
      courierAccount: '카카오뱅크 3333-12-3456789',
    });
  },
};
