// 요청·거래 데이터를 서버에서 받아 requestStore 에 넣는 함수들
// 화면은 지금처럼 useRequests() / useRequest(id) 로 읽기만 하면 돼요.
// 목데이터 모드에서는 서버를 부르지 않고 예전처럼 requestStore 의 가짜 데이터를 써요.

import { findBuildingId } from '../store/buildingStore';
import { NewRequestInput, requestActions, serverSync } from '../store/requestStore';
import { Campus } from '../types/request';
import { USE_MOCK } from './config';
import { api } from './endpoints';
import { makeRequestTitle, MENU_TO_CATEGORY, statusKey, toDeliveryRequest, toPointLog } from './mappers';
import { ReportReason } from './types';

export const requestApi = {
  // S-10 홈 목록 (API 10) — 서버가 내 요청은 빼고 줘요
  async loadHome(campus: Campus) {
    if (USE_MOCK) return;
    const res = await api.requests(campus);
    serverSync.replaceOpen(
      campus,
      res.requests.map((dto) => ({ ...toDeliveryRequest(dto), campus: dto.deliveryCampus ?? campus })),
    );
  },

  // S-11 요청 상세 (API 11)
  async loadDetail(id: string) {
    if (USE_MOCK) return;
    const dto = await api.requestDetail(id);
    serverSync.upsert([toDeliveryRequest(dto)]);
  },

  // S-12 수락 (API 13) — 이미 다른 사람이 수락했으면 서버 오류 메시지가 throw 돼요
  async accept(id: string, account: string) {
    if (USE_MOCK) {
      requestActions.accept(id, account);
      return;
    }
    await api.accept(id, account);
    await requestApi.loadDetail(id); // 상태·내 역할을 서버 기준으로 다시 받기
  },

  // S-22 요청 등록 (API 12) → 새 요청 id
  // 포인트 부족, 정산 안 끝난 거래, 마감 시간 문제 등은 서버 메시지가 throw 돼요
  async create(input: NewRequestInput & { requesterNickname: string }): Promise<string> {
    if (USE_MOCK) return requestActions.add(input);
    const buildingId = await findBuildingId(input.campus, input.building).catch(() => null);
    const res = await api.createRequest({
      requestTitle: makeRequestTitle(input.menu),
      menuName: input.menu,
      storeName: input.store,
      requestMemo: input.memo.trim() || undefined,
      foodPrice: input.estimatedFoodPrice,
      deliveryCampus: input.campus,
      deliveryBuildingId: buildingId,
      deliveryCustomPlace: buildingId === null ? input.building : null, // 목록에 없는 건물은 직접 입력
      deliveryDetail: input.place || undefined,
      desiredArrivalAt: input.arriveAt,
      rewardPoints: input.reward,
      menuCategory: MENU_TO_CATEGORY[input.menuType],
    });
    const id = String(res.requestId);
    // 진행 화면에서 바로 보이게 앱에도 넣어 두기 (상세는 진행 화면에서 서버로 다시 받음)
    serverSync.upsert([
      {
        ...input,
        memo: input.memo.trim() || undefined,
        id,
        status: '요청됨',
        isMine: true,
        deadlineAt: res.acceptDeadline ?? input.deadlineAt,
      },
    ]);
    await requestApi.loadPoints().catch(() => {});
    return id;
  },

  // S-30 내 거래 / S-36 지난 거래 (API 21) — 내 요청·내 배달 둘 다
  async loadMyTrades(view: 'ACTIVE' | 'HISTORY') {
    if (USE_MOCK) return;
    const [mine, deliveries] = await Promise.all([
      api.myRequests('REQUESTER', view),
      api.myRequests('COURIER', view),
    ]);
    serverSync.upsert([
      ...mine.requests.map((d) => toDeliveryRequest(d, 'REQUESTER')),
      ...deliveries.requests.map((d) => toDeliveryRequest(d, 'COURIER')),
    ]);
  },

  // 진행 화면 5초 폴링 (API 16): 상태가 바뀌었을 때만 상세를 다시 받아요
  // 반환값: 다음 비교용 키 (끝난 거래면 null → 폴링 멈춤)
  async poll(id: string, lastKey: string | null): Promise<string | null> {
    if (USE_MOCK) return null;
    const s = await api.status(id);
    const key = statusKey(s);
    if (key !== lastKey) {
      await requestApi.loadDetail(id);
      if (s.status === 'COMPLETED' || s.status === 'CANCELED') await requestApi.loadPoints().catch(() => {});
    }
    const finished = s.status === 'CANCELED' || (s.status === 'COMPLETED' && s.paymentStatus === 'COMPLETED');
    return finished ? null : key;
  },

  // S-41 포인트 내역 (API 23)
  async loadPointHistory() {
    if (USE_MOCK) return;
    const [res] = await Promise.all([api.pointHistory(0, 50), requestApi.loadPoints()]);
    serverSync.setPointLogs(res.histories.map(toPointLog));
  },

  // S-34 신고 (API 24)
  async report(id: string, reason: ReportReason, detail?: string) {
    if (USE_MOCK) return;
    await api.report(id, reason, detail);
  },

  // 내 포인트 (API 5 내 정보: 사용 가능 + 예약 중)
  async loadPoints() {
    if (USE_MOCK) return;
    const me = await api.me();
    serverSync.setPoints({ available: me.availablePoints, held: me.reservedPoints ?? 0 });
  },
};
