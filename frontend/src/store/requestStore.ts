import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Alert } from 'react-native';
import { USE_MOCK } from '../api/config';
import { api } from '../api/endpoints';
import { toDeliveryRequest } from '../api/mappers';
import { MOCK_POINT_LOGS, PointLog } from '../mocks/pointLogs';
import { MOCK_REQUESTS } from '../mocks/requests';
import { MOCK_USER } from '../mocks/user';
import { Campus, DeliveryRequest, MenuType } from '../types/request';

// 백엔드 연결 전까지 요청 목록을 앱 안에서 들고 있는 "가짜 서버"
// - 화면에서 읽을 때: useRequests() / useRequest(id)
// - 상태를 바꿀 때: requestActions.accept(id) 처럼 호출
// 값이 바뀌면 이 값을 쓰는 모든 화면(홈, 상세, 진행 상황)이 자동으로 다시 그려져요.
// TODO: 백엔드 연결 시 각 action 안을 API 호출로 바꾸고, 읽기는 API 응답으로 교체

// 서버 모드에서는 빈 상태로 시작하고 api/requests.ts 가 서버 데이터로 채워요
let requests: DeliveryRequest[] = USE_MOCK ? [...MOCK_REQUESTS] : [];
// 내 포인트 (사용 가능 / 예약 중)
let points = USE_MOCK ? { ...MOCK_USER.points } : { available: 0, held: 0 };
// 포인트 내역 (최신순)
let pointLogs: PointLog[] = USE_MOCK ? [...MOCK_POINT_LOGS] : [];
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

// ── 서버 데이터 넣기 (api/requests.ts 에서만 사용) ──
// 거래별 배달자 계좌를 폰에 저장 (서버가 완료 후 계좌를 안 줘도 송금할 수 있게)
// { 요청id: "신한 110..." }
const ACCOUNT_KEY = 'ogil-trade-accounts';
let savedAccounts: Record<string, string> = {};
AsyncStorage.getItem(ACCOUNT_KEY)
  .then((raw) => {
    if (!raw) return;
    savedAccounts = JSON.parse(raw);
    // 이미 불러온 거래에 채워 넣기
    requests = requests.map((r) =>
      !r.courierAccount && savedAccounts[r.id] ? { ...r, courierAccount: savedAccounts[r.id] } : r,
    );
    emit();
  })
  .catch(() => {});

function rememberAccount(id: string, account: string) {
  if (savedAccounts[id] === account) return;
  savedAccounts = { ...savedAccounts, [id]: account };
  AsyncStorage.setItem(ACCOUNT_KEY, JSON.stringify(savedAccounts)).catch(() => {});
}

export const serverSync = {
  // 요청 여러 건을 넣거나 갱신 (id 기준). 앱에서 따로 기억하던 값(취소 사유 등)은 유지
  upsert(list: DeliveryRequest[]) {
    const map = new Map(requests.map((r) => [r.id, r]));
    for (const r of list) {
      const prev = map.get(r.id);
      // 서버는 거래가 끝나면 계좌를 안 줄 수 있어서, 앞에서 받은 계좌는 남겨 둬요 (완료 화면 송금용)
      const courierAccount = r.courierAccount ?? prev?.courierAccount ?? savedAccounts[r.id];
      if (r.courierAccount) rememberAccount(r.id, r.courierAccount);
      map.set(r.id, { ...prev, ...r, courierAccount });
    }
    requests = [...map.values()];
    emit();
  },
  // 홈 목록 갱신: 이 캠퍼스의 남의 '요청됨' 요청은 서버 목록으로 통째로 바꿈
  replaceOpen(campus: Campus, list: DeliveryRequest[]) {
    const ids = new Set(list.map((r) => r.id));
    requests = requests.filter(
      (r) => ids.has(r.id) || !(r.campus === campus && r.status === '요청됨' && !r.isMine),
    );
    serverSync.upsert(list);
  },
  setPoints(next: { available: number; held: number }) {
    points = next;
    emit();
  },
  setPointLogs(next: PointLog[]) {
    pointLogs = next;
    emit();
  },
  // 로그아웃하면 이전 사용자 데이터 지우기
  clear() {
    requests = [];
    points = { available: 0, held: 0 };
    pointLogs = [];
    emit();
  },
};

// ── 서버 모드: 버튼을 누르면 API 호출 → 상세를 서버에서 다시 받아 화면 갱신 ──
async function refreshFromServer(id: string) {
  const dto = await api.requestDetail(id);
  serverSync.upsert([toDeliveryRequest(dto)]);
}

async function refreshPoints() {
  const me = await api.me();
  serverSync.setPoints({ available: me.availablePoints, held: me.reservedPoints ?? 0 });
}

async function onServer(id: string, call: () => Promise<unknown>, withPoints = false) {
  try {
    await call();
  } catch (e) {
    Alert.alert('처리하지 못했어요', e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.');
  }
  await refreshFromServer(id).catch(() => {});
  if (withPoints) await refreshPoints().catch(() => {});
}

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
    if (!USE_MOCK) return void onServer(id, () => api.pickup(id, actualFoodPrice));
    patch(id, { status: '픽업 중', actualFoodPrice });
  },

  // S-32b 배달자 '도착했어요' (상태는 그대로, 도착 알림만)
  arrive(id: string) {
    if (!USE_MOCK) return void onServer(id, () => api.arrive(id));
    patch(id, { arrivedAt: new Date().toISOString() });
  },

  // S-31b 요청자 '받았어요' → 전달 완료 + 배달자에게 포인트 지급
  receive(id: string) {
    if (!USE_MOCK) return void onServer(id, () => api.receive(id), true);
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
    if (!USE_MOCK) return void onServer(id, () => api.confirmPayment(id));
    patch(id, { foodSettled: true });
  },

  // 취소 (수락 전 요청자 취소, 동의된 취소 요청 등)
  cancel(id: string, reason: string) {
    if (!USE_MOCK) {
      patch(id, { cancelReason: reason }); // 사유는 앱에서 기억
      return void onServer(id, () => api.cancel(id, reason), true);
    }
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
    if (!USE_MOCK) return void onServer(id, () => api.cancel(id));
    patch(id, { cancelRequestedBy: 'me' });
  },

  // S-33b 상대가 보낸 취소 요청에 응답
  answerCancel(id: string, agree: boolean) {
    if (!USE_MOCK) return void onServer(id, () => api.answerCancel(id, agree), agree);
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
