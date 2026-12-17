import { DeliveryRequest } from '../types/request';

// 아직 끝나지 않은 거래인지 (내 거래 '진행 중'에 보여 줄지)
// 전달 완료여도 음식값 정산 전이면 진행 중으로 봐요.
export const isInProgress = (r: DeliveryRequest) =>
  r.status === '요청됨' ||
  r.status === '수락' ||
  r.status === '픽업 중' ||
  (r.status === '전달 완료' && !r.foodSettled);

// 내가 요청했는데 음식값 정산이 안 끝난 거래가 있는지 (있으면 새 요청 불가)
export const hasUnpaidRequest = (list: DeliveryRequest[]) =>
  list.some((r) => r.isMine && r.status === '전달 완료' && !r.foodSettled);
